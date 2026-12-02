<?php
declare(strict_types=1);

/**
 * Atomic Inventory Management Service.
 * Prevents negative stock and logs every movement in inventory_transactions.
 */
final class InventoryService
{
    public static function deductForOrder(PDO $pdo, int $orderId, array $items): void
    {
        foreach ($items as $item) {
            $productId = (int)$item['product_id'];
            $variantId = !empty($item['variant_id']) ? (int)$item['variant_id'] : null;
            $qty       = (int)$item['quantity'];

            if ($qty <= 0) {
                throw new RuntimeException('Invalid item quantity.');
            }

            $pStmt = $pdo->prepare(
                'SELECT id, name, stock_quantity, is_active, is_deleted FROM products WHERE id = ? LIMIT 1 FOR UPDATE'
            );
            $pStmt->execute([$productId]);
            $product = $pStmt->fetch();

            if (!$product || (int)$product['is_deleted'] === 1 || (int)$product['is_active'] !== 1) {
                throw new RuntimeException('One of the ordered products is no longer available.');
            }

            $prevStock = (int)$product['stock_quantity'];
            if ($prevStock < $qty) {
                throw new RuntimeException("Insufficient stock for '{$product['name']}'. Only {$prevStock} left.");
            }

            if ($variantId !== null) {
                $vStmt = $pdo->prepare(
                    'SELECT id, variant_value, stock_quantity, is_active FROM product_variants WHERE id = ? AND product_id = ? LIMIT 1 FOR UPDATE'
                );
                $vStmt->execute([$variantId, $productId]);
                $variant = $vStmt->fetch();

                if (!$variant || (int)$variant['is_active'] !== 1) {
                    throw new RuntimeException("Selected size/variant for '{$product['name']}' is unavailable.");
                }
                if ((int)$variant['stock_quantity'] < $qty) {
                    throw new RuntimeException("Insufficient stock for '{$product['name']}' (Size {$variant['variant_value']}). Only {$variant['stock_quantity']} left.");
                }

                $updVar = $pdo->prepare('UPDATE product_variants SET stock_quantity = stock_quantity - ? WHERE id = ?');
                $updVar->execute([$qty, $variantId]);
            }

            $newStock = $prevStock - $qty;
            $updProd  = $pdo->prepare('UPDATE products SET stock_quantity = ? WHERE id = ?');
            $updProd->execute([$newStock, $productId]);

            $log = $pdo->prepare(
                'INSERT INTO inventory_transactions
                 (product_id, variant_id, change_type, quantity_change, previous_stock, new_stock, reference_type, reference_id, notes)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
            );
            $log->execute([
                $productId,
                $variantId,
                'order_deduction',
                -$qty,
                $prevStock,
                $newStock,
                'order',
                $orderId,
                "Stock deducted for Order #{$orderId}",
            ]);
        }
    }

