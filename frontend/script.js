
// ==========================================
// CASHLYTICS API CONNECTION
// ==========================================

const API_URL = "http://localhost:8080/api/expenses";
const CATEGORY_API_URL = "http://localhost:8080/api/categories";
const BUDGET_API_URL = "http://localhost:8080/api/budgets";
const AUTH_API_URL = "http://localhost:8080/api/auth";

// Include session cookies in all backend requests
const originalFetch = window.fetch.bind(window);

window.fetch = function (url, options = {}) {
    return originalFetch(url, {
        ...options,
        credentials: "include"
    });
};


// ==========================================
// AUTHENTICATION ELEMENTS
// ==========================================

const authSection = document.getElementById("authSection");
const appHeader = document.getElementById("appHeader");
const appContainer = document.getElementById("appContainer");

const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");

const showRegisterButton = document.getElementById("showRegister");
const showLoginButton = document.getElementById("showLogin");

const logoutButton = document.getElementById("logoutButton");
const authMessage = document.getElementById("authMessage");

const loginEmail = document.getElementById("loginEmail");
const loginPassword = document.getElementById("loginPassword");

const registerName = document.getElementById("registerName");
const registerEmail = document.getElementById("registerEmail");
const registerPassword = document.getElementById("registerPassword");
const welcomePopup = document.getElementById("welcomePopup");
const closeWelcomePopup = document.getElementById("closeWelcomePopup");

closeWelcomePopup.addEventListener("click", function () {
    welcomePopup.classList.remove("show");
});


// ==========================================
// GET HTML ELEMENTS
// ==========================================

const expenseForm = document.getElementById("expenseForm");

const totalExpenses = document.getElementById("totalExpenses");
const monthlyExpenses = document.getElementById("monthlyExpenses");
const totalTransactions = document.getElementById("totalTransactions");

const expenseList = document.getElementById("expenseList");

const amountInput = document.getElementById("amount");
const categoryInput = document.getElementById("category");
const dateInput = document.getElementById("expenseDate");
const noteInput = document.getElementById("note");

// Budget elements
const budgetForm = document.getElementById("budgetForm");
const budgetMonth = document.getElementById("budgetMonth");
const totalBudgetInput = document.getElementById("totalBudget");
const budgetSummary = document.getElementById("budgetSummary");

// Monthly report elements
const reportMonth = document.getElementById("reportMonth");
const generatePdfButton = document.getElementById("generatePdfButton");
const exportCsvButton = document.getElementById("exportCsvButton");

// Search and filter elements
const searchInput = document.getElementById("searchInput");
const searchButton = document.getElementById("searchButton");
const categoryFilter = document.getElementById("categoryFilter");
const dateFilter = document.getElementById("dateFilter");
const amountFilter = document.getElementById("amountFilter");
const clearFilters = document.getElementById("clearFilters");

// Other elements
const analyticsFilter = document.getElementById("analyticsFilter");
const themeToggle = document.getElementById("themeToggle");


// ==========================================
// STORE CATEGORIES AND EXPENSES
// ==========================================

let categories = {};
let expenses = [];


// ==========================================
// GET TODAY'S LOCAL DATE
// ==========================================

const today = new Date();

const localToday = new Date(
    today.getTime() - today.getTimezoneOffset() * 60000
).toISOString().split("T")[0];

dateInput.max = localToday;
dateInput.value = localToday;

budgetMonth.value = localToday.slice(0, 7);
reportMonth.value = localToday.slice(0, 7);


// ==========================================
// FORMAT AMOUNT IN INDIAN RUPEES
// ==========================================

function formatAmount(amount) {

    return Number(amount).toLocaleString("en-IN", {
        style: "currency",
        currency: "INR"
    });

}


// ==========================================
// VALIDATE DATE
// ==========================================

function isValidDate(dateString) {

    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
        return false;
    }

    const parts = dateString.split("-").map(Number);

    const year = parts[0];
    const month = parts[1];
    const day = parts[2];

    if (year < 1 || month < 1 || month > 12) {
        return false;
    }

    const daysInMonth = new Date(year, month, 0).getDate();

    return day >= 1 && day <= daysInMonth;

}


// ==========================================
// LOAD CATEGORIES FROM MYSQL
// ==========================================

