<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../utils/Response.php';
require_once __DIR__ . '/../utils/Validator.php';
require_once __DIR__ . '/../utils/Security.php';
require_once __DIR__ . '/../middleware/AuthMiddleware.php';

final class CartController
{
    private static function getOrCreateCart(PDO $pdo, bool $create = true): ?array
    {
        $customer = AuthMiddleware::optionalCustomer();
        if ($customer) {
            $stmt = $pdo->prepare('SELECT * FROM carts WHERE customer_id = ? LIMIT 1');
            $stmt->execute([(int)$customer['id']]);
            $cart = $stmt->fetch();
            if (!$cart && $create) {
                $pdo->prepare('INSERT INTO carts (customer_id) VALUES (?)')->execute([(int)$customer['id']]);
                $cart = ['id' => (int)$pdo->lastInsertId(), 'customer_id' => (int)$customer['id'], 'session_token' => null];
            }
            return $cart ?: null;
        }

        $sessionToken = trim((string)($_SERVER['HTTP_X_CART_SESSION'] ?? ''));
        if ($sessionToken === '') {
            if (!$create) {
                return null;
            }
            $sessionToken = bin2hex(random_bytes(24));
        }

        $stmt = $pdo->prepare('SELECT * FROM carts WHERE session_token = ? LIMIT 1');
        $stmt->execute([$sessionToken]);
        $cart = $stmt->fetch();
        if (!$cart && $create) {
            $pdo->prepare('INSERT INTO carts (session_token) VALUES (?)')->execute([$sessionToken]);
            $cart = ['id' => (int)$pdo->lastInsertId(), 'customer_id' => null, 'session_token' => $sessionToken];
        }
        return $cart ?: null;
    }

    public static function mergeGuestCart(PDO $pdo, string $sessionToken, int $customerId): void
    {
        $sessionToken = trim($sessionToken);
        if ($sessionToken === '') {
            return;
        }

        $guestStmt = $pdo->prepare('SELECT id FROM carts WHERE session_token = ? LIMIT 1');
        $guestStmt->execute([$sessionToken]);
        $guestCart = $guestStmt->fetch();
        if (!$guestCart) {
            return;
        }

        $custStmt = $pdo->prepare('SELECT id FROM carts WHERE customer_id = ? LIMIT 1');
        $custStmt->execute([$customerId]);
        $custCart = $custStmt->fetch();

        if (!$custCart) {
            $pdo->prepare('UPDATE carts SET customer_id = ?, session_token = NULL WHERE id = ?')
                ->execute([$customerId, (int)$guestCart['id']]);
            return;
        }

        $custCartId  = (int)$custCart['id'];
        $guestCartId = (int)$guestCart['id'];
        $items       = $pdo->prepare('SELECT product_id, variant_id, quantity FROM cart_items WHERE cart_id = ?');
        $items->execute([$guestCartId]);

        foreach ($items->fetchAll() as $item) {
            $find = $pdo->prepare('SELECT id, quantity FROM cart_items WHERE cart_id = ? AND product_id = ? AND variant_id <=> ? LIMIT 1');
            $find->execute([$custCartId, $item['product_id'], $item['variant_id']]);
            $existing = $find->fetch();
            if ($existing) {
                $pdo->prepare('UPDATE cart_items SET quantity = quantity + ? WHERE id = ?')
                    ->execute([(int)$item['quantity'], (int)$existing['id']]);
            } else {
                $pdo->prepare('INSERT INTO cart_items (cart_id, product_id, variant_id, quantity) VALUES (?, ?, ?, ?)')
                    ->execute([$custCartId, $item['product_id'], $item['variant_id'], (int)$item['quantity']]);
            }
        }

        $pdo->prepare('DELETE FROM carts WHERE id = ?')->execute([$guestCartId]);
    }

    public static function getCart(): void
    {
        $pdo  = Database::getConnection();
        $cart = self::getOrCreateCart($pdo, false);
        if (!$cart) {
            Response::success(self::emptyCartPayload());
        }

        Response::success(self::buildCartPayload($pdo, (int)$cart['id'], $cart['session_token'] ?? null));
    }

