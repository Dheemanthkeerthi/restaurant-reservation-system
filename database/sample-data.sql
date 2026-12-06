-- Sample data. Run AFTER the tables exist (schema.sql, or after the Spring Boot app has started once).
USE restaurant_db;

INSERT INTO menu_category (category_name, description, active) VALUES
 ('Starters',  'Light bites to begin the meal', b'1'),
 ('Main Course','Rice, breads and curries',      b'1'),
 ('Desserts',  'Sweet endings',                  b'1'),
 ('Beverages', 'Hot and cold drinks',            b'1');

INSERT INTO menu_item (item_code, item_name, category_id, price, dietary_label, availability_status) VALUES
 ('ST-001', 'Paneer Tikka',        1, 220.00, 'VEG',     'AVAILABLE'),
 ('ST-002', 'Chicken 65',          1, 260.00, 'NON_VEG', 'AVAILABLE'),
 ('MC-001', 'Veg Biryani',         2, 240.00, 'VEG',     'AVAILABLE'),
 ('MC-002', 'Butter Chicken',      2, 320.00, 'NON_VEG', 'AVAILABLE'),
 ('MC-003', 'Dal Tadka',           2, 180.00, 'VEG',     'UNAVAILABLE'),
 ('DS-001', 'Gulab Jamun',         3,  90.00, 'VEG',     'AVAILABLE'),
 ('BV-001', 'Masala Chai',         4,  40.00, 'VEG',     'AVAILABLE'),
 ('BV-002', 'Fresh Lime Soda',     4,  70.00, 'VEGAN',   'AVAILABLE');

INSERT INTO dining_table (table_number, seating_capacity, section_name, table_status) VALUES
 (1, 2, 'Indoor',  'ACTIVE'),
 (2, 4, 'Indoor',  'ACTIVE'),
 (3, 4, 'Window',  'ACTIVE'),
 (4, 6, 'Patio',   'ACTIVE'),
 (5, 8, 'Private', 'ACTIVE'),
 (6, 4, 'Patio',   'MAINTENANCE');

INSERT INTO customer (customer_name, phone, email, notes) VALUES
 ('Anita Rao',    '9876543210', 'anita.rao@example.com', 'Prefers window seating'),
 ('Karthik Iyer', '9123456780', 'karthik@example.com',   NULL),
 ('Meera Nair',   '9988776655', NULL,                    'Vegetarian'),
 ('Rahul Shah',   '9090909090', 'rahul.shah@example.com','Birthday celebrations');

-- Reservations for today (CURDATE()) so the dashboard has data.
INSERT INTO reservation (reservation_code, customer_id, table_id, reservation_date, start_time, end_time, guest_count, status, special_request) VALUES
 (CONCAT('RES-', DATE_FORMAT(CURDATE(), '%Y%m%d'), '-0001'), 1, 1, CURDATE(), '12:00:00', '13:30:00', 2, 'COMPLETED',  NULL),
 (CONCAT('RES-', DATE_FORMAT(CURDATE(), '%Y%m%d'), '-0002'), 2, 2, CURDATE(), '19:00:00', '20:30:00', 4, 'BOOKED',     'Quiet corner please'),
 (CONCAT('RES-', DATE_FORMAT(CURDATE(), '%Y%m%d'), '-0003'), 3, 4, CURDATE(), '20:00:00', '21:30:00', 5, 'BOOKED',     NULL),
 (CONCAT('RES-', DATE_FORMAT(CURDATE(), '%Y%m%d'), '-0004'), 4, 5, CURDATE(), '18:00:00', '19:30:00', 8, 'CHECKED_IN', 'Birthday cake arrangement'),
 (CONCAT('RES-', DATE_FORMAT(CURDATE(), '%Y%m%d'), '-0005'), 1, 3, CURDATE(), '21:00:00', '22:00:00', 3, 'CANCELLED',  NULL);