async function loadCategories() {

    try {

        const response = await fetch(CATEGORY_API_URL);

        if (!response.ok) {
            throw new Error("Could not load categories.");
        }

        const categoryData = await response.json();

        categories = {};

        categoryData.forEach(category => {
            categories[category.id] = category.name;
        });

        categoryFilter.innerHTML =
            '<option value="">All Categories</option>';

        const mainCategories = [
            "Food",
            "Travel",
            "Shopping",
            "Bills",
            "Entertainment"
        ];

        mainCategories.forEach(categoryName => {

            const category = categoryData.find(
                item =>
                    item.name.toLowerCase() === categoryName.toLowerCase()
            );

            if (category) {

                const option = document.createElement("option");

                option.value = String(category.id);
                option.textContent = category.name;

                categoryFilter.appendChild(option);

            }

        });

        const suggestions =
            document.getElementById("categorySuggestions");

        suggestions.innerHTML = "";

        mainCategories.forEach(name => {

            const option = document.createElement("option");

            option.value = name;

            suggestions.appendChild(option);

        });

    } catch (error) {

        console.error("Category loading error:", error);

        alert("Unable to load categories from the database.");

    }

}


// ==========================================
// GET OR CREATE CATEGORY ID
// ==========================================

async function getCategoryId(categoryName) {

    const cleanedName = categoryName.trim();

    if (!cleanedName) {
        throw new Error("Category name cannot be empty.");
    }

    const response = await fetch(CATEGORY_API_URL, {

        method: "POST",

        headers: {
            "Content-Type": "application/json"
        },

        body: JSON.stringify({
            name: cleanedName
        })

    });

    if (!response.ok) {
        throw new Error("Could not save category.");
    }

    const category = await response.json();

    categories[category.id] = category.name;

    const suggestions =
        document.getElementById("categorySuggestions");

    const alreadyExists = Array.from(suggestions.options).some(
        option =>
            option.value.toLowerCase() === category.name.toLowerCase()
    );

    if (!alreadyExists) {

        const option = document.createElement("option");

        option.value = category.name;

        suggestions.appendChild(option);

    }

    return category.id;

}


// ==========================================
// CHART INSTANCES
// ==========================================

let monthlyChartInstance = null;
let categoryChartInstance = null;
let trendChartInstance = null;


// ==========================================
// UPDATE DASHBOARD
// ==========================================

function updateDashboard() {

    const total = expenses.reduce(
        (sum, expense) => sum + Number(expense.amount),
        0
    );

    const currentMonth = localToday.slice(0, 7);

    const monthlyTotal = expenses
        .filter(expense =>
            expense.expenseDate.startsWith(currentMonth)
        )
        .reduce(
            (sum, expense) => sum + Number(expense.amount),
            0
        );

    totalExpenses.textContent = formatAmount(total);

    monthlyExpenses.textContent = formatAmount(monthlyTotal);

    totalTransactions.textContent = expenses.length;

    updateCharts();

}


// ==========================================
// UPDATE ANALYTICS CHARTS
// ==========================================