    public static function addItem(): void
    {
        Security::verifyCsrf();
        $data      = Validator::getJsonBody();
        $productId = (int)($data['product_id'] ?? 0);
        $variantId = !empty($data['variant_id']) ? (int)$data['variant_id'] : null;
        $qty       = max(1, (int)($data['quantity'] ?? 1));

        if ($productId <= 0) {
            Response::error('Valid product_id is required.', 422);
        }

        $pdo   = Database::getConnection();
        $pStmt = $pdo->prepare('SELECT id, name, stock_quantity, is_active, is_deleted FROM products WHERE id = ? LIMIT 1');
        $pStmt->execute([$productId]);
        $product = $pStmt->fetch();

        if (!$product || (int)$product['is_deleted'] === 1 || (int)$product['is_active'] !== 1) {
            Response::error('This jewellery piece is currently unavailable.', 404);
        }

        $availableStock = (int)$product['stock_quantity'];
        if ($variantId !== null) {
            $vStmt = $pdo->prepare('SELECT id, stock_quantity FROM product_variants WHERE id = ? AND product_id = ? AND is_active = 1 LIMIT 1');
            $vStmt->execute([$variantId, $productId]);
            $variant = $vStmt->fetch();
            if (!$variant) {
                Response::error('Selected size is unavailable.', 422);
            }
            $availableStock = min($availableStock, (int)$variant['stock_quantity']);
        }

        if ($availableStock <= 0) {
            Response::error('This item is currently out of stock.', 400);
        }

        $cart = self::getOrCreateCart($pdo, true);
        $cartId = (int)$cart['id'];

        $find = $pdo->prepare('SELECT id, quantity FROM cart_items WHERE cart_id = ? AND product_id = ? AND variant_id <=> ? LIMIT 1');
        $find->execute([$cartId, $productId, $variantId]);
        $existing = $find->fetch();

        $newQty = $existing ? ((int)$existing['quantity'] + $qty) : $qty;
        if ($newQty > $availableStock) {
            Response::error("Only {$availableStock} unit(s) available in stock.", 400);
        }

        if ($existing) {
            $pdo->prepare('UPDATE cart_items SET quantity = ? WHERE id = ?')->execute([$newQty, (int)$existing['id']]);
        } else {
            $pdo->prepare('INSERT INTO cart_items (cart_id, product_id, variant_id, quantity) VALUES (?, ?, ?, ?)')
                ->execute([$cartId, $productId, $variantId, $newQty]);
        }

        Response::success(self::buildCartPayload($pdo, $cartId, $cart['session_token'] ?? null), 'Added to your shopping bag.');
    }

    public static function updateItem(int $itemId): void
    {
        Security::verifyCsrf();
        $data = Validator::getJsonBody();
        $qty  = (int)($data['quantity'] ?? 1);

        $pdo  = Database::getConnection();
        $cart = self::getOrCreateCart($pdo, false);
        if (!$cart) {
            Response::error('Cart not found.', 404);
        }

        $stmt = $pdo->prepare(
            'SELECT ci.*, p.stock_quantity, pv.stock_quantity AS variant_stock
             FROM cart_items ci
             INNER JOIN products p ON p.id = ci.product_id
             LEFT JOIN product_variants pv ON pv.id = ci.variant_id
             WHERE ci.id = ? AND ci.cart_id = ? LIMIT 1'
        );
        $stmt->execute([$itemId, (int)$cart['id']]);
        $item = $stmt->fetch();

        if (!$item) {
            Response::error('Cart item not found.', 404);
        }

        if ($qty <= 0) {
            $pdo->prepare('DELETE FROM cart_items WHERE id = ?')->execute([$itemId]);
            Response::success(self::buildCartPayload($pdo, (int)$cart['id'], $cart['session_token'] ?? null), 'Item removed from bag.');
        }

        $maxStock = (int)$item['stock_quantity'];
        if ($item['variant_stock'] !== null) {
            $maxStock = min($maxStock, (int)$item['variant_stock']);
        }
        if ($qty > $maxStock) {
            Response::error("Only {$maxStock} unit(s) available in stock.", 400);
        }

        $pdo->prepare('UPDATE cart_items SET quantity = ? WHERE id = ?')->execute([$qty, $itemId]);
        Response::success(self::buildCartPayload($pdo, (int)$cart['id'], $cart['session_token'] ?? null), 'Quantity updated.');
    }

    public static function removeItem(int $itemId): void
    {
        Security::verifyCsrf();
        $pdo  = Database::getConnection();
        $cart = self::getOrCreateCart($pdo, false);
        if (!$cart) {
            Response::error('Cart not found.', 404);
        }

        $pdo->prepare('DELETE FROM cart_items WHERE id = ? AND cart_id = ?')->execute([$itemId, (int)$cart['id']]);
        Response::success(self::buildCartPayload($pdo, (int)$cart['id'], $cart['session_token'] ?? null), 'Item removed.');
    }

