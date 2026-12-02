
package com.cashlytics.backend.repository;

import com.cashlytics.backend.entity.MonthlyBudget;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.Optional;

public interface MonthlyBudgetRepository
        extends JpaRepository<MonthlyBudget, Integer> {

    // Find a monthly budget belonging to a specific user
    Optional<MonthlyBudget> findByUser_IdAndBudgetMonth(
            Integer userId,
            LocalDate budgetMonth
    );
}