function updateCharts() {

    const textColor = document.body.classList.contains("dark-mode")
        ? "#f1f1f1"
        : "#333333";

    const gridColor = document.body.classList.contains("dark-mode")
        ? "#444444"
        : "#e5e7eb";

    const selectedRange = analyticsFilter.value;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const todayKey = [
        today.getFullYear(),
        String(today.getMonth() + 1).padStart(2, "0"),
        String(today.getDate()).padStart(2, "0")
    ].join("-");

    let startDate = new Date(today);

    if (selectedRange === "7") {

        startDate.setDate(startDate.getDate() - 6);

    } else if (selectedRange === "30") {

        startDate.setDate(startDate.getDate() - 29);

    } else if (selectedRange === "6") {

        startDate.setDate(1);
        startDate.setMonth(startDate.getMonth() - 5);

    } else if (selectedRange === "all" && expenses.length > 0) {

        const earliestDate = expenses
            .map(expense => expense.expenseDate)
            .sort()[0];

        const parts = earliestDate.split("-").map(Number);

        startDate = new Date(parts[0], parts[1] - 1, 1);

    }

    function formatDateKey(date) {

        return [
            date.getFullYear(),
            String(date.getMonth() + 1).padStart(2, "0"),
            String(date.getDate()).padStart(2, "0")
        ].join("-");

    }

    const startKey = formatDateKey(startDate);

    const filteredExpenses = expenses.filter(expense => {

        return (
            expense.expenseDate >= startKey &&
            expense.expenseDate <= todayKey
        );

    });


    // MONTHLY SPENDING CHART

    const monthlyLabels = [];
    const monthlyData = [];

    let monthDate = new Date(
        startDate.getFullYear(),
        startDate.getMonth(),
        1
    );

    while (
        monthDate.getFullYear() < today.getFullYear() ||
        (
            monthDate.getFullYear() === today.getFullYear() &&
            monthDate.getMonth() <= today.getMonth()
        )
    ) {

        const year = monthDate.getFullYear();

        const month = String(
            monthDate.getMonth() + 1
        ).padStart(2, "0");

        const monthKey = `${year}-${month}`;

        monthlyLabels.push(
            monthDate.toLocaleString("en-IN", {
                month: "short",
                year: "2-digit"
            })
        );

        const total = filteredExpenses
            .filter(expense =>
                expense.expenseDate.startsWith(monthKey)
            )
            .reduce(
                (sum, expense) => sum + Number(expense.amount),
                0
            );

        monthlyData.push(total);

        monthDate.setMonth(monthDate.getMonth() + 1);

    }

    if (monthlyChartInstance) {
        monthlyChartInstance.destroy();
    }

    monthlyChartInstance = new Chart(
        document.getElementById("monthlyChart"),
        {
            type: "bar",

            data: {
                labels: monthlyLabels,

                datasets: [{
                    label: "Monthly Spending (₹)",
                    data: monthlyData,
                    backgroundColor: "#3b82f6",
                    borderRadius: 6
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: true,

                plugins: {
                    legend: {
                        labels: {
                            color: textColor
                        }
                    }
                },

                scales: {
                    x: {
                        ticks: {
                            color: textColor,
                            minRotation: 0,
                            maxRotation: 0,
                            autoSkip: false
                        },
                        grid: {
                            color: gridColor
                        }
                    },

                    y: {
                        beginAtZero: true,
                        ticks: {
                            color: textColor
                        },
                        grid: {
                            color: gridColor
                        }
                    }
                }
            }
        }
    );


    // CATEGORY-WISE EXPENSE CHART

    const categoryTotals = {};

    filteredExpenses.forEach(expense => {

        const category =
            categories[expense.categoryId] || "Unknown";

        categoryTotals[category] =
            (categoryTotals[category] || 0) +
            Number(expense.amount);

    });

    if (categoryChartInstance) {
        categoryChartInstance.destroy();
    }

    categoryChartInstance = new Chart(
        document.getElementById("categoryChart"),
        {
            type: "doughnut",

            data: {
                labels: Object.keys(categoryTotals),

                datasets: [{
                    data: Object.values(categoryTotals),

                    backgroundColor: [
                        "#3b82f6",
                        "#22c55e",
                        "#f59e0b",
                        "#ef4444",
                        "#8b5cf6",
                        "#06b6d4",
                        "#ec4899"
                    ]
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: true,

                plugins: {
                    legend: {
                        position: "bottom",

                        labels: {
                            color: textColor
                        }
                    }
                }
            }
        }
    );


    // SPENDING TRENDS CHART

    const trendLabels = [];
    const trendData = [];

    if (selectedRange === "7" || selectedRange === "30") {

        const days = Number(selectedRange);

        for (let i = days - 1; i >= 0; i--) {

            const date = new Date(today);

            date.setDate(date.getDate() - i);

            const dateKey = formatDateKey(date);

            trendLabels.push(
                date.toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short"
                })
            );

            const total = filteredExpenses
                .filter(expense =>
                    expense.expenseDate === dateKey
                )
                .reduce(
                    (sum, expense) => sum + Number(expense.amount),
                    0
                );

            trendData.push(total);

        }

    } else {

        const trendDate = new Date(startDate);

        while (
            trendDate.getFullYear() < today.getFullYear() ||
            (
                trendDate.getFullYear() === today.getFullYear() &&
                trendDate.getMonth() <= today.getMonth()
            )
        ) {

            const year = trendDate.getFullYear();

            const month = String(
                trendDate.getMonth() + 1
            ).padStart(2, "0");

            const monthKey = `${year}-${month}`;

            trendLabels.push(
                trendDate.toLocaleString("en-IN", {
                    month: "short",
                    year: "2-digit"
                })
            );

            const total = filteredExpenses
                .filter(expense =>
                    expense.expenseDate.startsWith(monthKey)
                )
                .reduce(
                    (sum, expense) => sum + Number(expense.amount),
                    0
                );

            trendData.push(total);

            trendDate.setMonth(trendDate.getMonth() + 1);

        }

    }

    if (trendChartInstance) {
        trendChartInstance.destroy();
    }

    trendChartInstance = new Chart(
        document.getElementById("trendChart"),
        {
            type: "line",

            data: {
                labels: trendLabels,

                datasets: [{
                    label: "Spending (₹)",
                    data: trendData,
                    borderColor: "#3b82f6",
                    backgroundColor: "rgba(59, 130, 246, 0.15)",
                    fill: true,
                    tension: 0.4
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: true,

                plugins: {
                    legend: {
                        labels: {
                            color: textColor
                        }
                    }
                },

                scales: {
                    x: {
                        ticks: {
                            color: textColor
                        },
                        grid: {
                            color: gridColor
                        }
                    },

                    y: {
                        beginAtZero: true,
                        ticks: {
                            color: textColor
                        },
                        grid: {
                            color: gridColor
                        }
                    }
                }
            }
        }
    );

}


// ==========================================
// DISPLAY EXPENSES
// ==========================================

function displayExpenses(items = expenses) {

    expenseList.innerHTML = "";

    if (items.length === 0) {

        expenseList.innerHTML = `
            <tr>
                <td colspan="6">
                    ${expenses.length === 0
                        ? "No expenses yet."
                        : "No matching expenses found."}
                </td>
            </tr>
        `;

        return;

    }

    items.forEach((expense, index) => {

        const row = document.createElement("tr");

        const values = [
            index + 1,
            formatAmount(expense.amount),
            categories[expense.categoryId] || "Unknown",
            expense.expenseDate,
            expense.note || "-"
        ];

        values.forEach(value => {

            const cell = document.createElement("td");

            cell.textContent = value;

            row.appendChild(cell);

        });

        const actionCell = document.createElement("td");

        const editButton = document.createElement("button");

        editButton.textContent = "Edit";
        editButton.classList.add("edit-btn");

        editButton.addEventListener("click", function () {
            editExpense(expense);
        });

        actionCell.appendChild(editButton);

        const deleteButton = document.createElement("button");

        deleteButton.textContent = "Delete";
        deleteButton.classList.add("delete-btn");
        deleteButton.style.marginLeft = "8px";

        deleteButton.addEventListener("click", function () {
            deleteExpense(expense.id);
        });

        actionCell.appendChild(deleteButton);

        row.appendChild(actionCell);

        expenseList.appendChild(row);

    });

}


// ==========================================
// LOAD EXPENSES FROM MYSQL
// ==========================================

async function loadExpenses() {

    try {

        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error("Could not load expenses.");
        }

        expenses = await response.json();

        displayExpenses();

        updateDashboard();

    } catch (error) {

        console.error("Loading error:", error);

        alert("Unable to load expenses. Make sure the backend is running.");

    }

    await loadBudgetSummary();

}


// ==========================================
// ADD NEW EXPENSE
// ==========================================

expenseForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    const amount = Number(amountInput.value);
    const categoryName = categoryInput.value.trim();
    const date = dateInput.value;
    const note = noteInput.value.trim();

    if (!Number.isFinite(amount) || amount <= 0) {

        alert("Please enter a valid amount!");

        return;

    }

    if (!categoryName || !date) {

        alert("Please complete all required fields!");

        return;

    }

    if (!isValidDate(date) || date > localToday) {

        alert("Please enter a valid date. Future dates are not allowed!");

        return;

    }

    try {

        const categoryId = await getCategoryId(categoryName);

        const expense = {
            amount: amount,
            categoryId: categoryId,
            expenseDate: date,
            note: note
        };

        const response = await fetch(API_URL, {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify(expense)

        });

        if (!response.ok) {
            throw new Error("Unable to save expense.");
        }

        alert("Expense added successfully!");

        expenseForm.reset();

        dateInput.value = localToday;

        await loadCategories();

        await loadExpenses();

    } catch (error) {

        console.error("Saving error:", error);

        alert("Expense could not be saved. Please try again.");

    }

});


// ==========================================
// DELETE EXPENSE
// ==========================================

async function deleteExpense(id) {

    const confirmDelete = confirm(
        "Are you sure you want to delete this expense?"
    );

    if (!confirmDelete) {
        return;
    }

    try {

        const response = await fetch(`${API_URL}/${id}`, {
            method: "DELETE"
        });

        if (!response.ok) {
            throw new Error("Unable to delete expense.");
        }

        alert("Expense deleted successfully!");

        await loadExpenses();

    } catch (error) {

        console.error("Delete error:", error);

        alert("Could not delete expense. Please try again.");

    }

}


// ==========================================
// EDIT EXPENSE
// ==========================================

async function editExpense(expense) {

    const newAmount = prompt(
        "Enter new amount:",
        expense.amount
    );

    if (newAmount === null) return;

    const newCategory = prompt(
        "Enter category:",
        categories[expense.categoryId] || ""
    );

    if (newCategory === null) return;

    const newDate = prompt(
        "Enter date (YYYY-MM-DD):",
        expense.expenseDate
    );

    if (newDate === null) return;

    const newNote = prompt(
        "Enter new note:",
        expense.note || ""
    );

    if (newNote === null) return;

    const amount = Number(newAmount);
    const categoryName = newCategory.trim();

    if (!Number.isFinite(amount) || amount <= 0) {

        alert("Please enter a valid amount!");

        return;

    }

    if (!categoryName) {

        alert("Please enter a category!");

        return;

    }

    if (!isValidDate(newDate) || newDate > localToday) {

        alert("Please enter a valid date (YYYY-MM-DD).");

        return;

    }

    try {

        const categoryId = await getCategoryId(categoryName);

        const updatedExpense = {
            amount: amount,
            categoryId: categoryId,
            expenseDate: newDate,
            note: newNote.trim()
        };

        const response = await fetch(`${API_URL}/${expense.id}`, {

            method: "PUT",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify(updatedExpense)

        });

        if (!response.ok) {
            throw new Error("Unable to update expense.");
        }

        alert("Expense updated successfully!");

        await loadCategories();

        await loadExpenses();

    } catch (error) {

        console.error("Update error:", error);

        alert("Could not update expense. Please try again.");

    }

}


// ==========================================
// SEARCH AND FILTER EXPENSES
// ==========================================

function applyFilters() {

    const searchText = searchInput.value.trim().toLowerCase();
    const selectedCategory = categoryFilter.value;
    const selectedDate = dateFilter.value;
    const selectedAmount = amountFilter.value;

    const filteredExpenses = expenses.filter(expense => {

        const categoryName =
            categories[expense.categoryId] || "";

        const note = (expense.note || "").toLowerCase();

        const matchesSearch =
            note.includes(searchText) ||
            categoryName.toLowerCase().includes(searchText);

        const matchesCategory =
            !selectedCategory ||
            String(expense.categoryId) === selectedCategory;

        const matchesDate =
            !selectedDate ||
            expense.expenseDate === selectedDate;

        const matchesAmount =
            selectedAmount === "" ||
            Number(expense.amount) === Number(selectedAmount);

        return (
            matchesSearch &&
            matchesCategory &&
            matchesDate &&
            matchesAmount
        );

    });

    displayExpenses(filteredExpenses);

}

searchButton.addEventListener("click", applyFilters);

searchInput.addEventListener("keydown", function (event) {

    if (event.key === "Enter") {

        event.preventDefault();

        applyFilters();

    }

});

categoryFilter.addEventListener("change", applyFilters);

dateFilter.addEventListener("change", applyFilters);

amountFilter.addEventListener("input", applyFilters);

clearFilters.addEventListener("click", function () {

    searchInput.value = "";
    categoryFilter.value = "";
    dateFilter.value = "";
    amountFilter.value = "";

    displayExpenses();

});


// ==========================================
// ANALYTICS DATE RANGE FILTER
// ==========================================

analyticsFilter.addEventListener("change", function () {

    updateCharts();

});


// ==========================================
// SAVE MONTHLY BUDGET
// ==========================================

budgetForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    const categoryInputs = [

        { name: "Food", id: "foodBudget" },
        { name: "Travel", id: "travelBudget" },
        { name: "Shopping", id: "shoppingBudget" },
        { name: "Bills", id: "billsBudget" },
        { name: "Entertainment", id: "entertainmentBudget" }

    ];

    if (!/^\d{4}-\d{2}$/.test(budgetMonth.value)) {

        alert("Please select a valid budget month.");

        return;

    }

    const categoryBudgets = [];

    for (const item of categoryInputs) {

        const categoryId = Object.keys(categories).find(
            id =>
                categories[id].toLowerCase() === item.name.toLowerCase()
        );

        const amount = Number(
            document.getElementById(item.id).value
        );

        if (
            !categoryId ||
            !Number.isFinite(amount) ||
            amount <= 0
        ) {

            alert("Please enter valid budgets for all five categories.");

            return;

        }

        categoryBudgets.push({

            categoryId: Number(categoryId),
            budgetAmount: amount

        });

    }

    const totalBudget = Number(totalBudgetInput.value);

    if (!Number.isFinite(totalBudget) || totalBudget <= 0) {

        alert("Please enter a valid overall monthly budget.");

        return;

    }

    const budgetData = {

        budgetMonth: budgetMonth.value + "-01",
        totalBudget: totalBudget,
        categoryBudgets: categoryBudgets

    };

    try {

        const response = await fetch(BUDGET_API_URL, {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify(budgetData)

        });

        if (!response.ok) {
            throw new Error("Failed to save budget.");
        }

        alert("Monthly budget saved successfully!");

        await loadBudget();

        await loadBudgetSummary();

    } catch (error) {

        console.error("Budget error:", error);

        alert("Could not save the budget. Please try again.");

    }

});


