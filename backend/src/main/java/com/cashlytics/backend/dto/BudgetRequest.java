
package com.cashlytics.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public class BudgetRequest {

    private LocalDate budgetMonth;
    private BigDecimal totalBudget;
    private List<CategoryBudgetRequest> categoryBudgets;

    public LocalDate getBudgetMonth() {
        return budgetMonth;
    }

    public void setBudgetMonth(LocalDate budgetMonth) {
        this.budgetMonth = budgetMonth;
    }

    public BigDecimal getTotalBudget() {
        return totalBudget;
    }

    public void setTotalBudget(BigDecimal totalBudget) {
        this.totalBudget = totalBudget;
    }

    public List<CategoryBudgetRequest> getCategoryBudgets() {
        return categoryBudgets;
    }

    public void setCategoryBudgets(List<CategoryBudgetRequest> categoryBudgets) {
        this.categoryBudgets = categoryBudgets;
    }

    public static class CategoryBudgetRequest {

        private int categoryId;
        private BigDecimal budgetAmount;

        public int getCategoryId() {
            return categoryId;
        }

        public void setCategoryId(int categoryId) {
            this.categoryId = categoryId;
        }

        public BigDecimal getBudgetAmount() {
            return budgetAmount;
        }

        public void setBudgetAmount(BigDecimal budgetAmount) {
            this.budgetAmount = budgetAmount;
        }
    }
}
