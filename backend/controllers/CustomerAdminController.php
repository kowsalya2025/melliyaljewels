<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../utils/Response.php';
require_once __DIR__ . '/../utils/Security.php';
require_once __DIR__ . '/../middleware/AuthMiddleware.php';

final class CustomerAdminController
{
    public static function list(): void
    {
        AuthMiddleware::requireAdmin();
        $pdo = Database::getConnection();

        $where  = ['1=1'];
        $params = [];

        if (!empty($_GET['search'])) {
            $q        = '%' . trim((string)$_GET['search']) . '%';
            $where[]  = '(c.full_name LIKE ? OR c.email LIKE ? OR c.mobile LIKE ?)';
            $params[] = $q;
            $params[] = $q;
            $params[] = $q;
        }

        $whereSql = implode(' AND ', $where);
        // Never select password_hash or reset_token_hash
        $sql = "SELECT c.id, c.full_name, c.email, c.mobile, c.is_active, c.created_at,
                       COUNT(o.id) AS order_count,
                       COALESCE(SUM(CASE WHEN o.order_status NOT IN ('Cancelled','Returned') THEN o.total_amount ELSE 0 END), 0) AS total_spent
                FROM customers c
                LEFT JOIN orders o ON o.customer_id = c.id
                WHERE {$whereSql}
                GROUP BY c.id
                ORDER BY c.created_at DESC";
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);

        Response::success($stmt->fetchAll());
    }

    public static function detail(int $id): void
    {
        AuthMiddleware::requireAdmin();
        $pdo = Database::getConnection();

        $stmt = $pdo->prepare('SELECT id, full_name, email, mobile, is_active, created_at FROM customers WHERE id = ? LIMIT 1');
        $stmt->execute([$id]);
        $customer = $stmt->fetch();
        if (!$customer) {
            Response::error('Customer not found.', 404);
        }

        $addrStmt = $pdo->prepare('SELECT * FROM addresses WHERE customer_id = ? ORDER BY is_default DESC');
        $addrStmt->execute([$id]);

        $ordStmt = $pdo->prepare('SELECT id, order_number, total_amount, payment_method, payment_status, order_status, created_at FROM orders WHERE customer_id = ? ORDER BY created_at DESC');
        $ordStmt->execute([$id]);

        $customer['addresses'] = $addrStmt->fetchAll();
        $customer['orders']    = $ordStmt->fetchAll();

        Response::success($customer);
    }

    public static function toggleStatus(int $id): void
    {
        Security::verifyCsrf();
        AuthMiddleware::requireAdmin();

        $pdo  = Database::getConnection();
        $stmt = $pdo->prepare('SELECT is_active FROM customers WHERE id = ? LIMIT 1');
        $stmt->execute([$id]);
        $row = $stmt->fetch();
        if (!$row) {
            Response::error('Customer not found.', 404);
        }

        $next = ((int)$row['is_active'] === 1) ? 0 : 1;
        $pdo->prepare('UPDATE customers SET is_active = ? WHERE id = ?')->execute([$next, $id]);

        Response::success(['is_active' => $next], $next ? 'Customer account activated.' : 'Customer account deactivated.');
    }
}