// ==========================================
// LOAD MONTHLY BUDGET
// ==========================================


async function loadBudget() {

    try {

        const response = await fetch(
            `${BUDGET_API_URL}?month=${budgetMonth.value}`,
            {
                credentials: "include"
            }
        );

        if (!response.ok) {
            throw new Error("Failed to load budget.");
        }

        const responseText = await response.text();

        const categoryInputIds = {
            Food: "foodBudget",
            Travel: "travelBudget",
            Shopping: "shoppingBudget",
            Bills: "billsBudget",
            Entertainment: "entertainmentBudget"
        };

        // Clear all budget fields first
        totalBudgetInput.value = "";

        Object.values(categoryInputIds).forEach(id => {
            document.getElementById(id).value = "";
        });

        // No saved budget for this month
        if (!responseText.trim()) {
            return;
        }

        const budget = JSON.parse(responseText);

        if (!budget) {
            return;
        }

        totalBudgetInput.value = budget.totalBudget ?? "";

        for (const item of budget.categoryBudgets || []) {

            const inputId = categoryInputIds[item.category.name];

            if (inputId) {
                document.getElementById(inputId).value =
                    item.budgetAmount ?? "";
            }
        }

    } catch (error) {

        console.error("Load budget error:", error);

    }

}



// ==========================================
// BUDGET MONTH CHANGE
// ==========================================

