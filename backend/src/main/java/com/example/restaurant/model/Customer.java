package com.example.restaurant.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "customer")
@Getter
@Setter
public class Customer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long customerId;

    @NotBlank(message = "Customer name is required")
    @Size(max = 100, message = "Customer name must be at most 100 characters")
    @Column(nullable = false, length = 100)
    private String customerName;

    @NotBlank(message = "Phone is required")
    @Pattern(regexp = "^[0-9+\\- ]{7,15}$", message = "Phone must be 7-15 characters (digits, +, - or space)")
    @Column(nullable = false, unique = true, length = 20)
    private String phone;

    @Email(message = "Email format is invalid")
    @Size(max = 100, message = "Email must be at most 100 characters")
    @Column(length = 100)
    private String email;

    @Size(max = 255, message = "Notes must be at most 255 characters")
    @Column(length = 255)
    private String notes;
}
