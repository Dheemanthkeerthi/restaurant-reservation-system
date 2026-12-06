package com.example.restaurant.service;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.restaurant.exception.ApiException;
import com.example.restaurant.model.Customer;
import com.example.restaurant.repository.CustomerRepository;
import com.example.restaurant.repository.ReservationRepository;
import com.example.restaurant.util.Text;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class CustomerService {

    private final CustomerRepository repo;
    private final ReservationRepository reservationRepo;

    public List<Customer> findAll(String q) {
        String term = Text.norm(q);
        return repo.findAll(Sort.by("customerName")).stream()
                .filter(c -> term.isEmpty() || Text.contains(c.getCustomerName(), term)
                        || Text.contains(c.getPhone(), term) || Text.contains(c.getEmail(), term))
                .toList();
    }

    public Customer get(Long id) {
        return repo.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Customer not found: " + id));
    }

    @Transactional
    public Customer create(Customer in) {
        in.setCustomerId(null);
        in.setCustomerName(in.getCustomerName().trim());
        in.setPhone(in.getPhone().trim());
        assertUniquePhone(in.getPhone(), null);
        return repo.save(in);
    }

    @Transactional
    public Customer update(Long id, Customer in) {
        Customer c = get(id);
        String phone = in.getPhone().trim();
        assertUniquePhone(phone, id);
        c.setCustomerName(in.getCustomerName().trim());
        c.setPhone(phone);
        c.setEmail(in.getEmail());
        c.setNotes(in.getNotes());
        return repo.save(c);
    }

    /**
     * Rules: a customer with future active reservations cannot be deleted (cancel them first);
     * a customer with any reservation history cannot be deleted (history is kept for records).
     */
    @Transactional
    public void delete(Long id) {
        Customer c = get(id);
        if (reservationRepo.hasFutureActiveForCustomer(id, LocalDate.now(), LocalTime.now())) {
            throw new ApiException(HttpStatus.CONFLICT,
                    "Customer has future reservations. Cancel them before deleting the customer.");
        }
        if (reservationRepo.existsByCustomerCustomerId(id)) {
            throw new ApiException(HttpStatus.CONFLICT,
                    "Customer has reservation history and cannot be deleted.");
        }
        repo.delete(c);
    }

    private void assertUniquePhone(String phone, Long selfId) {
        repo.findByPhone(phone)
                .filter(x -> !x.getCustomerId().equals(selfId))
                .ifPresent(x -> {
                    throw new ApiException(HttpStatus.CONFLICT, "A customer with this phone already exists: " + phone);
                });
    }
}