budgetMonth.addEventListener("change", async function () {

    await loadBudget();

    await loadBudgetSummary();

});


// ==========================================
// LOAD BUDGET SUMMARY
// ==========================================


async function loadBudgetSummary() {

    try {

        const response = await fetch(
            `${BUDGET_API_URL}/summary?month=${budgetMonth.value}`,
            {
                credentials: "include"
            }
        );

        if (!response.ok) {
            throw new Error("Failed to load budget summary.");
        }

        const responseText = await response.text();

        // Handle an empty response
        if (!responseText.trim()) {

            budgetSummary.innerHTML =
                "<p>No budget has been set for this month.</p>";

            return;
        }

        const summary = JSON.parse(responseText);

        // Handle a null response
        if (!summary) {

            budgetSummary.innerHTML =
                "<p>No budget has been set for this month.</p>";

            return;
        }

        const totalPercentage = Number(summary.percentageUsed) || 0;

        const totalWidth = Math.min(
            Math.max(totalPercentage, 0),
            100
        );

        let totalStatus = "";

        if (totalPercentage >= 100) {

            totalStatus =
                '<p class="budget-danger">Budget exceeded!</p>';

        } else if (totalPercentage >= 80) {

            totalStatus =
                '<p class="budget-warning">You have used 80% or more of your budget.</p>';

        }

        let html = `

            <div class="budget-progress-card">

                <h3>Overall Monthly Budget</h3>

                <p>Budget: ${formatAmount(summary.totalBudget)}</p>

                <p>Spent: ${formatAmount(summary.totalSpent)}</p>

                <p>Remaining: ${formatAmount(summary.remainingBudget)}</p>

                <p>${totalPercentage.toFixed(2)}% used</p>

                <div class="budget-progress-bar">

                    <div
                        class="budget-progress-fill"
                        style="width: ${totalWidth}%;">
                    </div>

                </div>

                ${totalStatus}

            </div>

        `;

        (summary.categories || []).forEach(category => {

            const percentage =
                Number(category.percentageUsed) || 0;

            const width = Math.min(
                Math.max(percentage, 0),
                100
            );

            let status = "";

            if (percentage >= 100) {

                status =
                    '<p class="budget-danger">Budget exceeded!</p>';

            } else if (percentage >= 80) {

                status =
                    '<p class="budget-warning">80% or more used.</p>';

            }

            html += `

                <div class="budget-progress-card">

                    <h3>${category.categoryName}</h3>

                    <p>Budget: ${formatAmount(category.budgetAmount)}</p>

                    <p>Spent: ${formatAmount(category.spent)}</p>

                    <p>Remaining: ${formatAmount(category.remaining)}</p>

                    <p>${percentage.toFixed(2)}% used</p>

                    <div class="budget-progress-bar">

                        <div
                            class="budget-progress-fill"
                            style="width: ${width}%;">
                        </div>

                    </div>

                    ${status}

                </div>

            `;

        });

        budgetSummary.innerHTML = html;

    } catch (error) {

        console.error("Budget summary error:", error);

        budgetSummary.innerHTML =
            "<p>Unable to load budget summary.</p>";

    }

}



