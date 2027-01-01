<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../utils/Response.php';
require_once __DIR__ . '/../utils/Validator.php';
require_once __DIR__ . '/../utils/Security.php';
require_once __DIR__ . '/../middleware/AuthMiddleware.php';
require_once __DIR__ . '/../services/InventoryService.php';
require_once __DIR__ . '/OfferController.php';

final class OrderController
{
    private const ALLOWED_STATUSES = [
        'Pending', 'Confirmed', 'Processing', 'Packed', 'Shipped', 'Delivered', 'Cancelled', 'Returned',
    ];

    public static function placeOrder(): void
    {
        Security::verifyCsrf();
        $data     = Validator::getJsonBody();
        $customer = AuthMiddleware::optionalCustomer();

        $fullName = Validator::cleanString($data['full_name'] ?? '', 150);
        $mobile   = preg_replace('/\D+/', '', (string)($data['mobile'] ?? '')) ?? '';
        $email    = strtolower(Validator::cleanString($data['email'] ?? '', 160));
        $houseNo  = Validator::cleanString($data['house_no'] ?? '', 120);
        $street   = Validator::cleanString($data['street'] ?? '', 200);
        $city     = Validator::cleanString($data['city'] ?? '', 120);
        $district = Validator::cleanString($data['district'] ?? '', 120);
        $state    = Validator::cleanString($data['state'] ?? '', 120);
        $pinCode  = trim((string)($data['pin_code'] ?? ''));
        $rawMethod = strtoupper((string)($data['payment_method'] ?? 'WHATSAPP'));
        $payMethod = in_array($rawMethod, ['WHATSAPP', 'COD', 'UPI_ONLINE'], true) ? $rawMethod : 'WHATSAPP';
        $couponCode = strtoupper(Validator::cleanString($data['coupon_code'] ?? '', 50));
        $notes      = Validator::cleanString($data['notes'] ?? '', 1000);
        $upiRef     = Validator::cleanString($data['upi_transaction_id'] ?? '', 120);

        $errors = [];
        if ($fullName === '') $errors['full_name'] = 'Full name is required.';
        if (!Validator::isValidIndianMobile($mobile)) $errors['mobile'] = 'Valid 10-digit mobile number is required.';
        if ($email !== '' && !Validator::isValidEmail($email)) $errors['email'] = 'Please enter a valid email address.';
        if ($houseNo === '') $errors['house_no'] = 'House/door number is required.';
        if ($street === '') $errors['street'] = 'Street is required.';
        if ($city === '') $errors['city'] = 'City is required.';
        if ($district === '') $errors['district'] = 'District is required.';
        if ($state === '') $errors['state'] = 'State is required.';
        if (!Validator::isValidPinCode($pinCode)) $errors['pin_code'] = 'Valid 6-digit PIN code is required.';
        if (!empty($errors)) {
            Response::error('Please complete all required checkout fields.', 422, $errors);
        }

        $pdo = Database::getConnection();

        // Collect items either from buy_now payload or persisted cart
        $requestedItems = [];
        $clearCartId    = null;

        if (!empty($data['buy_now']) && is_array($data['buy_now'])) {
            $bn = $data['buy_now'];
            $requestedItems[] = [
                'product_id' => (int)($bn['product_id'] ?? 0),
                'variant_id' => !empty($bn['variant_id']) ? (int)$bn['variant_id'] : null,
                'quantity'   => max(1, (int)($bn['quantity'] ?? 1)),
            ];
        } else {
            $cartSession = trim((string)($_SERVER['HTTP_X_CART_SESSION'] ?? ($data['cart_session'] ?? '')));
            if ($customer) {
                $cStmt = $pdo->prepare('SELECT id FROM carts WHERE customer_id = ? LIMIT 1');
                $cStmt->execute([(int)$customer['id']]);
            } elseif ($cartSession !== '') {
                $cStmt = $pdo->prepare('SELECT id FROM carts WHERE session_token = ? LIMIT 1');
                $cStmt->execute([$cartSession]);
            } else {
                Response::error('Your shopping cart is empty.', 400);
            }
            $cart = $cStmt->fetch();
            if (!$cart) {
                Response::error('Your shopping cart is empty.', 400);
            }
            $clearCartId = (int)$cart['id'];
            $ciStmt      = $pdo->prepare('SELECT product_id, variant_id, quantity FROM cart_items WHERE cart_id = ?');
            $ciStmt->execute([$clearCartId]);
            $requestedItems = $ciStmt->fetchAll();
        }

        if (empty($requestedItems)) {
            Response::error('No items found to place order.', 400);
        }

        $pdo->beginTransaction();
        try {
            // Re-fetch authoritative prices & validate stock inside transaction
            $orderItemsData = [];
            $subtotal       = 0.0;

            foreach ($requestedItems as $req) {
                $pid = (int)$req['product_id'];
                $vid = !empty($req['variant_id']) ? (int)$req['variant_id'] : null;
                $qty = max(1, (int)$req['quantity']);

                $pStmt = $pdo->prepare(
                    'SELECT p.id, p.product_code, p.name, p.purchase_price, p.selling_price, p.stock_quantity, p.is_active, p.is_deleted,
                            (SELECT image_url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.is_primary DESC, pi.sort_order ASC LIMIT 1) AS image_url
                     FROM products p WHERE p.id = ? LIMIT 1'
                );
                $pStmt->execute([$pid]);
                $prod = $pStmt->fetch();
                if (!$prod || (int)$prod['is_deleted'] === 1 || (int)$prod['is_active'] !== 1) {
                    throw new RuntimeException('One of the items in your bag is no longer available.');
                }

                $unitPrice    = (float)$prod['selling_price'];
                $variantLabel = null;
                if ($vid !== null) {
                    $vStmt = $pdo->prepare('SELECT variant_type, variant_value, additional_price FROM product_variants WHERE id = ? AND product_id = ? LIMIT 1');
                    $vStmt->execute([$vid, $pid]);
                    $variant = $vStmt->fetch();
                    if (!$variant) {
                        throw new RuntimeException("Selected variant for {$prod['name']} is invalid.");
                    }
                    $unitPrice   += (float)$variant['additional_price'];
                    $variantLabel = $variant['variant_type'] . ' ' . $variant['variant_value'];
                }

                $lineTotal = round($unitPrice * $qty, 2);
                $subtotal += $lineTotal;

                $orderItemsData[] = [
                    'product_id'     => $pid,
                    'variant_id'     => $vid,
                    'product_code'   => $prod['product_code'],
                    'product_name'   => $prod['name'],
                    'variant_label'  => $variantLabel,
                    'product_image'  => $prod['image_url'],
                    'unit_price'     => $unitPrice,
                    'purchase_price' => (float)$prod['purchase_price'],
                    'quantity'       => $qty,
                    'line_total'     => $lineTotal,
                ];
            }

            // Coupon computation
            $discountAmount = 0.0;
            $appliedCoupon  = null;
            if ($couponCode !== '') {
                $couponResult   = OfferController::evaluateCoupon($pdo, $couponCode, $subtotal, true);
                $discountAmount = $couponResult['discount_amount'];
                $appliedCoupon  = $couponResult['coupon'];
            }

            // Shipping computation from settings
            $setStmt  = $pdo->query("SELECT setting_key, setting_value FROM site_settings WHERE setting_key IN ('shipping_fee','free_shipping_threshold','payment_gateway_mode')");
            $settings = [];
            foreach ($setStmt->fetchAll() as $s) {
                $settings[$s['setting_key']] = $s['setting_value'];
            }
            $shipFee   = (float)($settings['shipping_fee'] ?? 60);
            $threshold = (float)($settings['free_shipping_threshold'] ?? 999);

            $afterDiscount = max(0, $subtotal - $discountAmount);
            $shipping      = ($afterDiscount >= $threshold || $afterDiscount <= 0) ? 0.0 : $shipFee;
            $totalAmount   = round($afterDiscount + $shipping, 2);

            $orderNumber   = 'MYB-' . date('Y') . '-' . strtoupper(bin2hex(random_bytes(3)));
            $paymentStatus = ($payMethod === 'UPI_ONLINE' && $upiRef !== '') ? 'Paid' : 'Pending';
            $orderStatus   = ($paymentStatus === 'Paid') ? 'Confirmed' : 'Pending';

            $oStmt = $pdo->prepare(
                'INSERT INTO orders
                 (order_number, customer_id, customer_name, customer_email, customer_mobile,
                  house_no, street, city, district, state, pin_code,
                  subtotal, discount_amount, coupon_code, shipping_amount, total_amount,
                  payment_method, payment_status, order_status, notes, stock_deducted)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)'
            );
            $oStmt->execute([
                $orderNumber,
                $customer ? (int)$customer['id'] : null,
                $fullName,
                $email,
                $mobile,
                $houseNo,
                $street,
                $city,
                $district,
                $state,
                $pinCode,
                round($subtotal, 2),
                round($discountAmount, 2),
                $appliedCoupon ? $appliedCoupon['code'] : null,
                $shipping,
                $totalAmount,
                $payMethod,
                $paymentStatus,
                $orderStatus,
                $notes ?: null,
            ]);
            $orderId = (int)$pdo->lastInsertId();

            $oiStmt = $pdo->prepare(
                'INSERT INTO order_items
                 (order_id, product_id, variant_id, product_code, product_name, variant_label, product_image, unit_price, purchase_price, quantity, line_total)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
            );
            foreach ($orderItemsData as $item) {
                $oiStmt->execute([
                    $orderId,
                    $item['product_id'],
                    $item['variant_id'],
                    $item['product_code'],
                    $item['product_name'],
                    $item['variant_label'],
                    $item['product_image'],
                    $item['unit_price'],
                    $item['purchase_price'],
                    $item['quantity'],
                    $item['line_total'],
                ]);
            }

            // Deduct inventory atomically
            InventoryService::deductForOrder($pdo, $orderId, $orderItemsData);

            // Payment record
            $pIns = $pdo->prepare(
                'INSERT INTO payments (order_id, payment_method, transaction_id, gateway_name, amount, currency, status, paid_at)
                 VALUES (?, ?, ?, ?, ?, "INR", ?, ?)'
            );
            $pIns->execute([
                $orderId,
                $payMethod,
                $upiRef !== '' ? $upiRef : null,
                $payMethod === 'WHATSAPP'
                    ? 'WhatsApp Order & Enquiry'
                    : ($payMethod === 'COD' ? 'Cash On Delivery' : 'MelliYaal UPI Gateway'),
                $totalAmount,
                $paymentStatus === 'Paid' ? 'Success' : 'Pending',
                $paymentStatus === 'Paid' ? date('Y-m-d H:i:s') : null,
            ]);

            // Record coupon usage
            if ($appliedCoupon) {
                $pdo->prepare('UPDATE coupons SET used_count = used_count + 1 WHERE id = ?')->execute([(int)$appliedCoupon['id']]);
                $pdo->prepare('INSERT INTO coupon_usage (coupon_id, order_id, customer_id, discount_applied) VALUES (?, ?, ?, ?)')
                    ->execute([(int)$appliedCoupon['id'], $orderId, $customer ? (int)$customer['id'] : null, $discountAmount]);
            }

            // Save address automatically for logged-in customers if requested
            if ($customer && !empty($data['save_address'])) {
                $pdo->prepare(
                    'INSERT INTO addresses (customer_id, label, full_name, mobile, house_no, street, city, district, state, pin_code, is_default)
                     VALUES (?, "Home", ?, ?, ?, ?, ?, ?, ?, ?, 0)'
                )->execute([(int)$customer['id'], $fullName, $mobile, $houseNo, $street, $city, $district, $state, $pinCode]);
            }

            if ($clearCartId !== null) {
                $pdo->prepare('DELETE FROM cart_items WHERE cart_id = ?')->execute([$clearCartId]);
            }

            $pdo->commit();

            Response::success([
                'order_id'       => $orderId,
                'order_number'   => $orderNumber,
                'total_amount'   => $totalAmount,
                'payment_method' => $payMethod,
                'payment_status' => $paymentStatus,
                'order_status'   => $orderStatus,
            ], 'Order placed successfully!', 201);
        } catch (Throwable $e) {
            $pdo->rollBack();
            Response::error($e->getMessage(), 400);
        }
    }

    public static function customerOrders(): void
    {
        $customer = AuthMiddleware::requireCustomer();
        $pdo      = Database::getConnection();

        $stmt = $pdo->prepare(
            'SELECT o.*,
                    (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id = o.id) AS item_count
             FROM orders o
             WHERE o.customer_id = ?
             ORDER BY o.created_at DESC'
        );
        $stmt->execute([(int)$customer['id']]);
        Response::success($stmt->fetchAll());
    }

    public static function customerOrderDetail(int $id): void
    {
        $customer = AuthMiddleware::requireCustomer();
        $pdo      = Database::getConnection();

        $stmt = $pdo->prepare('SELECT * FROM orders WHERE id = ? AND customer_id = ? LIMIT 1');
        $stmt->execute([$id, (int)$customer['id']]);
        $order = $stmt->fetch();

        if (!$order) {
            Response::error('Order not found or access denied.', 404);
        }

        Response::success(self::hydrateOrder($pdo, $order));
    }

    // ==================== ADMIN ORDER MANAGEMENT ====================

    public static function adminList(): void
    {
        AuthMiddleware::requireAdmin();
        $pdo = Database::getConnection();

        $where  = ['1=1'];
        $params = [];

        if (!empty($_GET['status'])) {
            $where[]  = 'o.order_status = ?';
            $params[] = trim((string)$_GET['status']);
        }
        if (!empty($_GET['payment_status'])) {
            $where[]  = 'o.payment_status = ?';
            $params[] = trim((string)$_GET['payment_status']);
        }
        if (!empty($_GET['search'])) {
            $q        = '%' . trim((string)$_GET['search']) . '%';
            $where[]  = '(o.order_number LIKE ? OR o.customer_name LIKE ? OR o.customer_mobile LIKE ? OR o.customer_email LIKE ?)';
            $params[] = $q;
            $params[] = $q;
            $params[] = $q;
            $params[] = $q;
        }

        $page     = max(1, (int)($_GET['page'] ?? 1));
        $perPage  = min(50, max(1, (int)($_GET['limit'] ?? 20)));
        $offset   = ($page - 1) * $perPage;
        $whereSql = implode(' AND ', $where);

        $cStmt = $pdo->prepare("SELECT COUNT(*) FROM orders o WHERE {$whereSql}");
        $cStmt->execute($params);
        $total = (int)$cStmt->fetchColumn();

        $sql = "SELECT o.*, (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id = o.id) AS item_count
                FROM orders o
                WHERE {$whereSql}
                ORDER BY o.created_at DESC
                LIMIT {$perPage} OFFSET {$offset}";
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);

        Response::success($stmt->fetchAll(), 'Orders fetched', 200, [
            'total'       => $total,
            'page'        => $page,
            'limit'       => $perPage,
            'total_pages' => (int)ceil($total / $perPage),
        ]);
    }

    public static function adminDetail(int $id): void
    {
        AuthMiddleware::requireAdmin();
        $pdo  = Database::getConnection();
        $stmt = $pdo->prepare('SELECT * FROM orders WHERE id = ? LIMIT 1');
        $stmt->execute([$id]);
        $order = $stmt->fetch();

        if (!$order) {
            Response::error('Order not found.', 404);
        }

        Response::success(self::hydrateOrder($pdo, $order));
    }

    public static function adminUpdateStatus(int $id): void
    {
        Security::verifyCsrf();
        $admin = AuthMiddleware::requireAdmin();
        $data  = Validator::getJsonBody();

        $pdo  = Database::getConnection();
        $stmt = $pdo->prepare('SELECT * FROM orders WHERE id = ? LIMIT 1');
        $stmt->execute([$id]);
        $order = $stmt->fetch();

        if (!$order) {
            Response::error('Order not found.', 404);
        }

        $newOrderStatus   = $data['order_status'] ?? $order['order_status'];
        $newPaymentStatus = $data['payment_status'] ?? $order['payment_status'];
        $trackingNumber   = array_key_exists('tracking_number', $data) ? Validator::cleanString($data['tracking_number'], 120) : $order['tracking_number'];
        $courierName      = array_key_exists('courier_name', $data) ? Validator::cleanString($data['courier_name'], 120) : $order['courier_name'];

        if (!in_array($newOrderStatus, self::ALLOWED_STATUSES, true)) {
            Response::error('Invalid order status.', 422);
        }
        if (!in_array($newPaymentStatus, ['Pending', 'Paid', 'Failed', 'Refunded'], true)) {
            Response::error('Invalid payment status.', 422);
        }

        $pdo->beginTransaction();
        try {
            $pdo->prepare(
                'UPDATE orders SET order_status = ?, payment_status = ?, tracking_number = ?, courier_name = ? WHERE id = ?'
            )->execute([$newOrderStatus, $newPaymentStatus, $trackingNumber ?: null, $courierName ?: null, $id]);

            // Sync payments table
            $payStatusMap = match ($newPaymentStatus) {
                'Paid'     => 'Success',
                'Failed'   => 'Failed',
                'Refunded' => 'Refunded',
                default    => 'Pending',
            };
            $pdo->prepare('UPDATE payments SET status = ?, paid_at = COALESCE(paid_at, IF(? = "Success", NOW(), NULL)) WHERE order_id = ?')
                ->execute([$payStatusMap, $payStatusMap, $id]);

            // Restore stock automatically for eligible cancelled/returned orders
            if (in_array($newOrderStatus, ['Cancelled', 'Returned'], true) && (int)$order['stock_deducted'] === 1) {
                InventoryService::restoreForOrder($pdo, $id, (int)$admin['id']);
            }

            $pdo->commit();
            Response::success(null, 'Order updated successfully.');
        } catch (Throwable $e) {
            $pdo->rollBack();
            Response::error('Failed to update order: ' . $e->getMessage(), 500);
        }
    }

    private static function hydrateOrder(PDO $pdo, array $order): array
    {
        $itemsStmt = $pdo->prepare('SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC');
        $itemsStmt->execute([(int)$order['id']]);
        $order['items'] = $itemsStmt->fetchAll();

        $payStmt = $pdo->prepare('SELECT * FROM payments WHERE order_id = ? ORDER BY id DESC LIMIT 1');
        $payStmt->execute([(int)$order['id']]);
        $order['payment'] = $payStmt->fetch() ?: null;

        return $order;
    }
}
