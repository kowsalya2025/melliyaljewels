-- ============================================================================
-- MELLIYAL BOUTIQUE (மெல்லியல் Boutique) - Full-Stack E-Commerce Database Schema
-- Compatible with MySQL 8.0+ and MariaDB 10.4+ (XAMPP)
-- Character Set: utf8mb4 (Supports Tamil & English Unicode seamlessly)
-- ============================================================================

CREATE DATABASE IF NOT EXISTS `melliyal_boutique`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `melliyal_boutique`;

SET FOREIGN_KEY_CHECKS = 0;

-- ----------------------------------------------------------------------------
-- 1. ADMINS
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS `admins`;
CREATE TABLE `admins` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(120) NOT NULL,
  `email` VARCHAR(160) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `role` ENUM('owner','manager') NOT NULL DEFAULT 'owner',
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `last_login_at` DATETIME NULL DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_admins_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 2. CUSTOMERS
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS `customers`;
CREATE TABLE `customers` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `full_name` VARCHAR(150) NOT NULL,
  `email` VARCHAR(160) NOT NULL,
  `mobile` VARCHAR(20) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `reset_token_hash` VARCHAR(255) NULL DEFAULT NULL,
  `reset_token_expires_at` DATETIME NULL DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_customers_email` (`email`),
  KEY `idx_customers_mobile` (`mobile`),
  KEY `idx_customers_active` (`is_active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 3. CATEGORIES
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS `categories`;
CREATE TABLE `categories` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(120) NOT NULL,
  `slug` VARCHAR(140) NOT NULL,
  `code_prefix` VARCHAR(10) NOT NULL,
  `description` TEXT NULL,
  `image_url` VARCHAR(500) NULL DEFAULT NULL,
  `sort_order` INT NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_categories_slug` (`slug`),
  UNIQUE KEY `uq_categories_prefix` (`code_prefix`),
  KEY `idx_categories_active` (`is_active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 4. PRODUCTS
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS `products`;
CREATE TABLE `products` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `category_id` INT UNSIGNED NOT NULL,
  `product_code` VARCHAR(32) NOT NULL,
  `name` VARCHAR(200) NOT NULL,
  `slug` VARCHAR(220) NOT NULL,
  `description` TEXT NULL,
  `material` VARCHAR(160) NULL DEFAULT NULL,
  `finish` VARCHAR(160) NULL DEFAULT NULL,
  `design_details` TEXT NULL,
  `size_info` VARCHAR(255) NULL DEFAULT NULL,
  `purchase_price` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `selling_price` DECIMAL(10,2) NOT NULL,
  `original_price` DECIMAL(10,2) NULL DEFAULT NULL,
  `discount_percent` DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  `stock_quantity` INT NOT NULL DEFAULT 0,
  `low_stock_threshold` INT NOT NULL DEFAULT 5,
  `is_new_arrival` TINYINT(1) NOT NULL DEFAULT 0,
  `is_best_seller` TINYINT(1) NOT NULL DEFAULT 0,
  `is_featured` TINYINT(1) NOT NULL DEFAULT 0,
  `is_trending` TINYINT(1) NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `is_deleted` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_products_code` (`product_code`),
  UNIQUE KEY `uq_products_slug` (`slug`),
  KEY `idx_products_category` (`category_id`),
  KEY `idx_products_flags` (`is_active`, `is_deleted`, `is_new_arrival`, `is_best_seller`, `is_featured`),
  KEY `idx_products_price` (`selling_price`),
  CONSTRAINT `fk_products_category` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 5. PRODUCT IMAGES
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS `product_images`;
CREATE TABLE `product_images` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `product_id` INT UNSIGNED NOT NULL,
  `image_url` VARCHAR(500) NOT NULL,
  `alt_text` VARCHAR(255) NULL DEFAULT NULL,
  `is_primary` TINYINT(1) NOT NULL DEFAULT 0,
  `sort_order` INT NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_product_images_product` (`product_id`),
  CONSTRAINT `fk_product_images_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 6. PRODUCT VARIANTS (e.g., Bangle sizes 2.2, 2.4, 2.6, 2.8)
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS `product_variants`;
CREATE TABLE `product_variants` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `product_id` INT UNSIGNED NOT NULL,
  `variant_type` VARCHAR(60) NOT NULL DEFAULT 'Size',
  `variant_value` VARCHAR(60) NOT NULL,
  `additional_price` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `stock_quantity` INT NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_product_variant` (`product_id`, `variant_type`, `variant_value`),
  CONSTRAINT `fk_product_variants_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 7. PRODUCT CODE SEQUENCES (Concurrency-safe, never reuses deleted codes)
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS `product_code_sequences`;
CREATE TABLE `product_code_sequences` (
  `category_id` INT UNSIGNED NOT NULL,
  `prefix` VARCHAR(10) NOT NULL,
  `last_number` INT UNSIGNED NOT NULL DEFAULT 100,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`category_id`),
  UNIQUE KEY `uq_seq_prefix` (`prefix`),
  CONSTRAINT `fk_seq_category` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 8. INVENTORY TRANSACTIONS
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS `inventory_transactions`;
CREATE TABLE `inventory_transactions` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `product_id` INT UNSIGNED NOT NULL,
  `variant_id` INT UNSIGNED NULL DEFAULT NULL,
  `change_type` ENUM('addition','reduction','order_deduction','order_restore','adjustment') NOT NULL,
  `quantity_change` INT NOT NULL,
  `previous_stock` INT NOT NULL,
  `new_stock` INT NOT NULL,
  `reference_type` VARCHAR(50) NULL DEFAULT NULL,
  `reference_id` INT UNSIGNED NULL DEFAULT NULL,
  `notes` VARCHAR(255) NULL DEFAULT NULL,
  `created_by_admin_id` INT UNSIGNED NULL DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_inv_product` (`product_id`),
  KEY `idx_inv_created_at` (`created_at`),
  CONSTRAINT `fk_inv_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_inv_variant` FOREIGN KEY (`variant_id`) REFERENCES `product_variants` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_inv_admin` FOREIGN KEY (`created_by_admin_id`) REFERENCES `admins` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 9. CARTS
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS `carts`;
CREATE TABLE `carts` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `customer_id` INT UNSIGNED NULL DEFAULT NULL,
  `session_token` VARCHAR(128) NULL DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_carts_customer` (`customer_id`),
  UNIQUE KEY `uq_carts_session` (`session_token`),
  CONSTRAINT `fk_carts_customer` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 10. CART ITEMS
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS `cart_items`;
CREATE TABLE `cart_items` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `cart_id` INT UNSIGNED NOT NULL,
  `product_id` INT UNSIGNED NOT NULL,
  `variant_id` INT UNSIGNED NULL DEFAULT NULL,
  `quantity` INT UNSIGNED NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_cart_items_cart` (`cart_id`),
  CONSTRAINT `fk_cart_items_cart` FOREIGN KEY (`cart_id`) REFERENCES `carts` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_cart_items_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_cart_items_variant` FOREIGN KEY (`variant_id`) REFERENCES `product_variants` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 11. WISHLISTS
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS `wishlists`;
CREATE TABLE `wishlists` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `customer_id` INT UNSIGNED NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_wishlists_customer` (`customer_id`),
  CONSTRAINT `fk_wishlists_customer` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 12. WISHLIST ITEMS
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS `wishlist_items`;
CREATE TABLE `wishlist_items` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `wishlist_id` INT UNSIGNED NOT NULL,
  `product_id` INT UNSIGNED NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_wishlist_product` (`wishlist_id`, `product_id`),
  CONSTRAINT `fk_wishlist_items_wishlist` FOREIGN KEY (`wishlist_id`) REFERENCES `wishlists` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_wishlist_items_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 13. ADDRESSES
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS `addresses`;
CREATE TABLE `addresses` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `customer_id` INT UNSIGNED NOT NULL,
  `label` VARCHAR(60) NOT NULL DEFAULT 'Home',
  `full_name` VARCHAR(150) NOT NULL,
  `mobile` VARCHAR(20) NOT NULL,
  `house_no` VARCHAR(120) NOT NULL,
  `street` VARCHAR(200) NOT NULL,
  `city` VARCHAR(120) NOT NULL,
  `district` VARCHAR(120) NOT NULL,
  `state` VARCHAR(120) NOT NULL,
  `pin_code` VARCHAR(10) NOT NULL,
  `is_default` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_addresses_customer` (`customer_id`),
  CONSTRAINT `fk_addresses_customer` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 14. ORDERS
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS `orders`;
CREATE TABLE `orders` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `order_number` VARCHAR(40) NOT NULL,
  `customer_id` INT UNSIGNED NULL DEFAULT NULL,
  `customer_name` VARCHAR(150) NOT NULL,
  `customer_email` VARCHAR(160) NOT NULL,
  `customer_mobile` VARCHAR(20) NOT NULL,
  `house_no` VARCHAR(120) NOT NULL,
  `street` VARCHAR(200) NOT NULL,
  `city` VARCHAR(120) NOT NULL,
  `district` VARCHAR(120) NOT NULL,
  `state` VARCHAR(120) NOT NULL,
  `pin_code` VARCHAR(10) NOT NULL,
  `subtotal` DECIMAL(10,2) NOT NULL,
  `discount_amount` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `coupon_code` VARCHAR(50) NULL DEFAULT NULL,
  `shipping_amount` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `total_amount` DECIMAL(10,2) NOT NULL,
  `payment_method` ENUM('WHATSAPP','COD','UPI_ONLINE') NOT NULL DEFAULT 'WHATSAPP',
  `payment_status` ENUM('Pending','Paid','Failed','Refunded') NOT NULL DEFAULT 'Pending',
  `order_status` ENUM('Pending','Confirmed','Processing','Packed','Shipped','Delivered','Cancelled','Returned') NOT NULL DEFAULT 'Pending',
  `tracking_number` VARCHAR(120) NULL DEFAULT NULL,
  `courier_name` VARCHAR(120) NULL DEFAULT NULL,
  `notes` TEXT NULL,
  `stock_deducted` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_orders_number` (`order_number`),
  KEY `idx_orders_customer` (`customer_id`),
  KEY `idx_orders_status` (`order_status`),
  KEY `idx_orders_created` (`created_at`),
  CONSTRAINT `fk_orders_customer` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 15. ORDER ITEMS
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS `order_items`;
CREATE TABLE `order_items` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `order_id` INT UNSIGNED NOT NULL,
  `product_id` INT UNSIGNED NULL DEFAULT NULL,
  `variant_id` INT UNSIGNED NULL DEFAULT NULL,
  `product_code` VARCHAR(32) NOT NULL,
  `product_name` VARCHAR(200) NOT NULL,
  `variant_label` VARCHAR(80) NULL DEFAULT NULL,
  `product_image` VARCHAR(500) NULL DEFAULT NULL,
  `unit_price` DECIMAL(10,2) NOT NULL,
  `purchase_price` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `quantity` INT UNSIGNED NOT NULL,
  `line_total` DECIMAL(10,2) NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_order_items_order` (`order_id`),
  KEY `idx_order_items_product` (`product_id`),
  CONSTRAINT `fk_order_items_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_order_items_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 16. PAYMENTS
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS `payments`;
CREATE TABLE `payments` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `order_id` INT UNSIGNED NOT NULL,
  `payment_method` ENUM('WHATSAPP','COD','UPI_ONLINE') NOT NULL,
  `transaction_id` VARCHAR(160) NULL DEFAULT NULL,
  `gateway_name` VARCHAR(80) NOT NULL DEFAULT 'MelliYal UPI Gateway',
  `amount` DECIMAL(10,2) NOT NULL,
  `currency` VARCHAR(10) NOT NULL DEFAULT 'INR',
  `status` ENUM('Pending','Success','Failed','Refunded') NOT NULL DEFAULT 'Pending',
  `gateway_response` TEXT NULL,
  `paid_at` DATETIME NULL DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_payments_order` (`order_id`),
  CONSTRAINT `fk_payments_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 17. COUPONS & OFFERS
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS `coupons`;
CREATE TABLE `coupons` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `code` VARCHAR(50) NOT NULL,
  `title` VARCHAR(150) NOT NULL,
  `description` VARCHAR(255) NULL DEFAULT NULL,
  `discount_type` ENUM('percentage','fixed') NOT NULL DEFAULT 'percentage',
  `discount_value` DECIMAL(10,2) NOT NULL,
  `min_purchase_amount` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `max_discount_amount` DECIMAL(10,2) NULL DEFAULT NULL,
  `usage_limit` INT NULL DEFAULT NULL,
  `used_count` INT NOT NULL DEFAULT 0,
  `starts_at` DATETIME NULL DEFAULT NULL,
  `expires_at` DATETIME NULL DEFAULT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_coupons_code` (`code`),
  KEY `idx_coupons_active` (`is_active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 18. COUPON USAGE
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS `coupon_usage`;
CREATE TABLE `coupon_usage` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `coupon_id` INT UNSIGNED NOT NULL,
  `order_id` INT UNSIGNED NOT NULL,
  `customer_id` INT UNSIGNED NULL DEFAULT NULL,
  `discount_applied` DECIMAL(10,2) NOT NULL,
  `used_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_cu_coupon` (`coupon_id`),
  KEY `idx_cu_order` (`order_id`),
  CONSTRAINT `fk_cu_coupon` FOREIGN KEY (`coupon_id`) REFERENCES `coupons` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_cu_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 19. BANNERS
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS `banners`;
CREATE TABLE `banners` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `title` VARCHAR(200) NOT NULL,
  `subtitle` VARCHAR(300) NULL DEFAULT NULL,
  `badge_text` VARCHAR(80) NULL DEFAULT NULL,
  `cta_text` VARCHAR(60) NULL DEFAULT 'Shop Now',
  `cta_link` VARCHAR(255) NULL DEFAULT '/shop',
  `image_url` VARCHAR(500) NOT NULL,
  `placement` ENUM('hero','promo','collection') NOT NULL DEFAULT 'hero',
  `sort_order` INT NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_banners_placement` (`placement`, `is_active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 20. CUSTOMER REVIEWS & TESTIMONIALS
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS `customer_reviews`;
CREATE TABLE `customer_reviews` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `product_id` INT UNSIGNED NULL DEFAULT NULL,
  `customer_id` INT UNSIGNED NULL DEFAULT NULL,
  `customer_name` VARCHAR(120) NOT NULL,
  `location` VARCHAR(120) NULL DEFAULT 'Chennai, Tamil Nadu',
  `rating` TINYINT UNSIGNED NOT NULL DEFAULT 5,
  `comment` TEXT NOT NULL,
  `is_featured_testimonial` TINYINT(1) NOT NULL DEFAULT 0,
  `is_approved` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_reviews_product` (`product_id`),
  KEY `idx_reviews_featured` (`is_featured_testimonial`, `is_approved`),
  CONSTRAINT `fk_reviews_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_reviews_customer` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 21. NEWSLETTER SUBSCRIBERS
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS `newsletter_subscribers`;
CREATE TABLE `newsletter_subscribers` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `email` VARCHAR(160) NOT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `subscribed_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_newsletter_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 22. SITE SETTINGS
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS `site_settings`;
CREATE TABLE `site_settings` (
  `setting_key` VARCHAR(100) NOT NULL,
  `setting_value` TEXT NULL,
  `setting_group` VARCHAR(60) NOT NULL DEFAULT 'general',
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`setting_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- SECURITY & SUPPORT TABLES (Rate Limiting & Contact Inquiries)
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS `login_attempts`;
CREATE TABLE `login_attempts` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `identifier` VARCHAR(180) NOT NULL,
  `ip_address` VARCHAR(64) NOT NULL,
  `scope` ENUM('admin','customer') NOT NULL,
  `attempted_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_attempts_lookup` (`identifier`, `ip_address`, `scope`, `attempted_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `contact_messages`;
CREATE TABLE `contact_messages` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(120) NOT NULL,
  `email` VARCHAR(160) NOT NULL,
  `mobile` VARCHAR(20) NULL DEFAULT NULL,
  `subject` VARCHAR(200) NOT NULL,
  `message` TEXT NOT NULL,
  `status` ENUM('New','Read','Replied') NOT NULL DEFAULT 'New',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;

-- ============================================================================
-- SEED DATA
-- ============================================================================

-- Default Admin Account:
-- Email: admin@melliyalboutique.in
-- Password: ChangeMe@2026! (Hashed with PHP PASSWORD_BCRYPT)
-- IMPORTANT: Change this password immediately after first login!
INSERT INTO `admins` (`id`, `name`, `email`, `password_hash`, `role`, `is_active`) VALUES
(1, 'MelliYal Owner', 'admin@melliyalboutique.in', '$2y$12$7HlhWsSad4Bbm2OYgLZmoub8.MCArm4dJ.Sbr3UPhXnpxnSOWpLGy', 'owner', 1);

-- Sample Customer Account:
-- Email: priya.customer@example.com | Password: Password@123
INSERT INTO `customers` (`id`, `full_name`, `email`, `mobile`, `password_hash`, `is_active`) VALUES
(1, 'Priya Darshini', 'priya.customer@example.com', '9876543210', '$2y$12$QDdkfbGDZbMmCmyOHNThGO2/06Mm0LxrArw5DqaaDz6CWgjwst4Ne', 1),
(2, 'Ananya Sundar', 'ananya.sundar@example.com', '9840123456', '$2y$12$QDdkfbGDZbMmCmyOHNThGO2/06Mm0LxrArw5DqaaDz6CWgjwst4Ne', 1);

INSERT INTO `addresses` (`customer_id`, `label`, `full_name`, `mobile`, `house_no`, `street`, `city`, `district`, `state`, `pin_code`, `is_default`) VALUES
(1, 'Home', 'Priya Darshini', '9876543210', 'No. 14, Lotus Residency', 'Anna Nagar 2nd Avenue', 'Chennai', 'Chennai', 'Tamil Nadu', '600040', 1),
(2, 'Home', 'Ananya Sundar', '9840123456', '27B, Temple View', 'West Masi Street', 'Madurai', 'Madurai', 'Tamil Nadu', '625001', 1);

-- Categories (with prefixes BA, ST, CH, HC)
INSERT INTO `categories` (`id`, `name`, `slug`, `code_prefix`, `description`, `image_url`, `sort_order`, `is_active`) VALUES
(1, 'Bangles', 'bangles', 'BA', 'Handcrafted matte gold, Kemp, AD stone, and temple-inspired bangles in sizes 2.2 to 2.8.', '/uploads/categories/bangles.png', 1, 1),
(2, 'Stud Earrings', 'stud-earrings', 'ST', 'Graceful everyday and bridal imitation studs, pearl drops, and antique temple ear studs.', '/uploads/categories/stud-earrings.png', 2, 1),
(3, 'Chains', 'chains', 'CH', 'Micro-plated gold finish daily wear chains, mugappu chains, and delicate layered necklaces.', '/uploads/categories/chains.png', 3, 1),
(4, 'Hair Clips', 'hair-clips', 'HC', 'Artisanal bridal hair pins, pearl barrettes, kundan clips, and South Indian hair adornments.', '/uploads/categories/hair-clips.png', 4, 1);

-- Product Code Sequences (Last number generated per category; next will be 104, 104, 104, 104)
INSERT INTO `product_code_sequences` (`category_id`, `prefix`, `last_number`) VALUES
(1, 'BA', 103),
(2, 'ST', 103),
(3, 'CH', 103),
(4, 'HC', 103);

-- Realistic Sample Jewellery Products
INSERT INTO `products`
(`id`, `category_id`, `product_code`, `name`, `slug`, `description`, `material`, `finish`, `design_details`, `size_info`, `purchase_price`, `selling_price`, `original_price`, `discount_percent`, `stock_quantity`, `low_stock_threshold`, `is_new_arrival`, `is_best_seller`, `is_featured`, `is_trending`, `is_active`)
VALUES
-- Bangles (BA101 - BA103)
(1, 1, 'BA101', 'Kemp Lakshmi Temple Bangles (Set of 2)', 'kemp-lakshmi-temple-bangles-ba101', 'Heirloom-inspired South Indian temple bangles studded with authentic ruby Kemp stones and subtle antique carvings for festive and bridal elegance.', 'Copper Alloy & Kemp Stones', 'Antique Matte Gold Polish', 'Intricate floral and Goddess Lakshmi motifs with screwless comfort fit inner edge.', '2.2, 2.4, 2.6, 2.8', 420.00, 899.00, 1199.00, 25.00, 24, 5, 1, 1, 1, 1, 1),
(2, 1, 'BA102', 'Champagne AD Stone Everyday Kada', 'champagne-ad-stone-kada-ba102', 'Minimalist single-line American Diamond studded slim kada crafted for effortless office-to-evening versatility.', 'Brass Base with AAA Cubic Zirconia', '22K Champagne Gold Micro-Plating', 'Single-row flush channel setting with secure push-clasp lock.', '2.4, 2.6, 2.8', 310.00, 649.00, 799.00, 18.77, 18, 5, 0, 1, 1, 0, 1),
(3, 1, 'BA103', 'Guttapusalu Pearl Bridal Bangle Pair', 'guttapusalu-pearl-bridal-bangle-ba103', 'Delicate clusters of freshwater-look ivory pearls woven along an antique gold filigree bangle frame.', 'Brass & Faux Pearls', 'Rich Temple Gold Finish', 'Hand-strung pearl clusters with protective tarnish-resistant lacquer.', '2.2, 2.4, 2.6', 540.00, 1149.00, 1450.00, 20.76, 4, 5, 1, 0, 1, 1, 1),

-- Stud Earrings (ST101 - ST103)
(4, 2, 'ST101', 'Mayura Antique Gold Pearl Studs', 'mayura-antique-gold-pearl-studs-st101', 'Graceful peacock-inspired ear studs accented with ruby cabochons and luminous pearl drops.', 'Copper Alloy & Synthetic Pearls', 'Antique Matte Gold', 'Lightweight push-back closure suitable for all-day festive wear.', 'Diameter: 2.2 cm', 180.00, 449.00, 599.00, 25.04, 32, 6, 1, 1, 1, 1, 1),
(5, 2, 'ST102', 'Solitaire Champagne Halo Stud Earrings', 'solitaire-champagne-halo-studs-st102', 'Classic round-cut cubic zirconia solitaire encircled by a micro-pave halo for timeless everyday sparkle.', 'Skin-Friendly Brass & AAA AD Stones', 'High-Lustre Champagne Gold Plating', 'Hypoallergenic stainless steel post with cushioned butterfly lock.', 'Diameter: 1.1 cm', 140.00, 349.00, 449.00, 22.27, 40, 8, 0, 1, 0, 1, 1),
(6, 2, 'ST103', 'Emerald Kundan Lotus Studs', 'emerald-kundan-lotus-studs-st103', 'Hand-painted meenakari back and shimmering uncut kundan petals surrounding a deep emerald centerpiece.', 'Alloy & Uncut Kundan Glass', 'Victorian Gold Matte', 'Feather-light construction with secure stem and screw-back option.', 'Diameter: 2.5 cm', 220.00, 529.00, 699.00, 24.32, 15, 5, 1, 0, 1, 0, 1),

-- Chains (CH101 - CH103)
(7, 3, 'CH101', 'Madhuri Traditional Mugappu Chain', 'madhuri-traditional-mugappu-chain-ch101', 'Authentic Tamil-heritage side-pendant mugappu chain featuring delicate gold-beaded links and ruby-emerald floral clasp.', 'Pure Copper Base with 1g Gold Forming', '22K Real-Look Gold Micro-Plating', '24-inch classic length with side mugappu ornament and smooth S-hook.', 'Length: 24 Inches', 480.00, 999.00, 1299.00, 23.10, 20, 5, 1, 1, 1, 1, 1),
(8, 3, 'CH102', 'Delicate Layered Pearl & Coin Chain', 'delicate-layered-pearl-coin-chain-ch102', 'Two-tier minimal boutique chain pairing lustrous rice pearls with dainty Lakshmi coin charms.', 'Brass & Glass Pearls', 'Champagne Gold Polish', 'Adjustable 18 to 20 inch extender chain with lobster clasp.', 'Length: 18-20 Inches', 290.00, 699.00, 899.00, 22.25, 22, 5, 1, 0, 1, 1, 1),
(9, 3, 'CH103', 'Sleek Box-Link Daily Wear Chain', 'sleek-box-link-daily-wear-chain-ch103', 'Sweat-resistant everyday gold-toned box chain designed for effortless solo wear or pairing with small pendants.', 'High-Grade Brass Alloy', 'Anti-Tarnish Micro Gold', 'Smooth snag-free links suitable for sarees and kurtas alike.', 'Length: 20 Inches', 190.00, 429.00, 549.00, 21.86, 35, 6, 0, 1, 0, 0, 1),

-- Hair Clips (HC101 - HC103)
(10, 4, 'HC101', 'Nila Pearl & Gold Floral Hair Clip', 'nila-pearl-gold-floral-hair-clip-hc101', 'Artisanal alligator hair barrette adorned with hand-wired ivory pearls and champagne gold leaf filigree.', 'Brass Wire & Faux Pearls', 'Soft Brushed Champagne Gold', 'Strong non-slip alligator grip gentle on thick and fine hair.', 'Length: 7.5 cm', 120.00, 299.00, 399.00, 25.06, 28, 5, 1, 1, 1, 1, 1),
(11, 4, 'HC102', 'Kundan Jada Bridal Hair Pin Set (3 Pcs)', 'kundan-jada-bridal-hair-pin-hc102', 'Set of 3 traditional round kundan and pearl hair pins crafted to elevate half-updos and South Indian bridal braids.', 'Copper Alloy & Kundan Stones', 'Antique Gold Polish', 'U-shaped sturdy salon hairpins with smooth rounded tips.', 'Set of 3 Pins (2.5 cm each)', 170.00, 449.00, 599.00, 25.04, 16, 4, 1, 0, 1, 0, 1),
(12, 4, 'HC103', 'Minimalist Champagne Bow Barrette', 'minimalist-champagne-bow-barrette-hc103', 'Refined sculpted metallic bow hair clip offering effortless boutique polish for everyday styling.', 'Zinc Alloy', 'Satin Champagne Gold', 'French spring clasp mechanism for secure half-tie hold.', 'Length: 8 cm', 110.00, 279.00, 349.00, 20.06, 0, 5, 0, 0, 0, 1, 1);

-- Product Images
INSERT INTO `product_images` (`product_id`, `image_url`, `alt_text`, `is_primary`, `sort_order`) VALUES
(1, '/uploads/products/ba101-1.png', 'Kemp Lakshmi Temple Bangles front view', 1, 1),
(1, '/uploads/products/ba101-2.png', 'Kemp Lakshmi Temple Bangles side detail', 0, 2),
(2, '/uploads/products/ba102-1.png', 'Champagne AD Stone Everyday Kada', 1, 1),
(3, '/uploads/products/ba103-1.png', 'Guttapusalu Pearl Bridal Bangle Pair', 1, 1),
(4, '/uploads/products/st101-1.png', 'Mayura Antique Gold Pearl Studs', 1, 1),
(5, '/uploads/products/st102-1.png', 'Solitaire Champagne Halo Stud Earrings', 1, 1),
(6, '/uploads/products/st103-1.png', 'Emerald Kundan Lotus Studs', 1, 1),
(7, '/uploads/products/ch101-1.png', 'Madhuri Traditional Mugappu Chain', 1, 1),
(8, '/uploads/products/ch102-1.png', 'Delicate Layered Pearl & Coin Chain', 1, 1),
(9, '/uploads/products/ch103-1.png', 'Sleek Box-Link Daily Wear Chain', 1, 1),
(10, '/uploads/products/hc101-1.png', 'Nila Pearl & Gold Floral Hair Clip', 1, 1),
(11, '/uploads/products/hc102-1.png', 'Kundan Jada Bridal Hair Pin Set', 1, 1),
(12, '/uploads/products/hc103-1.png', 'Minimalist Champagne Bow Barrette', 1, 1);

-- Bangle Size Variants (2.2, 2.4, 2.6, 2.8)
INSERT INTO `product_variants` (`product_id`, `variant_type`, `variant_value`, `additional_price`, `stock_quantity`, `is_active`) VALUES
(1, 'Size', '2.2', 0.00, 5, 1),
(1, 'Size', '2.4', 0.00, 8, 1),
(1, 'Size', '2.6', 0.00, 7, 1),
(1, 'Size', '2.8', 0.00, 4, 1),
(2, 'Size', '2.4', 0.00, 6, 1),
(2, 'Size', '2.6', 0.00, 8, 1),
(2, 'Size', '2.8', 0.00, 4, 1),
(3, 'Size', '2.2', 0.00, 1, 1),
(3, 'Size', '2.4', 0.00, 2, 1),
(3, 'Size', '2.6', 0.00, 1, 1);

-- Coupons & Special Offers
INSERT INTO `coupons` (`code`, `title`, `description`, `discount_type`, `discount_value`, `min_purchase_amount`, `max_discount_amount`, `usage_limit`, `used_count`, `starts_at`, `expires_at`, `is_active`) VALUES
('MELLIYAL10', 'Welcome Boutique Offer', 'Flat 10% OFF on orders above ₹799', 'percentage', 10.00, 799.00, 300.00, 500, 2, '2026-01-01 00:00:00', '2027-12-31 23:59:59', 1),
('FESTIVE150', 'Festive Gold Savings', 'Flat ₹150 OFF on orders above ₹1,499', 'fixed', 150.00, 1499.00, 150.00, 300, 1, '2026-01-01 00:00:00', '2027-12-31 23:59:59', 1);

-- Homepage Banners
INSERT INTO `banners` (`title`, `subtitle`, `badge_text`, `cta_text`, `cta_link`, `image_url`, `placement`, `sort_order`, `is_active`) VALUES
('Timeless Grace in Every Detail', 'Discover curated South Indian imitation bangles, temple studs, heirloom chains, and handcrafted hair adornments.', 'NEW FESTIVE EDIT 2026', 'Explore Collection', '/shop', '/uploads/banners/hero-main.png', 'hero', 1, 1),
('Bridal Kemp & Pearl Bangles', 'Hand-finished sizes 2.2 to 2.8 crafted for weddings, pujas, and cherished celebrations.', 'SIGNATURE BANGLES', 'Shop Bangles', '/shop?category=bangles', '/uploads/banners/promo-bangles.png', 'promo', 2, 1),
('Everyday Champagne Elegance', 'Lightweight anti-tarnish chains and solitaire studs designed to shine from dawn to dusk.', 'FEATURED COLLECTION', 'View Chains & Studs', '/shop?category=chains', '/uploads/banners/collection-chains.png', 'collection', 3, 1);

-- Customer Testimonials
INSERT INTO `customer_reviews` (`product_id`, `customer_id`, `customer_name`, `location`, `rating`, `comment`, `is_featured_testimonial`, `is_approved`) VALUES
(1, 1, 'Priya Darshini', 'Chennai, Tamil Nadu', 5, 'The Kemp Lakshmi bangles look identical to real antique gold! Packaging was so thoughtful and delivery to Chennai took just two days.', 1, 1),
(7, 2, 'Ananya Sundar', 'Madurai, Tamil Nadu', 5, 'Ordered the Madhuri Mugappu Chain for my sister’s engagement. The finish is rich matte gold without looking overly flashy. Truly boutique quality.', 1, 1),
(4, NULL, 'Kavya Krishnan', 'Coimbatore, Tamil Nadu', 5, 'Mayura Pearl Studs are feather-light and did not irritate my ears at all. My new go-to Indian imitation jewellery store!', 1, 1),
(10, NULL, 'Meenakshi Iyer', 'Bengaluru, Karnataka', 5, 'Loved the Nila Pearl Hair Clip and quick WhatsApp support for sizing help. Everything arrived safely in velvet pouches.', 1, 1);

-- Sample Orders (for immediate Admin Dashboard analytics & testing)
INSERT INTO `orders`
(`id`, `order_number`, `customer_id`, `customer_name`, `customer_email`, `customer_mobile`, `house_no`, `street`, `city`, `district`, `state`, `pin_code`, `subtotal`, `discount_amount`, `coupon_code`, `shipping_amount`, `total_amount`, `payment_method`, `payment_status`, `order_status`, `tracking_number`, `courier_name`, `stock_deducted`, `created_at`)
VALUES
(1, 'MYB-2026-1001', 1, 'Priya Darshini', 'priya.customer@example.com', '9876543210', 'No. 14, Lotus Residency', 'Anna Nagar 2nd Avenue', 'Chennai', 'Chennai', 'Tamil Nadu', '600040', 1348.00, 134.80, 'MELLIYAL10', 0.00, 1213.20, 'UPI_ONLINE', 'Paid', 'Delivered', 'STDC4482910IN', 'ST Courier', 1, DATE_SUB(NOW(), INTERVAL 18 DAY)),
(2, 'MYB-2026-1002', 2, 'Ananya Sundar', 'ananya.sundar@example.com', '9840123456', '27B, Temple View', 'West Masi Street', 'Madurai', 'Madurai', 'Tamil Nadu', '625001', 999.00, 0.00, NULL, 60.00, 1059.00, 'COD', 'Pending', 'Shipped', 'DTDC9928172IN', 'DTDC Express', 1, DATE_SUB(NOW(), INTERVAL 5 DAY)),
(3, 'MYB-2026-1003', 1, 'Priya Darshini', 'priya.customer@example.com', '9876543210', 'No. 14, Lotus Residency', 'Anna Nagar 2nd Avenue', 'Chennai', 'Chennai', 'Tamil Nadu', '600040', 1149.00, 0.00, NULL, 0.00, 1149.00, 'UPI_ONLINE', 'Paid', 'Pending', NULL, NULL, 1, DATE_SUB(NOW(), INTERVAL 1 DAY));

INSERT INTO `order_items`
(`order_id`, `product_id`, `variant_id`, `product_code`, `product_name`, `variant_label`, `product_image`, `unit_price`, `purchase_price`, `quantity`, `line_total`)
VALUES
(1, 1, 2, 'BA101', 'Kemp Lakshmi Temple Bangles (Set of 2)', 'Size 2.4', '/uploads/products/ba101-1.png', 899.00, 420.00, 1, 899.00),
(1, 4, NULL, 'ST101', 'Mayura Antique Gold Pearl Studs', NULL, '/uploads/products/st101-1.png', 449.00, 180.00, 1, 449.00),
(2, 7, NULL, 'CH101', 'Madhuri Traditional Mugappu Chain', NULL, '/uploads/products/ch101-1.png', 999.00, 480.00, 1, 999.00),
(3, 3, 9, 'BA103', 'Guttapusalu Pearl Bridal Bangle Pair', 'Size 2.4', '/uploads/products/ba103-1.png', 1149.00, 540.00, 1, 1149.00);

INSERT INTO `payments` (`order_id`, `payment_method`, `transaction_id`, `gateway_name`, `amount`, `currency`, `status`, `paid_at`) VALUES
(1, 'UPI_ONLINE', 'UPI2026111499812', 'MelliYal UPI Gateway', 1213.20, 'INR', 'Success', DATE_SUB(NOW(), INTERVAL 18 DAY)),
(2, 'COD', NULL, 'Cash On Delivery', 1059.00, 'INR', 'Pending', NULL),
(3, 'UPI_ONLINE', 'UPI2026120177451', 'MelliYal UPI Gateway', 1149.00, 'INR', 'Success', DATE_SUB(NOW(), INTERVAL 1 DAY));

-- Site Settings (Admin-editable business, promotional, shipping & gateway configuration)
INSERT INTO `site_settings` (`setting_key`, `setting_value`, `setting_group`) VALUES
('business_name', 'MelliYal Boutique', 'brand'),
('business_name_tamil', 'மெல்லியல் Boutique', 'brand'),
('tagline', 'ALL JEWELS. ONE PLACE. YOU.', 'brand'),
('announcement_text', 'Festive Elegance: Free Pan-India Shipping above ₹999 • Use code MELLIYAL10 for 10% OFF!', 'promo'),
('announcement_active', '1', 'promo'),
('contact_phone', '+91 98400 77889', 'contact'),
('whatsapp_number', '919840077889', 'contact'),
('contact_email', 'care@melliyalboutique.in', 'contact'),
('business_address', 'No. 42, Mylapore Tank Road, Near Kapaleeshwarar Temple, Chennai, Tamil Nadu - 600004', 'contact'),
('instagram_url', 'https://instagram.com/melliyalboutique', 'social'),
('instagram_handle', '@melliyalboutique', 'social'),
('facebook_url', 'https://facebook.com/melliyalboutique', 'social'),
('youtube_url', 'https://youtube.com/@melliyalboutique', 'social'),
('about_title', 'Crafted for the Grace Within You', 'about'),
('about_content', 'Born in the cultural heart of Tamil Nadu, MelliYal Boutique (மெல்லியல் Boutique) celebrates timeless South Indian artistry through handpicked imitation jewellery. Every bangle, stud earring, chain, and hair adornment is curated with skin-friendly alloys, rich 22K-inspired micro-plating, and heirloom craftsmanship — making luxury accessible for every woman, every day.', 'about'),
('footer_note', 'Curated Indian imitation jewellery crafted with love, elegance, and heritage.', 'footer'),
('shipping_fee', '60', 'shipping'),
('free_shipping_threshold', '999', 'shipping'),
('upi_id', 'melliyalboutique@okaxis', 'payment'),
('payment_gateway_mode', 'upi_intent_demo', 'payment'),
('payment_gateway_key', '', 'payment'),
('cod_enabled', '1', 'payment'),
('upi_enabled', '0', 'payment');
