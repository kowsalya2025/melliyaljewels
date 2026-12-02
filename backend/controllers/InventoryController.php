<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../utils/Response.php';
require_once __DIR__ . '/../utils/Validator.php';
require_once __DIR__ . '/../utils/Security.php';
require_once __DIR__ . '/../middleware/AuthMiddleware.php';
require_once __DIR__ . '/../services/InventoryService.php';

final class InventoryController
{
    public static function overview(): void
    {
        AuthMiddleware::requireAdmin();
        $pdo = Database::getConnection();

        $filter = $_GET['filter'] ?? 'all';
        $where  = ['p.is_deleted = 0'];
        if ($filter === 'low_stock') {
            $where[] = 'p.stock_quantity > 0 AND p.stock_quantity <= p.low_stock_threshold';
        } elseif ($filter === 'out_of_stock') {
            $where[] = 'p.stock_quantity = 0';
        }

        $whereSql = implode(' AND ', $where);
        $sql = "SELECT p.id, p.product_code, p.name, p.stock_quantity, p.low_stock_threshold, p.selling_price, p.is_active,
                       c.name AS category_name,
                       (SELECT image_url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.is_primary DESC, pi.sort_order ASC LIMIT 1) AS primary_image
                FROM products p
                INNER JOIN categories c ON c.id = p.category_id
                WHERE {$whereSql}
                ORDER BY p.stock_quantity ASC, p.id DESC";
        $products = $pdo->query($sql)->fetchAll();

        $summary = $pdo->query(
            "SELECT
                COUNT(*) AS total_skus,
                COALESCE(SUM(stock_quantity), 0) AS total_units,
                SUM(CASE WHEN stock_quantity > 0 AND stock_quantity <= low_stock_threshold THEN 1 ELSE 0 END) AS low_stock_count,
                SUM(CASE WHEN stock_quantity = 0 THEN 1 ELSE 0 END) AS out_of_stock_count
             FROM products WHERE is_deleted = 0"
        )->fetch();

        Response::success([
            'summary'  => $summary,
            'products' => $products,
        ]);
    }

    public static function history(): void
    {
        AuthMiddleware::requireAdmin();
        $pdo = Database::getConnection();

        $productId = !empty($_GET['product_id']) ? (int)$_GET['product_id'] : null;
        $where     = $productId ? 'WHERE it.product_id = ?' : '';
        $params    = $productId ? [$productId] : [];

        $stmt = $pdo->prepare(
            "SELECT it.*, p.product_code, p.name AS product_name, a.name AS admin_name
             FROM inventory_transactions it
             INNER JOIN products p ON p.id = it.product_id
             LEFT JOIN admins a ON a.id = it.created_by_admin_id
             {$where}
             ORDER BY it.created_at DESC, it.id DESC
             LIMIT 150"
        );
        $stmt->execute($params);
        Response::success($stmt->fetchAll());
    }

    public static function adjust(): void
    {
        Security::verifyCsrf();
        $admin = AuthMiddleware::requireAdmin();
        $data  = Validator::getJsonBody();

        $productId = (int)($data['product_id'] ?? 0);
        $variantId = !empty($data['variant_id']) ? (int)$data['variant_id'] : null;
        $action    = (string)($data['action'] ?? 'addition');
        $quantity  = (int)($data['quantity'] ?? 0);
        $notes     = Validator::cleanString($data['notes'] ?? '', 255);

        if ($productId <= 0) {
            Response::error('Valid product_id is required.', 422);
        }

        $pdo = Database::getConnection();
        $pdo->beginTransaction();
        try {
            $result = InventoryService::adjustStock($pdo, $productId, $variantId, $action, $quantity, $notes, (int)$admin['id']);
            $pdo->commit();
            Response::success($result, 'Inventory updated successfully.');
        } catch (Throwable $e) {
            $pdo->rollBack();
            Response::error($e->getMessage(), 400);
        }
    }
}
