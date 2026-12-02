
package com.cashlytics.backend.controller;

import com.cashlytics.backend.entity.Category;
import com.cashlytics.backend.service.CategoryService;

import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/categories")
@CrossOrigin(origins = "*")
public class CategoryController {

    private final CategoryService categoryService;

    public CategoryController(CategoryService categoryService) {
        this.categoryService = categoryService;
    }

    // Get all categories
    @GetMapping
    public List<Category> getAllCategories() {
        return categoryService.getAllCategories();
    }

    // Add a new category or reuse an existing one
    @PostMapping
    public Category addCategory(@RequestBody Category category) {
        return categoryService.addCategory(category.getName());
    }
}
