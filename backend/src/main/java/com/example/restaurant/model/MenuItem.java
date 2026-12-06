package com.example.restaurant.model;

import java.math.BigDecimal;

import jakarta.persistence.*;
import jakarta.validation.constraints.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "menu_item")
@Getter
@Setter
public class MenuItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long menuItemId;

    @NotBlank(message = "Item code is required")
    @Size(max = 30, message = "Item code must be at most 30 characters")
    @Column(nullable = false, unique = true, length = 30)
    private String itemCode;

    @NotBlank(message = "Item name is required")
    @Size(max = 100, message = "Item name must be at most 100 characters")
    @Column(nullable = false, length = 100)
    private String itemName;

    @NotNull(message = "Category is required")
    @ManyToOne(optional = false)
    @JoinColumn(name = "category_id", nullable = false)
    private MenuCategory category;

    @NotNull(message = "Price is required")
    @DecimalMin(value = "0.01", message = "Price must be greater than 0")
    @Digits(integer = 8, fraction = 2, message = "Price allows up to 8 digits and 2 decimals")
    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal price;

    @NotBlank(message = "Dietary label is required")
    @Pattern(regexp = "VEG|NON_VEG|VEGAN|EGG", message = "Dietary label must be VEG, NON_VEG, VEGAN or EGG")
    @Column(nullable = false, length = 20)
    private String dietaryLabel;

    @NotBlank(message = "Availability status is required")
    @Pattern(regexp = "AVAILABLE|UNAVAILABLE", message = "Availability status must be AVAILABLE or UNAVAILABLE")
    @Column(nullable = false, length = 20)
    private String availabilityStatus = "AVAILABLE";
}
