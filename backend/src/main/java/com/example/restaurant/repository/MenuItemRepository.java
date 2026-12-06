package com.example.restaurant.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.restaurant.model.MenuItem;

public interface MenuItemRepository extends JpaRepository<MenuItem, Long> {
    Optional<MenuItem> findByItemCodeIgnoreCase(String itemCode);

    List<MenuItem> findByCategoryCategoryId(Long categoryId);

    boolean existsByCategoryCategoryId(Long categoryId);
}