// ==========================================
// DARK MODE TOGGLE
// ==========================================

if (localStorage.getItem("theme") === "dark") {

    document.body.classList.add("dark-mode");

    themeToggle.textContent = "Light Mode";

} else {

    themeToggle.textContent = "Dark Mode";

}

themeToggle.addEventListener("click", function () {

    document.body.classList.toggle("dark-mode");

    if (document.body.classList.contains("dark-mode")) {

        localStorage.setItem("theme", "dark");

        themeToggle.textContent = "Light Mode";

    } else {

        localStorage.setItem("theme", "light");

        themeToggle.textContent = "Dark Mode";

    }

    updateCharts();

});


// ==========================================
// INITIALIZE DASHBOARD DATA
// ==========================================

async function initializeApp() {

    await loadCategories();

    await loadBudget();

    await loadExpenses();

    await loadBudgetSummary();

}


// ==========================================
// GENERATE MONTHLY PDF REPORT
// ==========================================

generatePdfButton.addEventListener("click", async function () {

    const month = reportMonth.value;

    if (!month) {

        alert("Please select a month first.");

        return;

    }

    try {

        generatePdfButton.disabled = true;
        generatePdfButton.textContent = "Generating...";

        const response = await fetch(
            `http://localhost:8080/api/reports/monthly?month=${encodeURIComponent(month)}`
        );

        if (!response.ok) {
            throw new Error("Unable to generate PDF report.");
        }

        const pdfBlob = await response.blob();

        const downloadUrl = window.URL.createObjectURL(pdfBlob);

        const link = document.createElement("a");

        link.href = downloadUrl;
        link.download = `Cashlytics-Monthly-Report-${month}.pdf`;

        document.body.appendChild(link);

        link.click();

        link.remove();

        window.URL.revokeObjectURL(downloadUrl);

        alert("Monthly PDF report downloaded successfully!");

    } catch (error) {

        console.error("PDF Report Error:", error);

        alert("Could not generate PDF report. Please try again.");

    } finally {

        generatePdfButton.disabled = false;

        generatePdfButton.textContent = "Generate PDF Report";

    }

});


