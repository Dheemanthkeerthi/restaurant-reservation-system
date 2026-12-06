package com.example.restaurant.service;

import java.util.List;

import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.restaurant.exception.ApiException;
import com.example.restaurant.model.MenuCategory;
import com.example.restaurant.model.MenuItem;
import com.example.restaurant.repository.MenuCategoryRepository;
import com.example.restaurant.repository.MenuItemRepository;
import com.example.restaurant.util.Text;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class MenuItemService {

    private final MenuItemRepository repo;
    private final MenuCategoryRepository categoryRepo;

    public List<MenuItem> findAll(String q, Long categoryId) {
        String term = Text.norm(q);
        List<MenuItem> base = categoryId == null
                ? repo.findAll(Sort.by("itemName"))
                : repo.findByCategoryCategoryId(categoryId);
        return base.stream()
                .filter(i -> term.isEmpty() || Text.contains(i.getItemName(), term)
                        || Text.contains(i.getItemCode(), term))
                .toList();
    }

    public MenuItem get(Long id) {
        return repo.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Menu item not found: " + id));
    }

    @Transactional
    public MenuItem create(MenuItem in) {
        in.setMenuItemId(null);
        in.setItemCode(in.getItemCode().trim());
        in.setItemName(in.getItemName().trim());
        assertUniqueCode(in.getItemCode(), null);
        in.setCategory(resolveCategory(in.getCategory(), true));
        return repo.save(in);
    }

    @Transactional
    public MenuItem update(Long id, MenuItem in) {
        MenuItem item = get(id);
        String code = in.getItemCode().trim();
        assertUniqueCode(code, id);
        boolean sameCategory = in.getCategory() != null && item.getCategory().getCategoryId()
                .equals(in.getCategory().getCategoryId());
        item.setCategory(resolveCategory(in.getCategory(), !sameCategory));
        item.setItemCode(code);
        item.setItemName(in.getItemName().trim());
        item.setPrice(in.getPrice());
        item.setDietaryLabel(in.getDietaryLabel());
        item.setAvailabilityStatus(in.getAvailabilityStatus());
        return repo.save(item);
    }

    @Transactional
    public void delete(Long id) {
        repo.delete(get(id));
    }

    private MenuCategory resolveCategory(MenuCategory ref, boolean requireActive) {
        if (ref == null || ref.getCategoryId() == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "category.categoryId is required");
        }
        MenuCategory c = categoryRepo.findById(ref.getCategoryId()).orElseThrow(
                () -> new ApiException(HttpStatus.BAD_REQUEST, "Menu category not found: " + ref.getCategoryId()));
        if (requireActive && !c.isActive()) {
            throw new ApiException(HttpStatus.CONFLICT,
                    "Category '" + c.getCategoryName() + "' is inactive; choose an active category");
        }
        return c;
    }

    private void assertUniqueCode(String code, Long selfId) {
        repo.findByItemCodeIgnoreCase(code)
                .filter(x -> !x.getMenuItemId().equals(selfId))
                .ifPresent(x -> {
                    throw new ApiException(HttpStatus.CONFLICT, "Item code already exists: " + code);
                });
    }
}
