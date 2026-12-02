USE ExpenseTracker;


-- INSERT CATEGORIES
INSERT INTO categories (name)
VALUES
('Food'),
('Travel'),
('Shopping'),
('Bills'),
('Entertainment');


-- DISPLAY ALL CATEGORIES
SELECT * FROM categories;


-- INSERT SAMPLE EXPENSES
INSERT INTO expenses
(amount, category_id, expense_date, note)
VALUES
(250.00, 1, '2026-11-24', 'Lunch'),
(100.00, 2, '2026-11-24', 'Bus ticket'),
(500.00, 3, '2026-11-24', 'New shirt'),
(1200.00, 4, '2026-11-24', 'Electricity bill'),
(300.00, 5, '2026-11-24', 'Movie ticket');


-- DISPLAY ALL EXPENSES
SELECT * FROM expenses;