
package com.cashlytics.backend.service;

import com.cashlytics.backend.entity.Category;
import com.cashlytics.backend.repository.CategoryRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class CategoryService {

    private final CategoryRepository categoryRepository;

    public CategoryService(CategoryRepository categoryRepository) {
        this.categoryRepository = categoryRepository;
    }

    public List<Category> getAllCategories() {
        return categoryRepository.findAll();
    }

    public Category addCategory(String name) {

        String cleanedName = name.trim();

        if (cleanedName.isEmpty()) {
            throw new RuntimeException("Category name cannot be empty");
        }

        return categoryRepository.findByNameIgnoreCase(cleanedName)
                .orElseGet(() -> {
                    Category category = new Category();
                    category.setName(cleanedName);
                    return categoryRepository.save(category);
                });
    }
}