// ==========================================
// EXPORT EXPENSES TO CSV
// ==========================================

exportCsvButton.addEventListener("click", async function () {

   try {

    exportCsvButton.disabled = true;
    exportCsvButton.textContent = "Exporting...";

    const response = await fetch(
        "http://localhost:8080/api/reports/expenses.csv",
        {
            credentials: "include"
        }
    );

    if (!response.ok) {
        throw new Error("Unable to export expenses.");
    }

        const csvBlob = await response.blob();

        const downloadUrl = window.URL.createObjectURL(csvBlob);

        const link = document.createElement("a");

        link.href = downloadUrl;
        link.download = "Cashlytics-Expenses.csv";

        document.body.appendChild(link);

        link.click();

        link.remove();

        window.URL.revokeObjectURL(downloadUrl);

        alert("Expenses exported successfully!");

    } catch (error) {

        console.error("CSV Export Error:", error);

        alert("Could not export expenses. Please try again.");

    } finally {

        exportCsvButton.disabled = false;

        exportCsvButton.textContent = "Export Expenses to CSV";

    }

});


// ==========================================
// AUTHENTICATION: SHOW LOGIN SCREEN
// ==========================================

function showLoginScreen() {

    authSection.hidden = false;

    appHeader.hidden = true;

    appContainer.hidden = true;

    loginForm.hidden = false;

    registerForm.hidden = true;

    authMessage.textContent = "";

    welcomePopup.classList.add("show");
}


