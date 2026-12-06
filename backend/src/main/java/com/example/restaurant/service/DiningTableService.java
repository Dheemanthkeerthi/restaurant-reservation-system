package com.example.restaurant.service;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.restaurant.exception.ApiException;
import com.example.restaurant.model.DiningTable;
import com.example.restaurant.repository.DiningTableRepository;
import com.example.restaurant.repository.ReservationRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class DiningTableService {

    private final DiningTableRepository repo;
    private final ReservationRepository reservationRepo;

    public List<DiningTable> findAll() {
        return repo.findAll(Sort.by("tableNumber"));
    }

    public DiningTable get(Long id) {
        return repo.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Dining table not found: " + id));
    }

    @Transactional
    public DiningTable create(DiningTable in) {
        in.setTableId(null);
        assertUniqueNumber(in.getTableNumber(), null);
        return repo.save(in);
    }

    @Transactional
    public DiningTable update(Long id, DiningTable in) {
        DiningTable t = get(id);
        assertUniqueNumber(in.getTableNumber(), id);
        t.setTableNumber(in.getTableNumber());
        t.setSeatingCapacity(in.getSeatingCapacity());
        t.setSectionName(in.getSectionName().trim());
        t.setTableStatus(in.getTableStatus());
        return repo.save(t);
    }

    /**
     * Rules: a table with future active reservations cannot be deleted (cancel them first);
     * a table with any reservation history cannot be deleted (set tableStatus = INACTIVE instead).
     */
    @Transactional
    public void delete(Long id) {
        DiningTable t = get(id);
        if (reservationRepo.hasFutureActiveForTable(id, LocalDate.now(), LocalTime.now())) {
            throw new ApiException(HttpStatus.CONFLICT,
                    "Table has future reservations. Cancel them first or set the table to INACTIVE.");
        }
        if (reservationRepo.existsByDiningTableTableId(id)) {
            throw new ApiException(HttpStatus.CONFLICT,
                    "Table has reservation history and cannot be deleted. Set tableStatus to INACTIVE instead.");
        }
        repo.delete(t);
    }

    private void assertUniqueNumber(Integer number, Long selfId) {
        repo.findByTableNumber(number)
                .filter(x -> !x.getTableId().equals(selfId))
                .ifPresent(x -> {
                    throw new ApiException(HttpStatus.CONFLICT, "Table number already exists: " + number);
                });
    }
}
