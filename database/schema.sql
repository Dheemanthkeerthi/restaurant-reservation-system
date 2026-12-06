-- Restaurant Table Reservation and Menu Management System
-- MySQL 8 / InnoDB. Run this in MySQL Workbench (optional: the Spring Boot app can also create the tables).
CREATE DATABASE IF NOT EXISTS restaurant_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE restaurant_db;

CREATE TABLE IF NOT EXISTS menu_category (
    category_id    BIGINT       NOT NULL AUTO_INCREMENT,
    category_name  VARCHAR(100) NOT NULL,
    description    VARCHAR(255) NULL,
    active         BIT(1)       NOT NULL DEFAULT b'1',
    PRIMARY KEY (category_id),
    CONSTRAINT uk_menu_category_name UNIQUE (category_name)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS menu_item (
    menu_item_id        BIGINT        NOT NULL AUTO_INCREMENT,
    item_code           VARCHAR(30)   NOT NULL,
    item_name           VARCHAR(100)  NOT NULL,
    category_id         BIGINT        NOT NULL,
    price               DECIMAL(10,2) NOT NULL,
    dietary_label       VARCHAR(20)   NOT NULL,
    availability_status VARCHAR(20)   NOT NULL DEFAULT 'AVAILABLE',
    PRIMARY KEY (menu_item_id),
    CONSTRAINT uk_menu_item_code UNIQUE (item_code),
    CONSTRAINT fk_menu_item_category FOREIGN KEY (category_id) REFERENCES menu_category (category_id),
    CONSTRAINT ck_menu_item_price CHECK (price > 0)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS dining_table (
    table_id         BIGINT      NOT NULL AUTO_INCREMENT,
    table_number     INT         NOT NULL,
    seating_capacity INT         NOT NULL,
    section_name     VARCHAR(50) NOT NULL,
    table_status     VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    PRIMARY KEY (table_id),
    CONSTRAINT uk_dining_table_number UNIQUE (table_number),
    CONSTRAINT ck_dining_table_capacity CHECK (seating_capacity BETWEEN 1 AND 50)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS customer (
    customer_id   BIGINT       NOT NULL AUTO_INCREMENT,
    customer_name VARCHAR(100) NOT NULL,
    phone         VARCHAR(20)  NOT NULL,
    email         VARCHAR(100) NULL,
    notes         VARCHAR(255) NULL,
    PRIMARY KEY (customer_id),
    CONSTRAINT uk_customer_phone UNIQUE (phone)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS reservation (
    reservation_id   BIGINT      NOT NULL AUTO_INCREMENT,
    reservation_code VARCHAR(30) NOT NULL,
    customer_id      BIGINT      NOT NULL,
    table_id         BIGINT      NOT NULL,
    reservation_date DATE        NOT NULL,
    start_time       TIME        NOT NULL,
    end_time         TIME        NOT NULL,
    guest_count      INT         NOT NULL,
    status           VARCHAR(20) NOT NULL DEFAULT 'BOOKED',
    special_request  VARCHAR(255) NULL,
    PRIMARY KEY (reservation_id),
    CONSTRAINT uk_reservation_code UNIQUE (reservation_code),
    CONSTRAINT fk_reservation_customer FOREIGN KEY (customer_id) REFERENCES customer (customer_id),
    CONSTRAINT fk_reservation_table FOREIGN KEY (table_id) REFERENCES dining_table (table_id),
    CONSTRAINT ck_reservation_time CHECK (end_time > start_time),
    CONSTRAINT ck_reservation_guests CHECK (guest_count BETWEEN 1 AND 50),
    INDEX idx_reservation_table_date (table_id, reservation_date)
) ENGINE=InnoDB;
