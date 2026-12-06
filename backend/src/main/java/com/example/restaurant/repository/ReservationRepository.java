package com.example.restaurant.repository;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.example.restaurant.model.Reservation;

public interface ReservationRepository extends JpaRepository<Reservation, Long> {

    Optional<Reservation> findByReservationCode(String reservationCode);

    List<Reservation> findByReservationDateOrderByStartTime(LocalDate date);

    List<Reservation> findAllByOrderByReservationDateDescStartTimeDesc();

    boolean existsByDiningTableTableId(Long tableId);

    boolean existsByCustomerCustomerId(Long customerId);

    /** Active reservations (BOOKED / CHECKED_IN) of a table whose interval overlaps [start, end). */
    @Query("select r from Reservation r where r.diningTable.tableId = :tableId "
            + "and r.reservationDate = :date and r.status in ('BOOKED','CHECKED_IN') "
            + "and r.startTime < :end and r.endTime > :start")
    List<Reservation> findOverlapping(@Param("tableId") Long tableId, @Param("date") LocalDate date,
                                      @Param("start") LocalTime start, @Param("end") LocalTime end);

    @Query("select count(r) > 0 from Reservation r where r.diningTable.tableId = :id "
            + "and r.status in ('BOOKED','CHECKED_IN') "
            + "and (r.reservationDate > :today or (r.reservationDate = :today and r.endTime > :now))")
    boolean hasFutureActiveForTable(@Param("id") Long id, @Param("today") LocalDate today,
                                    @Param("now") LocalTime now);

    @Query("select count(r) > 0 from Reservation r where r.customer.customerId = :id "
            + "and r.status in ('BOOKED','CHECKED_IN') "
            + "and (r.reservationDate > :today or (r.reservationDate = :today and r.endTime > :now))")
    boolean hasFutureActiveForCustomer(@Param("id") Long id, @Param("today") LocalDate today,
                                       @Param("now") LocalTime now);
}
