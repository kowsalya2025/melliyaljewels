<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../utils/Response.php';
require_once __DIR__ . '/../utils/Validator.php';
require_once __DIR__ . '/../utils/Security.php';
require_once __DIR__ . '/../middleware/AuthMiddleware.php';

final class OfferController
{
    public static function publicOffers(): void
    {
        $pdo = Database::getConnection();
        $sql = "SELECT id, code, title, description, discount_type, discount_value, min_purchase_amount, max_discount_amount, expires_at
                FROM coupons
                WHERE is_active = 1
                  AND (starts_at IS NULL OR starts_at <= NOW())
                  AND (expires_at IS NULL OR expires_at >= NOW())
                  AND (usage_limit IS NULL OR used_count < usage_limit)
                ORDER BY id DESC";
        Response::success($pdo->query($sql)->fetchAll());
    }

    public static function validateCoupon(): void
    {
        $data     = Validator::getJsonBody();
        $code     = strtoupper(Validator::cleanString($data['code'] ?? ($_GET['code'] ?? ''), 50));
        $subtotal = (float)($data['subtotal'] ?? ($_GET['subtotal'] ?? 0));

        if ($code === '') {
            Response::error('Please enter a coupon code.', 422);
        }

        $pdo = Database::getConnection();
        try {
            $res = self::evaluateCoupon($pdo, $code, $subtotal, false);
            Response::success($res, 'Coupon applied successfully!');
        } catch (Throwable $e) {
            Response::error($e->getMessage(), 400);
        }
    }

    public static function evaluateCoupon(PDO $pdo, string $code, float $subtotal, bool $forUpdate = false): array
    {
        $lock = $forUpdate ? ' FOR UPDATE' : '';
        $stmt = $pdo->prepare("SELECT * FROM coupons WHERE code = ? LIMIT 1{$lock}");
        $stmt->execute([strtoupper(trim($code))]);
        $coupon = $stmt->fetch();

        if (!$coupon || (int)$coupon['is_active'] !== 1) {
            throw new RuntimeException('Invalid or inactive coupon code.');
        }

        $now = time();
        if (!empty($coupon['starts_at']) && strtotime((string)$coupon['starts_at']) > $now) {
            throw new RuntimeException('This offer has not started yet.');
        }
        if (!empty($coupon['expires_at']) && strtotime((string)$coupon['expires_at']) < $now) {
            throw new RuntimeException('This coupon has expired.');
        }
        if ($coupon['usage_limit'] !== null && (int)$coupon['used_count'] >= (int)$coupon['usage_limit']) {
            throw new RuntimeException('This coupon has reached its usage limit.');
        }

        $minPurchase = (float)$coupon['min_purchase_amount'];
        if ($subtotal < $minPurchase) {
            throw new RuntimeException('Minimum order of ₹' . number_format($minPurchase, 0) . ' required for this coupon.');
        }

        $discount = 0.0;
        if ($coupon['discount_type'] === 'percentage') {
            $discount = ($subtotal * (float)$coupon['discount_value']) / 100;
            if ($coupon['max_discount_amount'] !== null && (float)$coupon['max_discount_amount'] > 0) {
                $discount = min($discount, (float)$coupon['max_discount_amount']);
            }
        } else {
            $discount = (float)$coupon['discount_value'];
        }
        $discount = round(min($discount, $subtotal), 2);

        return [
            'coupon' => [
                'id'             => (int)$coupon['id'],
                'code'           => $coupon['code'],
                'title'          => $coupon['title'],
                'discount_type'  => $coupon['discount_type'],
                'discount_value' => (float)$coupon['discount_value'],
            ],
            'discount_amount' => $discount,
        ];
    }

    // ==================== ADMIN COUPON MANAGEMENT ====================

    public static function adminList(): void
    {
        AuthMiddleware::requireAdmin();
        $pdo = Database::getConnection();
        $rows = $pdo->query('SELECT * FROM coupons ORDER BY id DESC')->fetchAll();
        Response::success($rows);
    }

