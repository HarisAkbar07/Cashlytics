
package com.cashlytics.backend.controller;

import com.cashlytics.backend.entity.Expense;
import com.cashlytics.backend.entity.User;
import com.cashlytics.backend.repository.UserRepository;
import com.cashlytics.backend.service.ExpenseService;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/expenses")
public class ExpenseController {

    private final ExpenseService expenseService;
    private final UserRepository userRepository;

    public ExpenseController(
            ExpenseService expenseService,
            UserRepository userRepository) {

        this.expenseService = expenseService;
        this.userRepository = userRepository;
    }

    // Get the currently logged-in user
    private User getLoggedInUser(Authentication authentication) {

        return userRepository.findByEmail(authentication.getName())
                .orElseThrow(() -> new RuntimeException("User not found"));
    }

    // Add a new expense
    @PostMapping
    public Expense addExpense(
            @RequestBody Expense expense,
            Authentication authentication) {

        User user = getLoggedInUser(authentication);

        return expenseService.addExpense(expense, user.getId());
    }

    // Get all expenses belonging to the logged-in user
    @GetMapping
    public List<Expense> getAllExpenses(Authentication authentication) {

        User user = getLoggedInUser(authentication);

        return expenseService.getAllExpenses(user.getId());
    }

    // Delete an expense belonging to the logged-in user
    @DeleteMapping("/{id}")
    public void deleteExpense(
            @PathVariable int id,
            Authentication authentication) {

        User user = getLoggedInUser(authentication);

        expenseService.deleteExpense(id, user.getId());
    }

    // Update an expense belonging to the logged-in user
    @PutMapping("/{id}")
    public Expense updateExpense(
            @PathVariable int id,
            @RequestBody Expense expense,
            Authentication authentication) {

        User user = getLoggedInUser(authentication);

        return expenseService.updateExpense(id, expense, user.getId());
    }
}
