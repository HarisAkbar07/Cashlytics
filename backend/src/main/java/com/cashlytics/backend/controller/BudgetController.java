
package com.cashlytics.backend.controller;

import com.cashlytics.backend.entity.MonthlyBudget;
import com.cashlytics.backend.entity.User;
import com.cashlytics.backend.dto.BudgetRequest;
import com.cashlytics.backend.dto.BudgetSummary;
import com.cashlytics.backend.repository.UserRepository;
import com.cashlytics.backend.service.BudgetService;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/budgets")
public class BudgetController {

    private final BudgetService budgetService;
    private final UserRepository userRepository;

    public BudgetController(
            BudgetService budgetService,
            UserRepository userRepository) {

        this.budgetService = budgetService;
        this.userRepository = userRepository;
    }

    private User getLoggedInUser(Authentication authentication) {
        return userRepository.findByEmail(authentication.getName())
                .orElseThrow(() -> new RuntimeException("User not found"));
    }

    // Save or update monthly budget
    @PostMapping
    public MonthlyBudget saveBudget(
            @RequestBody BudgetRequest request,
            Authentication authentication) {

        User user = getLoggedInUser(authentication);

        return budgetService.saveBudget(request, user.getId());
    }

    // Get budget for a particular month
    @GetMapping
    public MonthlyBudget getBudget(
            @RequestParam String month,
            Authentication authentication) {

        User user = getLoggedInUser(authentication);
        LocalDate budgetMonth = LocalDate.parse(month + "-01");

        return budgetService.getBudget(budgetMonth, user.getId());
    }

    // Get budget summary
    @GetMapping("/summary")
    public BudgetSummary getBudgetSummary(
            @RequestParam String month,
            Authentication authentication) {

        User user = getLoggedInUser(authentication);
        LocalDate budgetMonth = LocalDate.parse(month + "-01");

        return budgetService.getBudgetSummary(
                budgetMonth, user.getId()
        );
    }
}
