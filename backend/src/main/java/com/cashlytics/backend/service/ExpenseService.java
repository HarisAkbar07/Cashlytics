
package com.cashlytics.backend.service;

import com.cashlytics.backend.entity.Expense;
import com.cashlytics.backend.entity.User;
import com.cashlytics.backend.repository.ExpenseRepository;
import com.cashlytics.backend.repository.UserRepository;

import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class ExpenseService {

    private final ExpenseRepository expenseRepository;
    private final UserRepository userRepository;

    public ExpenseService(
            ExpenseRepository expenseRepository,
            UserRepository userRepository) {

        this.expenseRepository = expenseRepository;
        this.userRepository = userRepository;
    }

    // ADD EXPENSE
    public Expense addExpense(Expense expense, Integer userId) {

        User user = userRepository.findById(userId)
                .orElseThrow(() ->
                        new RuntimeException("User not found"));

        expense.setUser(user);

        return expenseRepository.save(expense);
    }

    // GET USER'S EXPENSES
    public List<Expense> getAllExpenses(Integer userId) {

        return expenseRepository.findByUser_Id(userId);
    }

    // DELETE USER'S EXPENSE
    public void deleteExpense(int id, Integer userId) {

        Expense expense = expenseRepository
                .findByIdAndUser_Id(id, userId)
                .orElseThrow(() ->
                        new RuntimeException("Expense not found"));

        expenseRepository.delete(expense);
    }

    // UPDATE USER'S EXPENSE
    public Expense updateExpense(
            int id,
            Expense updatedExpense,
            Integer userId) {

        Expense existingExpense = expenseRepository
                .findByIdAndUser_Id(id, userId)
                .orElseThrow(() ->
                        new RuntimeException("Expense not found"));

        existingExpense.setAmount(updatedExpense.getAmount());
        existingExpense.setCategoryId(updatedExpense.getCategoryId());
        existingExpense.setExpenseDate(updatedExpense.getExpenseDate());
        existingExpense.setNote(updatedExpense.getNote());

        return expenseRepository.save(existingExpense);
    }
}
