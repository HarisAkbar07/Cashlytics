                                        -- EXPENSE TRACKER --

-- CREATE DATABASE --
CREATE DATABASE ExpenseTracker;

USE ExpenseTracker;


-- CREATE CATEGORIES TABLE
CREATE TABLE categories (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL UNIQUE
);


-- CREATE EXPENSES TABLE 
CREATE TABLE expenses (
    id INT PRIMARY KEY AUTO_INCREMENT,
    amount DECIMAL(10,2) NOT NULL CHECK (amount > 0),
    category_id INT NOT NULL,
    expense_date DATE NOT NULL,
    note VARCHAR(255),

    FOREIGN KEY (category_id)
    REFERENCES categories(id)
);
