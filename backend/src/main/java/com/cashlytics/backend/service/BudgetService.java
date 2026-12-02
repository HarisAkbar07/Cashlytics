
package com.cashlytics.backend.service;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;

import com.cashlytics.backend.dto.BudgetRequest;
import com.cashlytics.backend.dto.BudgetSummary;
import com.cashlytics.backend.entity.Category;
import com.cashlytics.backend.entity.CategoryBudget;
import com.cashlytics.backend.entity.Expense;
import com.cashlytics.backend.entity.MonthlyBudget;
import com.cashlytics.backend.entity.User;

import com.cashlytics.backend.repository.CategoryRepository;
import com.cashlytics.backend.repository.ExpenseRepository;
import com.cashlytics.backend.repository.MonthlyBudgetRepository;
import com.cashlytics.backend.repository.UserRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
public class BudgetService {

    private final MonthlyBudgetRepository monthlyBudgetRepository;
    private final CategoryRepository categoryRepository;
    private final ExpenseRepository expenseRepository;
    private final UserRepository userRepository;

    @PersistenceContext
    private EntityManager entityManager;

    private static final Set<String> MAIN_CATEGORIES = Set.of(
        "Food",
        "Travel",
        "Shopping",
        "Bills",
        "Entertainment"
    );

    public BudgetService(
            MonthlyBudgetRepository monthlyBudgetRepository,
            CategoryRepository categoryRepository,
            ExpenseRepository expenseRepository,
            UserRepository userRepository) {

        this.monthlyBudgetRepository = monthlyBudgetRepository;
        this.categoryRepository = categoryRepository;
        this.expenseRepository = expenseRepository;
        this.userRepository = userRepository;
    }

    // Save or update a user's monthly budget
    @Transactional
    public MonthlyBudget saveBudget(
            BudgetRequest request,
            Integer userId) {

        if (request.getBudgetMonth() == null) {
            throw new RuntimeException("Budget month is required");
        }

        if (request.getTotalBudget() == null ||
                request.getTotalBudget().compareTo(BigDecimal.ZERO) <= 0) {
            throw new RuntimeException("Enter a valid monthly budget");
        }

        if (request.getCategoryBudgets() == null ||
                request.getCategoryBudgets().size() != 5) {
            throw new RuntimeException("All five category budgets are required");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        LocalDate month = request.getBudgetMonth().withDayOfMonth(1);

        MonthlyBudget monthlyBudget =
                monthlyBudgetRepository
                .findByUser_IdAndBudgetMonth(userId, month)
                .orElseGet(MonthlyBudget::new);

        monthlyBudget.setUser(user);
        monthlyBudget.setBudgetMonth(month);
        monthlyBudget.setTotalBudget(request.getTotalBudget());

        monthlyBudget.getCategoryBudgets().clear();
        entityManager.flush();

        Set<Integer> usedCategoryIds = new HashSet<>();

        for (BudgetRequest.CategoryBudgetRequest item :
                request.getCategoryBudgets()) {

            if (item.getBudgetAmount() == null ||
                    item.getBudgetAmount().compareTo(BigDecimal.ZERO) <= 0) {
                throw new RuntimeException("Enter valid category budget amounts");
            }

            if (!usedCategoryIds.add(item.getCategoryId())) {
                throw new RuntimeException("Duplicate category budget found");
            }

            Category category = categoryRepository.findById(item.getCategoryId())
                    .orElseThrow(() ->
                        new RuntimeException("Category not found"));

            if (!MAIN_CATEGORIES.contains(category.getName())) {
                throw new RuntimeException(
                    "Only the five main categories are allowed"
                );
            }

            CategoryBudget categoryBudget = new CategoryBudget();

            categoryBudget.setMonthlyBudget(monthlyBudget);
            categoryBudget.setCategory(category);
            categoryBudget.setBudgetAmount(item.getBudgetAmount());

            monthlyBudget.getCategoryBudgets().add(categoryBudget);
        }

        if (usedCategoryIds.size() != 5) {
            throw new RuntimeException("All five main categories are required");
        }

        return monthlyBudgetRepository.save(monthlyBudget);
    }

// Get a specific user's budget
public MonthlyBudget getBudget(
        LocalDate month,
        Integer userId) {

    LocalDate budgetMonth = month.withDayOfMonth(1);

    return monthlyBudgetRepository
            .findByUser_IdAndBudgetMonth(userId, budgetMonth)
            .orElse(null);
}

    // Get a specific user's budget summary
    public BudgetSummary getBudgetSummary(
            LocalDate month,
            Integer userId) {

        YearMonth selectedMonth = YearMonth.from(month);

        LocalDate startDate = selectedMonth.atDay(1);
        LocalDate endDate = selectedMonth.atEndOfMonth();

        MonthlyBudget budget = getBudget(startDate, userId);

        if (budget == null) {
            return null;
        }

        // Retrieve only this user's expenses
        List<Expense> expenses =
                expenseRepository.findByUser_IdAndExpenseDateBetween(
                        userId,
                        startDate,
                        endDate
                );

        BigDecimal totalSpent = BigDecimal.ZERO;

        for (Expense expense : expenses) {
            totalSpent = totalSpent.add(
                BigDecimal.valueOf(expense.getAmount())
            );
        }

        BudgetSummary summary = new BudgetSummary();

        summary.setTotalBudget(budget.getTotalBudget());
        summary.setTotalSpent(totalSpent);

        BigDecimal remaining =
                budget.getTotalBudget().subtract(totalSpent);

        summary.setRemainingBudget(remaining);

        summary.setPercentageUsed(
            calculatePercentage(totalSpent, budget.getTotalBudget())
        );

        List<BudgetSummary.CategorySummary> categorySummaries =
                new ArrayList<>();

        for (CategoryBudget categoryBudget : budget.getCategoryBudgets()) {

            BigDecimal categorySpent = BigDecimal.ZERO;

            for (Expense expense : expenses) {

                if (expense.getCategoryId() ==
                        categoryBudget.getCategory().getId()) {

                    categorySpent = categorySpent.add(
                        BigDecimal.valueOf(expense.getAmount())
                    );
                }
            }

            BudgetSummary.CategorySummary categorySummary =
                    new BudgetSummary.CategorySummary();

            categorySummary.setCategoryId(
                categoryBudget.getCategory().getId()
            );

            categorySummary.setCategoryName(
                categoryBudget.getCategory().getName()
            );

            categorySummary.setBudgetAmount(
                categoryBudget.getBudgetAmount()
            );

            categorySummary.setSpent(categorySpent);

            categorySummary.setRemaining(
                categoryBudget.getBudgetAmount().subtract(categorySpent)
            );

            categorySummary.setPercentageUsed(
                calculatePercentage(
                    categorySpent,
                    categoryBudget.getBudgetAmount()
                )
            );

            categorySummaries.add(categorySummary);
        }

        summary.setCategories(categorySummaries);

        return summary;
    }

    private double calculatePercentage(
            BigDecimal spent,
            BigDecimal budget) {

        return spent.multiply(BigDecimal.valueOf(100))
                .divide(budget, 2, RoundingMode.HALF_UP)
                .doubleValue();
    }
}