    public static function adminCreate(): void
    {
        Security::verifyCsrf();
        AuthMiddleware::requireAdmin();
        $data = Validator::getJsonBody();

        $code        = strtoupper(preg_replace('/[^A-Za-z0-9_-]/', '', (string)($data['code'] ?? '')) ?? '');
        $title       = Validator::cleanString($data['title'] ?? '', 150);
        $description = Validator::cleanString($data['description'] ?? '', 255);
        $type        = ($data['discount_type'] ?? 'percentage') === 'fixed' ? 'fixed' : 'percentage';
        $value       = (float)($data['discount_value'] ?? 0);
        $minPurchase = max(0, (float)($data['min_purchase_amount'] ?? 0));
        $maxDiscount = isset($data['max_discount_amount']) && $data['max_discount_amount'] !== '' ? (float)$data['max_discount_amount'] : null;
        $usageLimit  = isset($data['usage_limit']) && $data['usage_limit'] !== '' ? (int)$data['usage_limit'] : null;
        $startsAt    = !empty($data['starts_at']) ? str_replace('T', ' ', (string)$data['starts_at']) : null;
        $expiresAt   = !empty($data['expires_at']) ? str_replace('T', ' ', (string)$data['expires_at']) : null;
        $isActive    = isset($data['is_active']) ? (!empty($data['is_active']) ? 1 : 0) : 1;

        if ($code === '' || $title === '' || $value <= 0) {
            Response::error('Coupon code, title, and positive discount value are required.', 422);
        }

        $pdo = Database::getConnection();
        $chk = $pdo->prepare('SELECT id FROM coupons WHERE code = ? LIMIT 1');
        $chk->execute([$code]);
        if ($chk->fetch()) {
            Response::error('A coupon with this code already exists.', 409);
        }

        $stmt = $pdo->prepare(
            'INSERT INTO coupons (code, title, description, discount_type, discount_value, min_purchase_amount, max_discount_amount, usage_limit, starts_at, expires_at, is_active)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([$code, $title, $description, $type, $value, $minPurchase, $maxDiscount, $usageLimit, $startsAt, $expiresAt, $isActive]);

        Response::success(['id' => (int)$pdo->lastInsertId()], 'Coupon created successfully.', 201);
    }

    public static function adminUpdate(int $id): void
    {
        Security::verifyCsrf();
        AuthMiddleware::requireAdmin();
        $data = Validator::getJsonBody();

        $pdo  = Database::getConnection();
        $stmt = $pdo->prepare('SELECT * FROM coupons WHERE id = ? LIMIT 1');
        $stmt->execute([$id]);
        $existing = $stmt->fetch();
        if (!$existing) {
            Response::error('Coupon not found.', 404);
        }

        $code        = strtoupper(preg_replace('/[^A-Za-z0-9_-]/', '', (string)($data['code'] ?? $existing['code'])) ?? $existing['code']);
        $title       = Validator::cleanString($data['title'] ?? $existing['title'], 150);
        $description = Validator::cleanString($data['description'] ?? ($existing['description'] ?? ''), 255);
        $type        = ($data['discount_type'] ?? $existing['discount_type']) === 'fixed' ? 'fixed' : 'percentage';
        $value       = isset($data['discount_value']) ? (float)$data['discount_value'] : (float)$existing['discount_value'];
        $minPurchase = isset($data['min_purchase_amount']) ? max(0, (float)$data['min_purchase_amount']) : (float)$existing['min_purchase_amount'];
        $maxDiscount = array_key_exists('max_discount_amount', $data) ? ($data['max_discount_amount'] !== '' && $data['max_discount_amount'] !== null ? (float)$data['max_discount_amount'] : null) : $existing['max_discount_amount'];
        $usageLimit  = array_key_exists('usage_limit', $data) ? ($data['usage_limit'] !== '' && $data['usage_limit'] !== null ? (int)$data['usage_limit'] : null) : $existing['usage_limit'];
        $expiresAt   = array_key_exists('expires_at', $data) ? (!empty($data['expires_at']) ? str_replace('T', ' ', (string)$data['expires_at']) : null) : $existing['expires_at'];
        $isActive    = array_key_exists('is_active', $data) ? (!empty($data['is_active']) ? 1 : 0) : (int)$existing['is_active'];

        $pdo->prepare(
            'UPDATE coupons SET code = ?, title = ?, description = ?, discount_type = ?, discount_value = ?,
             min_purchase_amount = ?, max_discount_amount = ?, usage_limit = ?, expires_at = ?, is_active = ? WHERE id = ?'
        )->execute([$code, $title, $description, $type, $value, $minPurchase, $maxDiscount, $usageLimit, $expiresAt, $isActive, $id]);

        Response::success(null, 'Coupon updated successfully.');
    }

    public static function adminToggle(int $id): void
    {
        Security::verifyCsrf();
        AuthMiddleware::requireAdmin();
        $pdo  = Database::getConnection();
        $stmt = $pdo->prepare('SELECT is_active FROM coupons WHERE id = ? LIMIT 1');
        $stmt->execute([$id]);
        $row = $stmt->fetch();
        if (!$row) {
            Response::error('Coupon not found.', 404);
        }
        $next = ((int)$row['is_active'] === 1) ? 0 : 1;
        $pdo->prepare('UPDATE coupons SET is_active = ? WHERE id = ?')->execute([$next, $id]);
        Response::success(['is_active' => $next], $next ? 'Coupon activated.' : 'Coupon deactivated.');
    }

    public static function adminDelete(int $id): void
    {
        Security::verifyCsrf();
        AuthMiddleware::requireAdmin();
        $pdo = Database::getConnection();
        $pdo->prepare('DELETE FROM coupons WHERE id = ?')->execute([$id]);
        Response::success(null, 'Coupon deleted.');
    }
}
