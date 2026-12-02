
package com.cashlytics.backend.repository;

import com.cashlytics.backend.entity.Expense;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface ExpenseRepository extends JpaRepository<Expense, Integer> {

    // Get all expenses belonging to a user
    List<Expense> findByUser_Id(Integer userId);

    // Get a user's expenses within a date range
    List<Expense> findByUser_IdAndExpenseDateBetween(
            Integer userId,
            LocalDate startDate,
            LocalDate endDate
    );

    // Find a specific expense belonging to a user
    Optional<Expense> findByIdAndUser_Id(
            Integer id,
            Integer userId
    );
}
