package com.example.restaurant.service;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;

import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.restaurant.exception.ApiException;
import com.example.restaurant.model.Customer;
import com.example.restaurant.model.DiningTable;
import com.example.restaurant.model.Reservation;
import com.example.restaurant.model.TableAvailability;
import com.example.restaurant.repository.CustomerRepository;
import com.example.restaurant.repository.DiningTableRepository;
import com.example.restaurant.repository.ReservationRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ReservationService {

    private final ReservationRepository repo;
    private final CustomerRepository customerRepo;
    private final DiningTableRepository tableRepo;

    // ---------------------------------------------------------------- read

    public List<Reservation> findAll(LocalDate date, String status) {
        List<Reservation> list = date != null
                ? repo.findByReservationDateOrderByStartTime(date)
                : repo.findAllByOrderByReservationDateDescStartTimeDesc();
        if (status != null && !status.isBlank()) {
            list = list.stream().filter(r -> r.getStatus().equalsIgnoreCase(status.trim())).toList();
        }
        return list;
    }

    public Reservation get(Long id) {
        return repo.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Reservation not found: " + id));
    }

    // ---------------------------------------------------------------- create / update

    @Transactional
    public Reservation create(Reservation in) {
        in.setReservationId(null);
        Customer customer = resolveCustomer(in.getCustomer());
        DiningTable table = resolveTable(in.getDiningTable());
        checkRules(in, table, null, true);
        in.setCustomer(customer);
        in.setDiningTable(table);
        in.setStatus(Reservation.BOOKED);
        in.setReservationCode(resolveCode(in.getReservationCode()));
        return repo.save(in);
    }

    @Transactional
    public Reservation update(Long id, Reservation in) {
        Reservation r = get(id);
        if (Reservation.CANCELLED.equals(r.getStatus()) || Reservation.COMPLETED.equals(r.getStatus())) {
            throw new ApiException(HttpStatus.CONFLICT,
                    "A " + r.getStatus().toLowerCase() + " reservation cannot be edited");
        }
        Customer customer = resolveCustomer(in.getCustomer());
        DiningTable table = resolveTable(in.getDiningTable());
        boolean dateChanged = !in.getReservationDate().equals(r.getReservationDate());
        checkRules(in, table, id, dateChanged);
        r.setCustomer(customer);
        r.setDiningTable(table);
        r.setReservationDate(in.getReservationDate());
        r.setStartTime(in.getStartTime());
        r.setEndTime(in.getEndTime());
        r.setGuestCount(in.getGuestCount());
        r.setSpecialRequest(in.getSpecialRequest());
        return repo.save(r);
    }

    // ---------------------------------------------------------------- status changes

    @Transactional
    public Reservation checkIn(Long id) {
        Reservation r = get(id);
        if (!Reservation.BOOKED.equals(r.getStatus())) {
            throw new ApiException(HttpStatus.CONFLICT,
                    "Only BOOKED reservations can be checked in (current status: " + r.getStatus() + ")");
        }
        r.setStatus(Reservation.CHECKED_IN);
        return repo.save(r);
    }

    @Transactional
    public Reservation complete(Long id) {
        Reservation r = get(id);
        if (!Reservation.CHECKED_IN.equals(r.getStatus())) {
            throw new ApiException(HttpStatus.CONFLICT,
                    "Only CHECKED_IN reservations can be completed (current status: " + r.getStatus() + ")");
        }
        r.setStatus(Reservation.COMPLETED);
        return repo.save(r);
    }

    /** Cancelling frees the table: cancelled reservations are ignored by the overlap check. */
    @Transactional
    public Reservation cancel(Long id) {
        Reservation r = get(id);
        if (Reservation.CANCELLED.equals(r.getStatus()) || Reservation.COMPLETED.equals(r.getStatus())) {
            throw new ApiException(HttpStatus.CONFLICT,
                    "Reservation is already " + r.getStatus() + " and cannot be cancelled");
        }
        r.setStatus(Reservation.CANCELLED);
        return repo.save(r);
    }

    // ---------------------------------------------------------------- availability

    public List<TableAvailability> availability(LocalDate date, LocalTime start, LocalTime end,
                                                Integer guests, Long excludeReservationId) {
        if (!end.isAfter(start)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "End time must be after start time");
        }
        return tableRepo.findAll(Sort.by("tableNumber")).stream()
                .map(t -> checkTable(t, date, start, end, guests, excludeReservationId))
                .toList();
    }

    private TableAvailability checkTable(DiningTable t, LocalDate date, LocalTime start, LocalTime end,
                                         Integer guests, Long excludeId) {
        boolean ok = false;
        String reason;
        if (!"ACTIVE".equals(t.getTableStatus())) {
            reason = "Table is " + t.getTableStatus();
        } else if (guests != null && guests > t.getSeatingCapacity()) {
            reason = "Seats " + t.getSeatingCapacity() + ", needed " + guests;
        } else {
            boolean clash = repo.findOverlapping(t.getTableId(), date, start, end).stream()
                    .anyMatch(x -> !x.getReservationId().equals(excludeId));
            ok = !clash;
            reason = clash ? "Already reserved in this time slot" : "Available";
        }
        return new TableAvailability(t.getTableId(), t.getTableNumber(), t.getSeatingCapacity(),
                t.getSectionName(), ok, reason);
    }

    // ---------------------------------------------------------------- rules / helpers

    private void checkRules(Reservation in, DiningTable table, Long selfId, boolean checkPastDate) {
        if (!"ACTIVE".equals(table.getTableStatus())) {
            throw new ApiException(HttpStatus.CONFLICT,
                    "Table " + table.getTableNumber() + " is " + table.getTableStatus() + " and cannot be reserved");
        }
        if (!in.getEndTime().isAfter(in.getStartTime())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "End time must be after start time");
        }
        if (checkPastDate && in.getReservationDate().isBefore(LocalDate.now())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Reservation date cannot be in the past");
        }
        if (in.getGuestCount() > table.getSeatingCapacity()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Guest count (" + in.getGuestCount()
                    + ") exceeds the capacity of table " + table.getTableNumber() + " ("
                    + table.getSeatingCapacity() + " seats)");
        }
        List<Reservation> clash = repo.findOverlapping(table.getTableId(), in.getReservationDate(),
                in.getStartTime(), in.getEndTime()).stream()
                .filter(x -> !x.getReservationId().equals(selfId))
                .toList();
        if (!clash.isEmpty()) {
            Reservation x = clash.get(0);
            throw new ApiException(HttpStatus.CONFLICT, "Table " + table.getTableNumber()
                    + " is already reserved from " + x.getStartTime() + " to " + x.getEndTime()
                    + " on " + x.getReservationDate() + " (" + x.getReservationCode() + ")");
        }
    }

    private Customer resolveCustomer(Customer ref) {
        if (ref == null || ref.getCustomerId() == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "customer.customerId is required");
        }
        return customerRepo.findById(ref.getCustomerId()).orElseThrow(
                () -> new ApiException(HttpStatus.BAD_REQUEST, "Customer not found: " + ref.getCustomerId()));
    }

    private DiningTable resolveTable(DiningTable ref) {
        if (ref == null || ref.getTableId() == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "diningTable.tableId is required");
        }
        return tableRepo.findById(ref.getTableId()).orElseThrow(
                () -> new ApiException(HttpStatus.BAD_REQUEST, "Dining table not found: " + ref.getTableId()));
    }

    private String resolveCode(String supplied) {
        if (supplied != null && !supplied.isBlank()) {
            String code = supplied.trim();
            if (repo.findByReservationCode(code).isPresent()) {
                throw new ApiException(HttpStatus.CONFLICT, "Reservation code already exists: " + code);
            }
            return code;
        }
        String code;
        do {
            code = "RES-" + LocalDate.now().format(DateTimeFormatter.BASIC_ISO_DATE) + "-"
                    + String.format("%04d", ThreadLocalRandom.current().nextInt(10000));
        } while (repo.findByReservationCode(code).isPresent());
        return code;
    }
}
