<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../utils/Response.php';
require_once __DIR__ . '/../utils/Validator.php';
require_once __DIR__ . '/../utils/Security.php';
require_once __DIR__ . '/../middleware/AuthMiddleware.php';

final class WishlistController
{
    public static function list(): void
    {
        $customer = AuthMiddleware::requireCustomer();
        $pdo      = Database::getConnection();

        $pdo->prepare('INSERT IGNORE INTO wishlists (customer_id) VALUES (?)')->execute([(int)$customer['id']]);
        $wStmt = $pdo->prepare('SELECT id FROM wishlists WHERE customer_id = ? LIMIT 1');
        $wStmt->execute([(int)$customer['id']]);
        $wishlistId = (int)$wStmt->fetchColumn();

        $sql = "SELECT wi.id AS wishlist_item_id, p.id, p.product_code, p.name, p.slug,
                       p.selling_price, p.original_price, p.discount_percent, p.stock_quantity,
                       c.name AS category_name,
                       (SELECT image_url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.is_primary DESC, pi.sort_order ASC LIMIT 1) AS primary_image
                FROM wishlist_items wi
                INNER JOIN products p ON p.id = wi.product_id
                INNER JOIN categories c ON c.id = p.category_id
                WHERE wi.wishlist_id = ? AND p.is_deleted = 0 AND p.is_active = 1
                ORDER BY wi.created_at DESC";
        $stmt = $pdo->prepare($sql);
        $stmt->execute([$wishlistId]);
        $items = $stmt->fetchAll();

        foreach ($items as &$item) {
            $item['id']             = (int)$item['id'];
            $item['selling_price']  = (float)$item['selling_price'];
            $item['original_price'] = $item['original_price'] !== null ? (float)$item['original_price'] : null;
            $item['stock_quantity'] = (int)$item['stock_quantity'];
        }

        Response::success($items);
    }

    public static function toggle(): void
    {
        Security::verifyCsrf();
        $customer  = AuthMiddleware::requireCustomer();
        $data      = Validator::getJsonBody();
        $productId = (int)($data['product_id'] ?? 0);

        if ($productId <= 0) {
            Response::error('Valid product_id is required.', 422);
        }

        $pdo = Database::getConnection();
        $pdo->prepare('INSERT IGNORE INTO wishlists (customer_id) VALUES (?)')->execute([(int)$customer['id']]);
        $wStmt = $pdo->prepare('SELECT id FROM wishlists WHERE customer_id = ? LIMIT 1');
        $wStmt->execute([(int)$customer['id']]);
        $wishlistId = (int)$wStmt->fetchColumn();

        $chk = $pdo->prepare('SELECT id FROM wishlist_items WHERE wishlist_id = ? AND product_id = ? LIMIT 1');
        $chk->execute([$wishlistId, $productId]);
        $existing = $chk->fetch();

        if ($existing) {
            $pdo->prepare('DELETE FROM wishlist_items WHERE id = ?')->execute([(int)$existing['id']]);
            Response::success(['wishlisted' => false], 'Removed from wishlist.');
        } else {
            $pdo->prepare('INSERT INTO wishlist_items (wishlist_id, product_id) VALUES (?, ?)')->execute([$wishlistId, $productId]);
            Response::success(['wishlisted' => true], 'Saved to wishlist.');
        }
    }
}
