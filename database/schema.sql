-- Cloud Kitchen & Multi-Brand Order Manager MySQL Schema
CREATE DATABASE IF NOT EXISTS cloud_kitchen_db;
USE cloud_kitchen_db;

DROP TABLE IF EXISTS order_items;
DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS menu_items;
DROP TABLE IF EXISTS brands;

CREATE TABLE brands (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    cuisine_type VARCHAR(80) NOT NULL,
    accent_color VARCHAR(20) DEFAULT '#00f5d4',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE menu_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    brand_id INT NOT NULL,
    name VARCHAR(120) NOT NULL,
    category VARCHAR(60) NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    is_veg BOOLEAN DEFAULT TRUE,
    is_available BOOLEAN DEFAULT TRUE,
    prep_time_mins INT DEFAULT 15,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (brand_id) REFERENCES brands(id) ON DELETE CASCADE
);

CREATE TABLE orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_code VARCHAR(25) NOT NULL UNIQUE,
    customer_name VARCHAR(100) NOT NULL,
    customer_phone VARCHAR(20) NOT NULL,
    delivery_platform ENUM('Direct', 'Swiggy', 'Zomato', 'ONDC') DEFAULT 'Direct',
    status ENUM('New', 'Preparing', 'Packed', 'Out for Delivery', 'Delivered', 'Cancelled') DEFAULT 'New',
    total_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    notes VARCHAR(255) DEFAULT '',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE order_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT NOT NULL,
    menu_item_id INT NOT NULL,
    quantity INT NOT NULL CHECK (quantity > 0),
    unit_price DECIMAL(10, 2) NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (menu_item_id) REFERENCES menu_items(id) ON DELETE RESTRICT
);

-- Seed Brands
INSERT INTO brands (name, cuisine_type, accent_color, is_active) VALUES
('Biryani House', 'Hyderabadi & Mughlai', '#f97316', TRUE),
('Burger Lab', 'Gourmet Smash Burgers', '#06b6d4', TRUE),
('South Express', 'Authentic Tiffin & Dosa', '#10b981', TRUE);

-- Seed Menu Items
INSERT INTO menu_items (brand_id, name, category, price, is_veg, is_available, prep_time_mins) VALUES
(1, 'Hyderabadi Chicken Dum Biryani', 'Main Course', 260.00, FALSE, TRUE, 20),
(1, 'Paneer Tikka Subz Biryani', 'Main Course', 230.00, TRUE, TRUE, 18),
(1, 'Mirchi Ka Salan & Raita Combo', 'Sides', 60.00, TRUE, TRUE, 5),
(2, 'Double Cyber Smash Burger', 'Burgers', 240.00, FALSE, TRUE, 12),
(2, 'Truffle Mushroom Melt Burger', 'Burgers', 210.00, TRUE, TRUE, 12),
(2, 'Peri-Peri Loaded Fries', 'Sides', 130.00, TRUE, TRUE, 8),
(3, 'Ghee Podi Masala Dosa', 'Tiffin', 120.00, TRUE, TRUE, 10),
(3, 'Mini Tiffin Filter Coffee Combo', 'Combos', 150.00, TRUE, TRUE, 10),
(3, 'Chettinad Pepper Chicken Fry', 'Starters', 195.00, FALSE, FALSE, 15);

-- Seed Sample Orders
INSERT INTO orders (order_code, customer_name, customer_phone, delivery_platform, status, total_amount, notes) VALUES
('CK-1001', 'Arjun Karthik', '9840112233', 'Swiggy', 'Preparing', 550.00, 'Extra raita packets'),
('CK-1002', 'Priya Dharshini', '9840445566', 'Zomato', 'New', 370.00, 'Less spicy please'),
('CK-1003', 'Rahul Menon', '9840778899', 'Direct', 'Packed', 270.00, 'Call on arrival');

INSERT INTO order_items (order_id, menu_item_id, quantity, unit_price) VALUES
(1, 1, 2, 260.00),
(1, 3, 1, 30.00),
(2, 4, 1, 240.00),
(2, 6, 1, 130.00),
(3, 7, 1, 120.00),
(3, 8, 1, 150.00);
