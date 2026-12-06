package com.example.restaurant.model;

/** One row of the availability check: is this table free for the requested date/time/guests? */
public record TableAvailability(Long tableId, Integer tableNumber, Integer seatingCapacity,
                                String sectionName, boolean available, String reason) {
}
