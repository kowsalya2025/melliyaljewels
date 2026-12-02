<?php
declare(strict_types=1);

require_once __DIR__ . '/../utils/Security.php';
require_once __DIR__ . '/../utils/Response.php';
require_once __DIR__ . '/../config/database.php';

/**
 * Backend authorization middleware for Admin and Customer routes.
 */
final class AuthMiddleware
{
    public static function requireAdmin(): array
    {
        Security::startSession();
        $adminId = $_SESSION['admin_id'] ?? null;
        if (!$adminId) {
            Response::error('Admin authentication required.', 401);
        }

        $pdo = Database::getConnection();
        $stmt = $pdo->prepare('SELECT id, name, email, role, is_active FROM admins WHERE id = ? LIMIT 1');
        $stmt->execute([(int)$adminId]);
        $admin = $stmt->fetch();

        if (!$admin || (int)$admin['is_active'] !== 1) {
            unset($_SESSION['admin_id']);
            Response::error('Admin account is inactive or unauthorized.', 403);
        }

        return $admin;
    }

    public static function requireCustomer(): array
    {
        Security::startSession();
        $customerId = $_SESSION['customer_id'] ?? null;
        if (!$customerId) {
            Response::error('Please login to continue.', 401);
        }

        $pdo = Database::getConnection();
        $stmt = $pdo->prepare('SELECT id, full_name, email, mobile, is_active FROM customers WHERE id = ? LIMIT 1');
        $stmt->execute([(int)$customerId]);
        $customer = $stmt->fetch();

        if (!$customer || (int)$customer['is_active'] !== 1) {
            unset($_SESSION['customer_id']);
            Response::error('Customer account is inactive or unauthorized.', 403);
        }

        return $customer;
    }

    public static function optionalCustomer(): ?array
    {
        Security::startSession();
        $customerId = $_SESSION['customer_id'] ?? null;
        if (!$customerId) {
            return null;
        }

        $pdo = Database::getConnection();
        $stmt = $pdo->prepare('SELECT id, full_name, email, mobile, is_active FROM customers WHERE id = ? AND is_active = 1 LIMIT 1');
        $stmt->execute([(int)$customerId]);
        $customer = $stmt->fetch();
        return $customer ?: null;
    }
}
