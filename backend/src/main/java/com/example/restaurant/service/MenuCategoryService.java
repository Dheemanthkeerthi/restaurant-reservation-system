package com.example.restaurant.service;

import java.util.List;

import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.restaurant.exception.ApiException;
import com.example.restaurant.model.MenuCategory;
import com.example.restaurant.repository.MenuCategoryRepository;
import com.example.restaurant.repository.MenuItemRepository;
import com.example.restaurant.util.Text;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class MenuCategoryService {

    private final MenuCategoryRepository repo;
    private final MenuItemRepository itemRepo;

    public List<MenuCategory> findAll(String q) {
        String term = Text.norm(q);
        return repo.findAll(Sort.by("categoryName")).stream()
                .filter(c -> term.isEmpty() || Text.contains(c.getCategoryName(), term)
                        || Text.contains(c.getDescription(), term))
                .toList();
    }

    public MenuCategory get(Long id) {
        return repo.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Menu category not found: " + id));
    }

    @Transactional
    public MenuCategory create(MenuCategory in) {
        in.setCategoryId(null);
        in.setCategoryName(in.getCategoryName().trim());
        assertUniqueName(in.getCategoryName(), null);
        return repo.save(in);
    }

    @Transactional
    public MenuCategory update(Long id, MenuCategory in) {
        MenuCategory c = get(id);
        String name = in.getCategoryName().trim();
        assertUniqueName(name, id);
        c.setCategoryName(name);
        c.setDescription(in.getDescription());
        c.setActive(in.isActive());
        return repo.save(c);
    }

    /** Rule: a category that still has menu items cannot be deleted - deactivate it instead. */
    @Transactional
    public void delete(Long id) {
        MenuCategory c = get(id);
        if (itemRepo.existsByCategoryCategoryId(id)) {
            throw new ApiException(HttpStatus.CONFLICT,
                    "Category has menu items and cannot be deleted. Deactivate it (active = false) instead.");
        }
        repo.delete(c);
    }

    private void assertUniqueName(String name, Long selfId) {
        repo.findByCategoryNameIgnoreCase(name)
                .filter(x -> !x.getCategoryId().equals(selfId))
                .ifPresent(x -> {
                    throw new ApiException(HttpStatus.CONFLICT, "Category name already exists: " + name);
                });
    }
}
