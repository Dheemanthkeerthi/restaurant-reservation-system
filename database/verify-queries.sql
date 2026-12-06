-- Queries for the Screenshot 8 (database evidence)
USE restaurant_db;
SHOW TABLES;
SELECT * FROM menu_category;
SELECT * FROM menu_item;
SELECT * FROM dining_table;
SELECT * FROM customer;
SELECT * FROM reservation;

-- Foreign-key relationship evidence
SELECT TABLE_NAME, COLUMN_NAME, CONSTRAINT_NAME, REFERENCED_TABLE_NAME, REFERENCED_COLUMN_NAME
FROM information_schema.KEY_COLUMN_USAGE
WHERE TABLE_SCHEMA = 'restaurant_db' AND REFERENCED_TABLE_NAME IS NOT NULL;

-- Joined view of reservations
SELECT r.reservation_code, c.customer_name, t.table_number, r.reservation_date,
       r.start_time, r.end_time, r.guest_count, r.status
FROM reservation r
JOIN customer c ON c.customer_id = r.customer_id
JOIN dining_table t ON t.table_id = r.table_id
ORDER BY r.reservation_date, r.start_time;