    public static function restoreForOrder(PDO $pdo, int $orderId, ?int $adminId = null): void
    {
        $orderStmt = $pdo->prepare('SELECT id, order_number, stock_deducted FROM orders WHERE id = ? LIMIT 1 FOR UPDATE');
        $orderStmt->execute([$orderId]);
        $order = $orderStmt->fetch();

        if (!$order || (int)$order['stock_deducted'] !== 1) {
            return;
        }

        $itemsStmt = $pdo->prepare('SELECT product_id, variant_id, quantity FROM order_items WHERE order_id = ?');
        $itemsStmt->execute([$orderId]);
        $items = $itemsStmt->fetchAll();

        foreach ($items as $item) {
            if (empty($item['product_id'])) {
                continue;
            }
            $productId = (int)$item['product_id'];
            $variantId = !empty($item['variant_id']) ? (int)$item['variant_id'] : null;
            $qty       = (int)$item['quantity'];

            $pStmt = $pdo->prepare('SELECT stock_quantity FROM products WHERE id = ? LIMIT 1 FOR UPDATE');
            $pStmt->execute([$productId]);
            $prod = $pStmt->fetch();
            if (!$prod) {
                continue;
            }

            $prevStock = (int)$prod['stock_quantity'];
            $newStock  = $prevStock + $qty;

            $pdo->prepare('UPDATE products SET stock_quantity = ? WHERE id = ?')->execute([$newStock, $productId]);

            if ($variantId !== null) {
                $pdo->prepare('UPDATE product_variants SET stock_quantity = stock_quantity + ? WHERE id = ?')
                    ->execute([$qty, $variantId]);
            }

            $log = $pdo->prepare(
                'INSERT INTO inventory_transactions
                 (product_id, variant_id, change_type, quantity_change, previous_stock, new_stock, reference_type, reference_id, notes, created_by_admin_id)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
            );
            $log->execute([
                $productId,
                $variantId,
                'order_restore',
                $qty,
                $prevStock,
                $newStock,
                'order',
                $orderId,
                "Stock restored for cancelled/returned Order {$order['order_number']}",
                $adminId,
            ]);
        }

        $pdo->prepare('UPDATE orders SET stock_deducted = 0 WHERE id = ?')->execute([$orderId]);
    }

    public static function adjustStock(
        PDO $pdo,
        int $productId,
        ?int $variantId,
        string $action,
        int $quantity,
        string $notes,
        int $adminId
    ): array {
        $pStmt = $pdo->prepare('SELECT id, name, stock_quantity FROM products WHERE id = ? AND is_deleted = 0 LIMIT 1 FOR UPDATE');
        $pStmt->execute([$productId]);
        $product = $pStmt->fetch();
        if (!$product) {
            throw new RuntimeException('Product not found.');
        }

        $prevStock = (int)$product['stock_quantity'];
        $delta     = 0;

        if ($action === 'addition') {
            if ($quantity <= 0) {
                throw new RuntimeException('Addition quantity must be greater than zero.');
            }
            $delta    = $quantity;
            $newStock = $prevStock + $quantity;
        } elseif ($action === 'reduction') {
            if ($quantity <= 0) {
                throw new RuntimeException('Reduction quantity must be greater than zero.');
            }
            if ($prevStock - $quantity < 0) {
                throw new RuntimeException("Cannot reduce stock below 0 (current stock: {$prevStock}).");
            }
            $delta    = -$quantity;
            $newStock = $prevStock - $quantity;
        } elseif ($action === 'adjustment') {
            if ($quantity < 0) {
                throw new RuntimeException('Adjusted stock cannot be negative.');
            }
            $newStock = $quantity;
            $delta    = $newStock - $prevStock;
        } else {
            throw new RuntimeException('Invalid inventory action.');
        }

        $pdo->prepare('UPDATE products SET stock_quantity = ? WHERE id = ?')->execute([$newStock, $productId]);

        if ($variantId !== null) {
            $vStmt = $pdo->prepare('SELECT id, stock_quantity FROM product_variants WHERE id = ? AND product_id = ? LIMIT 1 FOR UPDATE');
            $vStmt->execute([$variantId, $productId]);
            $variant = $vStmt->fetch();
            if ($variant) {
                $vNew = max(0, (int)$variant['stock_quantity'] + $delta);
                $pdo->prepare('UPDATE product_variants SET stock_quantity = ? WHERE id = ?')->execute([$vNew, $variantId]);
            }
        }

        $log = $pdo->prepare(
            'INSERT INTO inventory_transactions
             (product_id, variant_id, change_type, quantity_change, previous_stock, new_stock, reference_type, notes, created_by_admin_id)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $log->execute([
            $productId,
            $variantId,
            $action,
            $delta,
            $prevStock,
            $newStock,
            'manual',
            $notes !== '' ? $notes : "Manual stock {$action}",
            $adminId,
        ]);

        return [
            'product_id'     => $productId,
            'previous_stock' => $prevStock,
            'new_stock'      => $newStock,
            'delta'          => $delta,
        ];
    }
}
