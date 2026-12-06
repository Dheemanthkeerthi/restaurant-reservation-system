package com.example.restaurant.controller;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.example.restaurant.model.Reservation;
import com.example.restaurant.model.TableAvailability;
import com.example.restaurant.service.ReservationService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/reservations")
@RequiredArgsConstructor
public class ReservationController {

    private final ReservationService service;

    @GetMapping
    public List<Reservation> list(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false) String status) {
        return service.findAll(date, status);
    }

    /** GET /api/reservations/availability?date=2026-12-05&startTime=19:00&endTime=20:30&guests=4 */
    @GetMapping("/availability")
    public List<TableAvailability> availability(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.TIME) LocalTime startTime,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.TIME) LocalTime endTime,
            @RequestParam(required = false) Integer guests,
            @RequestParam(required = false) Long excludeReservationId) {
        return service.availability(date, startTime, endTime, guests, excludeReservationId);
    }

    @GetMapping("/{id}")
    public Reservation get(@PathVariable Long id) {
        return service.get(id);
    }

    @PostMapping
    public ResponseEntity<Reservation> create(@Valid @RequestBody Reservation body) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(body));
    }

    @PutMapping("/{id}")
    public Reservation update(@PathVariable Long id, @Valid @RequestBody Reservation body) {
        return service.update(id, body);
    }

    @PutMapping("/{id}/check-in")
    public Reservation checkIn(@PathVariable Long id) {
        return service.checkIn(id);
    }

    @PutMapping("/{id}/complete")
    public Reservation complete(@PathVariable Long id) {
        return service.complete(id);
    }

    @PutMapping("/{id}/cancel")
    public Reservation cancel(@PathVariable Long id) {
        return service.cancel(id);
    }

    /** DELETE is a status-based cancellation: the row is kept as CANCELLED and the table becomes free. */
    @DeleteMapping("/{id}")
    public Reservation delete(@PathVariable Long id) {
        return service.cancel(id);
    }
}
