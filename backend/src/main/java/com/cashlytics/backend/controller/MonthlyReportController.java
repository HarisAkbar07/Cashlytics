
package com.cashlytics.backend.controller;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.time.YearMonth;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.Map;

import com.cashlytics.backend.entity.User;
import com.cashlytics.backend.repository.UserRepository;

import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;

import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/reports")
public class MonthlyReportController {

    private final JdbcTemplate jdbcTemplate;
    private final UserRepository userRepository;

    public MonthlyReportController(
            JdbcTemplate jdbcTemplate,
            UserRepository userRepository) {

        this.jdbcTemplate = jdbcTemplate;
        this.userRepository = userRepository;
    }

    // Get the currently logged-in user
    private User getLoggedInUser(Authentication authentication) {

        return userRepository.findByEmail(authentication.getName())
                .orElseThrow(() -> new RuntimeException("User not found"));
    }

    // GENERATE MONTHLY PDF REPORT
    @GetMapping("/monthly")
    public ResponseEntity<byte[]> generateMonthlyReport(
            @RequestParam String month,
            Authentication authentication) throws IOException {

        User user = getLoggedInUser(authentication);
        Integer userId = user.getId();

        // Validate selected month
        try {
            YearMonth.parse(month);
        } catch (DateTimeParseException e) {
            return ResponseEntity.badRequest()
                    .contentType(MediaType.TEXT_PLAIN)
                    .body("Invalid month. Use YYYY-MM format."
                            .getBytes(java.nio.charset.StandardCharsets.UTF_8));
        }

        // GET THIS USER'S MONTHLY EXPENSES
        String expenseSql = """
                SELECT e.id, e.amount, c.name AS category,
                       e.expense_date, e.note
                FROM expenses e
                JOIN categories c ON e.category_id = c.id
                WHERE DATE_FORMAT(e.expense_date, '%Y-%m') = ?
                AND e.user_id = ?
                ORDER BY e.expense_date, e.id
                """;

        List<Map<String, Object>> expenses =
                jdbcTemplate.queryForList(expenseSql, month, userId);

        // GET THIS USER'S TOTAL EXPENSES
        String totalSql = """
                SELECT COALESCE(SUM(amount), 0)
                FROM expenses
                WHERE DATE_FORMAT(expense_date, '%Y-%m') = ?
                AND user_id = ?
                """;

        BigDecimal total = jdbcTemplate.queryForObject(
                totalSql,
                BigDecimal.class,
                month,
                userId
        );

        if (total == null) {
            total = BigDecimal.ZERO;
        }

        // GET THIS USER'S CATEGORY-WISE TOTALS
       
        // GET DEFAULT CATEGORIES + CUSTOM CATEGORIES USED THIS MONTH
        String categorySql = """
                SELECT selected.category,
                       COALESCE(SUM(monthly.amount), 0) AS total
                FROM (
                    SELECT 'Food' AS category
                    UNION SELECT 'Travel'
                    UNION SELECT 'Shopping'
                    UNION SELECT 'Bills'
                    UNION SELECT 'Entertainment'

                    UNION

                    SELECT DISTINCT c.name AS category
                    FROM expenses e
                    JOIN categories c ON e.category_id = c.id
                    WHERE DATE_FORMAT(e.expense_date, '%Y-%m') = ?
                    AND e.user_id = ?
                ) selected

                LEFT JOIN (
                    SELECT c.name AS category, e.amount
                    FROM expenses e
                    JOIN categories c ON e.category_id = c.id
                    WHERE DATE_FORMAT(e.expense_date, '%Y-%m') = ?
                    AND e.user_id = ?
                ) monthly
                ON selected.category = monthly.category

                GROUP BY selected.category

                ORDER BY
                    CASE selected.category
                        WHEN 'Food' THEN 1
                        WHEN 'Travel' THEN 2
                        WHEN 'Shopping' THEN 3
                        WHEN 'Bills' THEN 4
                        WHEN 'Entertainment' THEN 5
                        ELSE 6
                    END,
                    selected.category
                """;

        List<Map<String, Object>> categoryTotals =
                jdbcTemplate.queryForList(
                        categorySql,
                        month, userId,
                        month, userId
                );

        // CREATE PDF
        try (
                PDDocument document = new PDDocument();
                ByteArrayOutputStream output = new ByteArrayOutputStream()
        ) {

            ReportPage pdf = new ReportPage(document);

            pdf.line("CASHLYTICS", 22, true);
            pdf.line("MONTHLY EXPENSE REPORT", 16, true);
            pdf.line("Month: " + month, 12, false);
            pdf.line("---------------------------------------------", 10, false);

            pdf.line("MONTHLY SUMMARY", 14, true);
            pdf.line("Total Expenses: Rs. " + total.toPlainString(), 12, true);
            pdf.line("Number of Transactions: " + expenses.size(), 12, false);

            pdf.space(12);

            pdf.line("CATEGORY-WISE SPENDING", 14, true);

            for (Map<String, Object> category : categoryTotals) {

                String name = String.valueOf(category.get("category"));

                BigDecimal categoryTotal =
                        new BigDecimal(String.valueOf(category.get("total")));

                pdf.line(
                        name + ": Rs. " + categoryTotal.toPlainString(),
                        11,
                        false
                );
            }

            pdf.space(12);

            pdf.line("TRANSACTION DETAILS", 14, true);
            pdf.line("---------------------------------------------", 10, false);

            if (expenses.isEmpty()) {

                pdf.line("No expenses recorded for this month.", 11, false);

            } else {

                for (Map<String, Object> expense : expenses) {

                    pdf.line(
                            "Expense ID: " + expense.get("id"),
                            11,
                            true
                    );

                    pdf.line(
                            "Amount: Rs. " + expense.get("amount"),
                            10,
                            false
                    );

                    pdf.line(
                            "Category: " + expense.get("category"),
                            10,
                            false
                    );

                    pdf.line(
                            "Date: " + expense.get("expense_date"),
                            10,
                            false
                    );

                    String note = String.valueOf(expense.get("note"));

                    pdf.paragraph("Note: " + note, 10);

                    pdf.space(8);
                }
            }

            pdf.line("---------------------------------------------", 10, false);
            pdf.line("Generated by Cashlytics Expense Tracker", 10, false);

            pdf.closePage();

            document.save(output);

            String filename =
                    "Cashlytics-Monthly-Report-" + month + ".pdf";

            return ResponseEntity.ok()
                    .contentType(MediaType.APPLICATION_PDF)
                    .header(
                            HttpHeaders.CONTENT_DISPOSITION,
                            "attachment; filename=\"" + filename + "\""
                    )
                    .body(output.toByteArray());
        }
    }