// ==========================================
// AUTHENTICATION: SHOW REGISTRATION SCREEN
// ==========================================

showRegisterButton.addEventListener("click", function () {

    loginForm.hidden = true;

    registerForm.hidden = false;

    authMessage.textContent = "";

});


showLoginButton.addEventListener("click", function () {

    loginForm.hidden = false;

    registerForm.hidden = true;

    authMessage.textContent = "";

});


// ==========================================
// AUTHENTICATION: SHOW DASHBOARD
// ==========================================


async function showDashboard() {

    await initializeApp();

    authSection.hidden = true;

    appHeader.hidden = false;

    appContainer.hidden = false;

}



// ==========================================
// AUTHENTICATION: USER REGISTRATION
// ==========================================

registerForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    const userData = {

        name: registerName.value.trim(),

        email: registerEmail.value.trim(),

        password: registerPassword.value

    };

    if (!userData.name) {

        authMessage.textContent = "Please enter your name.";

        return;

    }

    if (userData.password.length < 8) {

        authMessage.textContent =
            "Password must contain at least 8 characters.";

        return;

    }

    try {

        const response = await fetch(
    `${AUTH_API_URL}/register`,
    {
        method: "POST",

        headers: {
            "Content-Type": "application/json"
        },

        credentials: "include",

        body: JSON.stringify(userData)
    }
);

        const resultText = await response.text();

        let result = {};

        try {
            result = resultText ? JSON.parse(resultText) : {};
        } catch {
            result = {};
        }

        if (!response.ok) {

            throw new Error(
                result.message || "Registration failed."
            );

        }

        alert("Registration successful! Please log in.");

        registerForm.reset();

        loginEmail.value = userData.email;

        loginForm.hidden = false;

        registerForm.hidden = true;

        authMessage.textContent = "";

    } catch (error) {

        console.error("Registration error:", error);

        authMessage.textContent = error.message;

    }

});


// ==========================================
// AUTHENTICATION: USER LOGIN
// ==========================================

loginForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    const loginData = {

        email: loginEmail.value.trim(),

        password: loginPassword.value

    };

    try {

        const response = await fetch(
    `${AUTH_API_URL}/login`,
    {
        method: "POST",

        headers: {
            "Content-Type": "application/json"
        },

        credentials: "include",

        body: JSON.stringify(loginData)
    }
);

        const resultText = await response.text();

        let result = {};

        try {
            result = resultText ? JSON.parse(resultText) : {};
        } catch {
            result = {};
        }

        if (!response.ok) {

            throw new Error(
                result.message || "Invalid email or password."
            );

        }
await showDashboard();

loginForm.reset();

    } catch (error) {

        console.error("Login error:", error);

        authMessage.textContent =
            error.message || "Login failed. Please try again.";

    }

});

// ==========================================
// AUTHENTICATION: USER LOGOUT
// ==========================================

logoutButton.addEventListener("click", async function () {

    const confirmLogout = confirm(
        "Are you sure you want to log out?"
    );

    if (!confirmLogout) {
        return;
    }

    try {

        const response = await fetch(
            `${AUTH_API_URL}/logout`,
            {
                method: "POST",
                credentials: "include"
            }
        );

        if (!response.ok) {
            throw new Error("Logout failed.");
        }

        // Clear previous user's data
        expenses = [];
        categories = {};

        // Clear budget summary
        budgetSummary.innerHTML =
            "<p>No budget has been set for this month.</p>";

        displayExpenses();

        showLoginScreen();

    } catch (error) {

        console.error("Logout error:", error);

        alert("Could not log out. Please try again.");

    }

});



// ==========================================
// AUTHENTICATION: CHECK EXISTING SESSION
// ==========================================

async function checkLoginSession() {

    try {

        const response = await fetch(
            `${AUTH_API_URL}/me`
        );

        if (response.ok) {

            await showDashboard();

        } else {

            showLoginScreen();

        }

    } catch (error) {

        console.error("Session check error:", error);

        showLoginScreen();

        authMessage.textContent =
            "Unable to connect to the server. Please start the backend.";

    }

}


// ==========================================
// START CASHLYTICS
// ==========================================

checkLoginSession();
