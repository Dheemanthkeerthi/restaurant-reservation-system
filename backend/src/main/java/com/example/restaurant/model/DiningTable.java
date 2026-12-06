package com.example.restaurant.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "dining_table")
@Getter
@Setter
public class DiningTable {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long tableId;

    @NotNull(message = "Table number is required")
    @Min(value = 1, message = "Table number must be at least 1")
    @Max(value = 999, message = "Table number must be at most 999")
    @Column(nullable = false, unique = true)
    private Integer tableNumber;

    @NotNull(message = "Seating capacity is required")
    @Min(value = 1, message = "Seating capacity must be at least 1")
    @Max(value = 50, message = "Seating capacity must be at most 50")
    @Column(nullable = false)
    private Integer seatingCapacity;

    @NotBlank(message = "Section name is required")
    @Size(max = 50, message = "Section name must be at most 50 characters")
    @Column(nullable = false, length = 50)
    private String sectionName;

    @NotBlank(message = "Table status is required")
    @Pattern(regexp = "ACTIVE|INACTIVE|MAINTENANCE", message = "Table status must be ACTIVE, INACTIVE or MAINTENANCE")
    @Column(nullable = false, length = 20)
    private String tableStatus = "ACTIVE";
}