    // EXPORT THIS USER'S EXPENSES TO CSV
    @GetMapping("/expenses.csv")
    public ResponseEntity<byte[]> exportExpensesToCsv(
            Authentication authentication) {

        User user = getLoggedInUser(authentication);
        Integer userId = user.getId();

        String sql = """
                SELECT e.id, e.amount, c.name AS category,
                       e.expense_date, e.note
                FROM expenses e
                JOIN categories c ON e.category_id = c.id
                WHERE e.user_id = ?
                ORDER BY e.expense_date, e.id
                """;

        List<Map<String, Object>> expenses =
                jdbcTemplate.queryForList(sql, userId);

        StringBuilder csv = new StringBuilder();

        // CSV HEADER
        csv.append("ID,Amount,Category,Date,Note\n");

        // CSV DATA
        for (Map<String, Object> expense : expenses) {

            csv.append(expense.get("id")).append(",");
            csv.append(expense.get("amount")).append(",");
            csv.append(csvEscape(expense.get("category"))).append(",");
            csv.append(expense.get("expense_date")).append(",");
            csv.append(csvEscape(expense.get("note"))).append("\n");
        }

        byte[] csvBytes = csv.toString()
                .getBytes(java.nio.charset.StandardCharsets.UTF_8);

        return ResponseEntity.ok()
                .contentType(
                        MediaType.parseMediaType("text/csv;charset=UTF-8")
                )
                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"Cashlytics-Expenses.csv\""
                )
                .body(csvBytes);
    }

    // HANDLE COMMAS AND QUOTES IN CSV VALUES
    private String csvEscape(Object value) {

        if (value == null) {
            return "";
        }

        String text = String.valueOf(value);
        text = text.replace("\"", "\"\"");

        return "\"" + text + "\"";
    }

    // PDF PAGE HELPER
    private static class ReportPage {

        private final PDDocument document;

        private PDPageContentStream content;

        private float y = 750;

        private final PDType1Font regular =
                new PDType1Font(Standard14Fonts.FontName.HELVETICA);

        private final PDType1Font bold =
                new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD);

        ReportPage(PDDocument document) throws IOException {
            this.document = document;
            newPage();
        }

        private void newPage() throws IOException {

            closePage();

            PDPage page = new PDPage();
            document.addPage(page);

            content = new PDPageContentStream(document, page);

            y = 750;
        }

        void closePage() throws IOException {

            if (content != null) {
                content.close();
                content = null;
            }
        }

        void space(float amount) {
            y -= amount;
        }

        void line(String text, int size, boolean isBold)
                throws IOException {

            if (y < 55) {
                newPage();
            }

            String safeText = text.replaceAll("[^\\x20-\\x7E]", "?");

            content.beginText();

            content.setFont(isBold ? bold : regular, size);

            content.newLineAtOffset(50, y);

            content.showText(safeText);

            content.endText();

            y -= size + 7;
        }

        void paragraph(String text, int size) throws IOException {

            String[] words = text.split("\\s+");

            StringBuilder currentLine = new StringBuilder();

            for (String word : words) {

                String testLine = currentLine.length() == 0
                        ? word
                        : currentLine + " " + word;

                if (testLine.length() > 85) {

                    line(currentLine.toString(), size, false);

                    currentLine = new StringBuilder(word);

                } else {

                    currentLine = new StringBuilder(testLine);
                }
            }

            if (currentLine.length() > 0) {
                line(currentLine.toString(), size, false);
            }
        }
    }
}