    public static function buildCartPayload(PDO $pdo, int $cartId, ?string $sessionToken = null): array
    {
        $sql = "SELECT ci.id, ci.product_id, ci.variant_id, ci.quantity,
                       p.product_code, p.name, p.slug, p.selling_price, p.original_price,
                       p.stock_quantity, p.is_active, p.is_deleted,
                       pv.variant_type, pv.variant_value, pv.additional_price, pv.stock_quantity AS variant_stock,
                       (SELECT image_url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.is_primary DESC, pi.sort_order ASC LIMIT 1) AS image_url
                FROM cart_items ci
                INNER JOIN products p ON p.id = ci.product_id
                LEFT JOIN product_variants pv ON pv.id = ci.variant_id
                WHERE ci.cart_id = ?
                ORDER BY ci.id ASC";
        $stmt = $pdo->prepare($sql);
        $stmt->execute([$cartId]);
        $rows = $stmt->fetchAll();

        $settingsStmt = $pdo->query("SELECT setting_key, setting_value FROM site_settings WHERE setting_key IN ('shipping_fee','free_shipping_threshold')");
        $settings     = [];
        foreach ($settingsStmt->fetchAll() as $s) {
            $settings[$s['setting_key']] = $s['setting_value'];
        }
        $shippingFee       = (float)($settings['shipping_fee'] ?? 60);
        $freeShipThreshold = (float)($settings['free_shipping_threshold'] ?? 999);

        $items          = [];
        $subtotal       = 0.0;
        $totalMrp       = 0.0;
        $totalQty       = 0;
        $hasStockIssues = false;

        foreach ($rows as $row) {
            $unitPrice = (float)$row['selling_price'] + (float)($row['additional_price'] ?? 0);
            $mrpPrice  = $row['original_price'] !== null ? ((float)$row['original_price'] + (float)($row['additional_price'] ?? 0)) : $unitPrice;
            $qty       = (int)$row['quantity'];
            $available = (int)$row['stock_quantity'];
            if ($row['variant_stock'] !== null) {
                $available = min($available, (int)$row['variant_stock']);
            }
            $isAvailable = ((int)$row['is_active'] === 1 && (int)$row['is_deleted'] === 0 && $available >= $qty);
            if (!$isAvailable) {
                $hasStockIssues = true;
            }

            $lineTotal = round($unitPrice * $qty, 2);
            $subtotal += $lineTotal;
            $totalMrp += round($mrpPrice * $qty, 2);
            $totalQty += $qty;

            $items[] = [
                'id'              => (int)$row['id'],
                'product_id'      => (int)$row['product_id'],
                'variant_id'      => $row['variant_id'] !== null ? (int)$row['variant_id'] : null,
                'product_code'    => $row['product_code'],
                'name'            => $row['name'],
                'slug'            => $row['slug'],
                'image_url'       => $row['image_url'],
                'variant_label'   => $row['variant_value'] ? ($row['variant_type'] . ' ' . $row['variant_value']) : null,
                'unit_price'      => $unitPrice,
                'original_price'  => $mrpPrice,
                'quantity'        => $qty,
                'available_stock' => $available,
                'is_available'    => $isAvailable,
                'line_total'      => $lineTotal,
            ];
        }

        $productSavings = max(0, round($totalMrp - $subtotal, 2));
        $shipping       = ($subtotal <= 0 || $subtotal >= $freeShipThreshold) ? 0.0 : $shippingFee;
        $total          = round($subtotal + $shipping, 2);

        return [
            'cart_session'            => $sessionToken,
            'items'                   => $items,
            'item_count'              => $totalQty,
            'subtotal'                => round($subtotal, 2),
            'product_savings'         => $productSavings,
            'shipping_amount'         => $shipping,
            'free_shipping_threshold' => $freeShipThreshold,
            'total_amount'            => $total,
            'has_stock_issues'        => $hasStockIssues,
        ];
    }

    private static function emptyCartPayload(): array
    {
        return [
            'cart_session'            => null,
            'items'                   => [],
            'item_count'              => 0,
            'subtotal'                => 0.0,
            'product_savings'         => 0.0,
            'shipping_amount'         => 0.0,
            'free_shipping_threshold' => 999.0,
            'total_amount'            => 0.0,
            'has_stock_issues'        => false,
        ];
    }
}
