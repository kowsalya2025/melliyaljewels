<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../utils/Response.php';
require_once __DIR__ . '/../utils/Validator.php';
require_once __DIR__ . '/../utils/Security.php';
require_once __DIR__ . '/../utils/FileUpload.php';
require_once __DIR__ . '/../middleware/AuthMiddleware.php';
require_once __DIR__ . '/../services/ProductCodeService.php';

final class ProductController
{
    public static function publicList(): void
    {
        $pdo = Database::getConnection();

        $where  = ['p.is_deleted = 0', 'p.is_active = 1', 'c.is_active = 1'];
        $params = [];

        if (!empty($_GET['category'])) {
            $cat = trim((string)$_GET['category']);
            if (ctype_digit($cat)) {
                $where[]  = 'p.category_id = ?';
                $params[] = (int)$cat;
            } else {
                $where[]  = 'c.slug = ?';
                $params[] = $cat;
            }
        }

        if (!empty($_GET['search'])) {
            $q        = '%' . trim((string)$_GET['search']) . '%';
            $where[]  = '(p.name LIKE ? OR p.product_code LIKE ? OR p.material LIKE ? OR p.description LIKE ?)';
            $params[] = $q;
            $params[] = $q;
            $params[] = $q;
            $params[] = $q;
        }

        if (isset($_GET['min_price']) && is_numeric($_GET['min_price'])) {
            $where[]  = 'p.selling_price >= ?';
            $params[] = (float)$_GET['min_price'];
        }
        if (isset($_GET['max_price']) && is_numeric($_GET['max_price'])) {
            $where[]  = 'p.selling_price <= ?';
            $params[] = (float)$_GET['max_price'];
        }
        if (!empty($_GET['new_arrival']) && $_GET['new_arrival'] === '1') {
            $where[] = 'p.is_new_arrival = 1';
        }
        if (!empty($_GET['best_seller']) && $_GET['best_seller'] === '1') {
            $where[] = 'p.is_best_seller = 1';
        }
        if (!empty($_GET['featured']) && $_GET['featured'] === '1') {
            $where[] = 'p.is_featured = 1';
        }
        if (!empty($_GET['trending']) && $_GET['trending'] === '1') {
            $where[] = 'p.is_trending = 1';
        }
        if (!empty($_GET['in_stock']) && $_GET['in_stock'] === '1') {
            $where[] = 'p.stock_quantity > 0';
        }

        $sort = $_GET['sort'] ?? 'newest';
        $orderBy = match ($sort) {
            'price_asc'  => 'p.selling_price ASC, p.id DESC',
            'price_desc' => 'p.selling_price DESC, p.id DESC',
            'popular'    => 'p.is_best_seller DESC, p.id DESC',
            default      => 'p.created_at DESC, p.id DESC',
        };

        $page    = max(1, (int)($_GET['page'] ?? 1));
        $perPage = min(48, max(1, (int)($_GET['limit'] ?? 24)));
        $offset  = ($page - 1) * $perPage;

        $whereSql = implode(' AND ', $where);

        $countStmt = $pdo->prepare("SELECT COUNT(*) FROM products p INNER JOIN categories c ON c.id = p.category_id WHERE {$whereSql}");
        $countStmt->execute($params);
        $total = (int)$countStmt->fetchColumn();

        $sql = "SELECT p.id, p.category_id, c.name AS category_name, c.slug AS category_slug,
                       p.product_code, p.name, p.slug, p.description, p.material, p.finish,
                       p.design_details, p.size_info, p.selling_price, p.original_price, p.discount_percent,
                       p.stock_quantity, p.low_stock_threshold, p.is_new_arrival, p.is_best_seller,
                       p.is_featured, p.is_trending, p.created_at,
                       (SELECT image_url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.is_primary DESC, pi.sort_order ASC, pi.id ASC LIMIT 1) AS primary_image
                FROM products p
                INNER JOIN categories c ON c.id = p.category_id
                WHERE {$whereSql}
                ORDER BY {$orderBy}
                LIMIT {$perPage} OFFSET {$offset}";

        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $products = $stmt->fetchAll();

        $products = self::attachRelations($pdo, $products, false);

        Response::success($products, 'Products fetched', 200, [
            'total'        => $total,
            'page'         => $page,
            'limit'        => $perPage,
            'total_pages'  => (int)ceil($total / $perPage),
        ]);
    }

    public static function publicDetail(string $identifier): void
    {
        $pdo = Database::getConnection();
        $sql = "SELECT p.id, p.category_id, c.name AS category_name, c.slug AS category_slug,
                       p.product_code, p.name, p.slug, p.description, p.material, p.finish,
                       p.design_details, p.size_info, p.selling_price, p.original_price, p.discount_percent,
                       p.stock_quantity, p.low_stock_threshold, p.is_new_arrival, p.is_best_seller,
                       p.is_featured, p.is_trending, p.created_at
                FROM products p
                INNER JOIN categories c ON c.id = p.category_id
                WHERE p.is_deleted = 0 AND p.is_active = 1 AND c.is_active = 1
                  AND (p.id = ? OR p.slug = ? OR p.product_code = ?)
                LIMIT 1";

        $numId = ctype_digit($identifier) ? (int)$identifier : 0;
        $stmt  = $pdo->prepare($sql);
        $stmt->execute([$numId, $identifier, strtoupper($identifier)]);
        $product = $stmt->fetch();

        if (!$product) {
            Response::error('Product not found.', 404);
        }

        $hydrated = self::attachRelations($pdo, [$product], false)[0];

        // Related products from same category
        $relStmt = $pdo->prepare(
            "SELECT p.id, p.category_id, c.name AS category_name, c.slug AS category_slug,
                    p.product_code, p.name, p.slug, p.selling_price, p.original_price, p.discount_percent,
                    p.stock_quantity, p.is_new_arrival, p.is_best_seller,
                    (SELECT image_url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.is_primary DESC, pi.sort_order ASC LIMIT 1) AS primary_image
             FROM products p
             INNER JOIN categories c ON c.id = p.category_id
             WHERE p.is_deleted = 0 AND p.is_active = 1 AND p.category_id = ? AND p.id != ?
             ORDER BY p.is_best_seller DESC, p.id DESC
             LIMIT 4"
        );
        $relStmt->execute([(int)$product['category_id'], (int)$product['id']]);
        $hydrated['related_products'] = $relStmt->fetchAll();

        // Product reviews
        $revStmt = $pdo->prepare(
            "SELECT id, customer_name, location, rating, comment, created_at
             FROM customer_reviews
             WHERE product_id = ? AND is_approved = 1
             ORDER BY created_at DESC LIMIT 10"
        );
        $revStmt->execute([(int)$product['id']]);
        $hydrated['reviews'] = $revStmt->fetchAll();

        Response::success($hydrated);
    }

    // ==================== ADMIN ENDPOINTS ====================

    public static function adminNextCode(): void
    {
        AuthMiddleware::requireAdmin();
        $categoryId = (int)($_GET['category_id'] ?? 0);
        if ($categoryId <= 0) {
            Response::error('category_id is required.', 422);
        }

        $pdo  = Database::getConnection();
        $code = ProductCodeService::previewNextCode($pdo, $categoryId);
        Response::success(['product_code' => $code]);
    }

    public static function adminList(): void
    {
        AuthMiddleware::requireAdmin();
        $pdo = Database::getConnection();

        $where  = ['p.is_deleted = 0'];
        $params = [];

        if (!empty($_GET['category_id'])) {
            $where[]  = 'p.category_id = ?';
            $params[] = (int)$_GET['category_id'];
        }
        if (!empty($_GET['search'])) {
            $q        = '%' . trim((string)$_GET['search']) . '%';
            $where[]  = '(p.name LIKE ? OR p.product_code LIKE ?)';
            $params[] = $q;
            $params[] = $q;
        }
        if (isset($_GET['status']) && $_GET['status'] !== '') {
            $where[]  = 'p.is_active = ?';
            $params[] = (int)$_GET['status'];
        }

        $page    = max(1, (int)($_GET['page'] ?? 1));
        $perPage = min(50, max(1, (int)($_GET['limit'] ?? 15)));
        $offset  = ($page - 1) * $perPage;
        $whereSql = implode(' AND ', $where);

        $countStmt = $pdo->prepare("SELECT COUNT(*) FROM products p WHERE {$whereSql}");
        $countStmt->execute($params);
        $total = (int)$countStmt->fetchColumn();

        $sql = "SELECT p.*, c.name AS category_name, c.code_prefix,
                       (SELECT image_url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.is_primary DESC, pi.sort_order ASC LIMIT 1) AS primary_image
                FROM products p
                INNER JOIN categories c ON c.id = p.category_id
                WHERE {$whereSql}
                ORDER BY p.id DESC
                LIMIT {$perPage} OFFSET {$offset}";

        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $rows = self::attachRelations($pdo, $stmt->fetchAll(), true);

        Response::success($rows, 'Admin products fetched', 200, [
            'total'       => $total,
            'page'        => $page,
            'limit'       => $perPage,
            'total_pages' => (int)ceil($total / $perPage),
        ]);
    }

    public static function adminCreate(): void
    {
        Security::verifyCsrf();
        $admin = AuthMiddleware::requireAdmin();

        $input = str_contains($_SERVER['CONTENT_TYPE'] ?? '', 'application/json')
            ? Validator::getJsonBody()
            : $_POST;

        $categoryId        = (int)($input['category_id'] ?? 0);
        $name              = Validator::cleanString($input['name'] ?? '', 200);
        $customCode        = Validator::cleanString($input['product_code'] ?? '', 32);
        $description       = Validator::cleanString($input['description'] ?? '', 5000);
        $material          = Validator::cleanString($input['material'] ?? '', 160);
        $finish            = Validator::cleanString($input['finish'] ?? '', 160);
        $designDetails     = Validator::cleanString($input['design_details'] ?? '', 2000);
        $sizeInfo          = Validator::cleanString($input['size_info'] ?? '', 255);
        $purchasePrice     = max(0, (float)($input['purchase_price'] ?? 0));
        $sellingPrice      = (float)($input['selling_price'] ?? 0);
        $originalPrice     = isset($input['original_price']) && $input['original_price'] !== '' ? (float)$input['original_price'] : null;
        $stockQty          = max(0, (int)($input['stock_quantity'] ?? 0));
        $lowStockThreshold = max(0, (int)($input['low_stock_threshold'] ?? 5));
        $isNewArrival      = !empty($input['is_new_arrival']) ? 1 : 0;
        $isBestSeller      = !empty($input['is_best_seller']) ? 1 : 0;
        $isFeatured        = !empty($input['is_featured']) ? 1 : 0;
        $isTrending        = !empty($input['is_trending']) ? 1 : 0;
        $isActive          = isset($input['is_active']) ? ((int)$input['is_active'] ? 1 : 0) : 1;

        if ($categoryId <= 0 || $name === '' || $sellingPrice <= 0) {
            Response::error('Category, product name, and positive selling price are required.', 422);
        }

        if ($originalPrice !== null && $originalPrice > $sellingPrice) {
            $calcDiscount    = round((($originalPrice - $sellingPrice) / $originalPrice) * 100, 2);
            $discountPercent = round($calcDiscount) >= 1 ? $calcDiscount : 0.0;
        } else {
            $originalPrice   = null;
            $discountPercent = 0.0;
        }

        // Parse variants (e.g., Bangle sizes JSON array)
        $variants = [];
        if (!empty($input['variants'])) {
            $decoded = is_string($input['variants']) ? json_decode($input['variants'], true) : $input['variants'];
            if (is_array($decoded)) {
                $variants = $decoded;
            }
        }
        if (!empty($variants)) {
            $variantSum = 0;
            foreach ($variants as $v) {
                $variantSum += max(0, (int)($v['stock_quantity'] ?? 0));
            }
            if ($variantSum > 0) {
                $stockQty = $variantSum;
            }
        }

        $pdo = Database::getConnection();
        $pdo->beginTransaction();

        try {
            // Concurrency-safe code allocation (or custom override validation)
            $productCode = ProductCodeService::allocateCode($pdo, $categoryId, $customCode !== '' ? $customCode : null);
            $slug        = Validator::slugify($name . '-' . $productCode);

            $ins = $pdo->prepare(
                'INSERT INTO products
                 (category_id, product_code, name, slug, description, material, finish, design_details, size_info,
                  purchase_price, selling_price, original_price, discount_percent, stock_quantity, low_stock_threshold,
                  is_new_arrival, is_best_seller, is_featured, is_trending, is_active)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
            );
            $ins->execute([
                $categoryId, $productCode, $name, $slug, $description, $material, $finish, $designDetails, $sizeInfo,
                $purchasePrice, $sellingPrice, $originalPrice, $discountPercent, $stockQty, $lowStockThreshold,
                $isNewArrival, $isBestSeller, $isFeatured, $isTrending, $isActive,
            ]);
            $productId = (int)$pdo->lastInsertId();

            // Variants
            if (!empty($variants)) {
                $vStmt = $pdo->prepare(
                    'INSERT INTO product_variants (product_id, variant_type, variant_value, additional_price, stock_quantity, is_active)
                     VALUES (?, ?, ?, ?, ?, 1)'
                );
                foreach ($variants as $v) {
                    $val = Validator::cleanString($v['variant_value'] ?? '', 60);
                    if ($val === '') {
                        continue;
                    }
                    $vStmt->execute([
                        $productId,
                        Validator::cleanString($v['variant_type'] ?? 'Size', 60) ?: 'Size',
                        $val,
                        (float)($v['additional_price'] ?? 0),
                        max(0, (int)($v['stock_quantity'] ?? 0)),
                    ]);
                }
            }

            // Images upload (multiple)
            $uploadedUrls = [];
            if (!empty($_FILES['images'])) {
                $files = FileUpload::normalizeFilesArray($_FILES['images']);
                foreach ($files as $file) {
                    $uploadedUrls[] = FileUpload::uploadImage($file, 'products');
                }
            } elseif (!empty($_FILES['image']['name'])) {
                $uploadedUrls[] = FileUpload::uploadImage($_FILES['image'], 'products');
            }

            if (!empty($input['image_urls'])) {
                $extraUrls = is_string($input['image_urls']) ? json_decode($input['image_urls'], true) : $input['image_urls'];
                if (is_array($extraUrls)) {
                    foreach ($extraUrls as $u) {
                        $clean = Validator::cleanString((string)$u, 500);
                        if ($clean !== '') {
                            $uploadedUrls[] = $clean;
                        }
                    }
                }
            }

            $imgStmt = $pdo->prepare(
                'INSERT INTO product_images (product_id, image_url, alt_text, is_primary, sort_order) VALUES (?, ?, ?, ?, ?)'
            );
            foreach ($uploadedUrls as $idx => $url) {
                $imgStmt->execute([$productId, $url, $name, $idx === 0 ? 1 : 0, $idx + 1]);
            }

            // Initial inventory log
            if ($stockQty > 0) {
                $pdo->prepare(
                    'INSERT INTO inventory_transactions
                     (product_id, change_type, quantity_change, previous_stock, new_stock, reference_type, notes, created_by_admin_id)
                     VALUES (?, "addition", ?, 0, ?, "product_create", "Initial product stock", ?)'
                )->execute([$productId, $stockQty, $stockQty, (int)$admin['id']]);
            }

            $pdo->commit();
            Response::success([
                'id'           => $productId,
                'product_code' => $productCode,
            ], "Product {$productCode} created successfully.", 201);
        } catch (Throwable $e) {
            $pdo->rollBack();
            Response::error($e->getMessage(), 400);
        }
    }

    public static function adminUpdate(int $id): void
    {
        Security::verifyCsrf();
        AuthMiddleware::requireAdmin();

        $pdo  = Database::getConnection();
        $stmt = $pdo->prepare('SELECT * FROM products WHERE id = ? AND is_deleted = 0 LIMIT 1');
        $stmt->execute([$id]);
        $existing = $stmt->fetch();

        if (!$existing) {
            Response::error('Product not found.', 404);
        }

        $input = str_contains($_SERVER['CONTENT_TYPE'] ?? '', 'application/json')
            ? Validator::getJsonBody()
            : $_POST;

        $categoryId        = isset($input['category_id']) ? (int)$input['category_id'] : (int)$existing['category_id'];
        $name              = Validator::cleanString($input['name'] ?? $existing['name'], 200);
        $productCode       = strtoupper(Validator::cleanString($input['product_code'] ?? $existing['product_code'], 32));
        $description       = Validator::cleanString($input['description'] ?? ($existing['description'] ?? ''), 5000);
        $material          = Validator::cleanString($input['material'] ?? ($existing['material'] ?? ''), 160);
        $finish            = Validator::cleanString($input['finish'] ?? ($existing['finish'] ?? ''), 160);
        $designDetails     = Validator::cleanString($input['design_details'] ?? ($existing['design_details'] ?? ''), 2000);
        $sizeInfo          = Validator::cleanString($input['size_info'] ?? ($existing['size_info'] ?? ''), 255);
        $purchasePrice     = isset($input['purchase_price']) ? max(0, (float)$input['purchase_price']) : (float)$existing['purchase_price'];
        $sellingPrice      = isset($input['selling_price']) ? (float)$input['selling_price'] : (float)$existing['selling_price'];
        $originalPrice     = array_key_exists('original_price', $input)
            ? ($input['original_price'] !== '' && $input['original_price'] !== null ? (float)$input['original_price'] : null)
            : ($existing['original_price'] !== null ? (float)$existing['original_price'] : null);
        $stockQty          = isset($input['stock_quantity']) ? max(0, (int)$input['stock_quantity']) : (int)$existing['stock_quantity'];
        $lowStockThreshold = isset($input['low_stock_threshold']) ? max(0, (int)$input['low_stock_threshold']) : (int)$existing['low_stock_threshold'];
        $isNewArrival      = array_key_exists('is_new_arrival', $input) ? (!empty($input['is_new_arrival']) ? 1 : 0) : (int)$existing['is_new_arrival'];
        $isBestSeller      = array_key_exists('is_best_seller', $input) ? (!empty($input['is_best_seller']) ? 1 : 0) : (int)$existing['is_best_seller'];
        $isFeatured        = array_key_exists('is_featured', $input) ? (!empty($input['is_featured']) ? 1 : 0) : (int)$existing['is_featured'];
        $isTrending        = array_key_exists('is_trending', $input) ? (!empty($input['is_trending']) ? 1 : 0) : (int)$existing['is_trending'];
        $isActive          = array_key_exists('is_active', $input) ? (!empty($input['is_active']) ? 1 : 0) : (int)$existing['is_active'];

        if ($name === '' || $sellingPrice <= 0) {
            Response::error('Product name and positive selling price are required.', 422);
        }

        if ($productCode !== $existing['product_code']) {
            $dup = $pdo->prepare('SELECT id FROM products WHERE product_code = ? AND id != ? LIMIT 1');
            $dup->execute([$productCode, $id]);
            if ($dup->fetch()) {
                Response::error("Product code '{$productCode}' is already taken.", 409);
            }
        }

        if ($originalPrice !== null && $originalPrice > $sellingPrice) {
            $calcDiscount    = round((($originalPrice - $sellingPrice) / $originalPrice) * 100, 2);
            $discountPercent = round($calcDiscount) >= 1 ? $calcDiscount : 0.0;
        } else {
            $originalPrice   = null;
            $discountPercent = 0.0;
        }

        $pdo->beginTransaction();
        try {
            // Optional variants replacement
            if (array_key_exists('variants', $input)) {
                $decoded = is_string($input['variants']) ? json_decode($input['variants'], true) : $input['variants'];
                if (is_array($decoded)) {
                    $pdo->prepare('DELETE FROM product_variants WHERE product_id = ?')->execute([$id]);
                    $vStmt = $pdo->prepare(
                        'INSERT INTO product_variants (product_id, variant_type, variant_value, additional_price, stock_quantity, is_active)
                         VALUES (?, ?, ?, ?, ?, 1)'
                    );
                    $variantSum = 0;
                    foreach ($decoded as $v) {
                        $val = Validator::cleanString($v['variant_value'] ?? '', 60);
                        if ($val === '') {
                            continue;
                        }
                        $vQty = max(0, (int)($v['stock_quantity'] ?? 0));
                        $variantSum += $vQty;
                        $vStmt->execute([
                            $id,
                            Validator::cleanString($v['variant_type'] ?? 'Size', 60) ?: 'Size',
                            $val,
                            (float)($v['additional_price'] ?? 0),
                            $vQty,
                        ]);
                    }
                    if (!empty($decoded)) {
                        $stockQty = $variantSum;
                    }
                }
            }

            $slug = Validator::slugify($name . '-' . $productCode);
            $upd  = $pdo->prepare(
                'UPDATE products SET
                 category_id = ?, product_code = ?, name = ?, slug = ?, description = ?, material = ?, finish = ?,
                 design_details = ?, size_info = ?, purchase_price = ?, selling_price = ?, original_price = ?,
                 discount_percent = ?, stock_quantity = ?, low_stock_threshold = ?, is_new_arrival = ?,
                 is_best_seller = ?, is_featured = ?, is_trending = ?, is_active = ?
                 WHERE id = ?'
            );
            $upd->execute([
                $categoryId, $productCode, $name, $slug, $description, $material, $finish,
                $designDetails, $sizeInfo, $purchasePrice, $sellingPrice, $originalPrice,
                $discountPercent, $stockQty, $lowStockThreshold, $isNewArrival,
                $isBestSeller, $isFeatured, $isTrending, $isActive, $id,
            ]);

            // Handle image removals if requested
            if (!empty($input['remove_image_ids'])) {
                $rmIds = is_string($input['remove_image_ids']) ? json_decode($input['remove_image_ids'], true) : $input['remove_image_ids'];
                if (is_array($rmIds) && !empty($rmIds)) {
                    $placeholders = implode(',', array_fill(0, count($rmIds), '?'));
                    $selImg = $pdo->prepare("SELECT id, image_url FROM product_images WHERE product_id = ? AND id IN ({$placeholders})");
                    $selImg->execute(array_merge([$id], array_map('intval', $rmIds)));
                    foreach ($selImg->fetchAll() as $imgRow) {
                        FileUpload::deleteLocalUpload($imgRow['image_url']);
                    }
                    $delImg = $pdo->prepare("DELETE FROM product_images WHERE product_id = ? AND id IN ({$placeholders})");
                    $delImg->execute(array_merge([$id], array_map('intval', $rmIds)));
                }
            }

            // Append newly uploaded images
            if (!empty($_FILES['images'])) {
                $files = FileUpload::normalizeFilesArray($_FILES['images']);
                $hasPrimary = (bool)$pdo->query("SELECT 1 FROM product_images WHERE product_id = {$id} AND is_primary = 1 LIMIT 1")->fetchColumn();
                $imgStmt = $pdo->prepare(
                    'INSERT INTO product_images (product_id, image_url, alt_text, is_primary, sort_order) VALUES (?, ?, ?, ?, ?)'
                );
                foreach ($files as $idx => $file) {
                    $url = FileUpload::uploadImage($file, 'products');
                    $imgStmt->execute([$id, $url, $name, (!$hasPrimary && $idx === 0) ? 1 : 0, 10 + $idx]);
                }
            }

            $pdo->commit();
            Response::success(null, 'Product updated successfully.');
        } catch (Throwable $e) {
            $pdo->rollBack();
            Response::error('Failed to update product: ' . $e->getMessage(), 400);
        }
    }

    public static function adminToggle(int $id): void
    {
        Security::verifyCsrf();
        AuthMiddleware::requireAdmin();

        $pdo  = Database::getConnection();
        $stmt = $pdo->prepare('SELECT is_active FROM products WHERE id = ? AND is_deleted = 0 LIMIT 1');
        $stmt->execute([$id]);
        $row = $stmt->fetch();
        if (!$row) {
            Response::error('Product not found.', 404);
        }
        $next = ((int)$row['is_active'] === 1) ? 0 : 1;
        $pdo->prepare('UPDATE products SET is_active = ? WHERE id = ?')->execute([$next, $id]);

        Response::success(['is_active' => $next], $next ? 'Product activated.' : 'Product deactivated.');
    }

    public static function adminDelete(int $id): void
    {
        Security::verifyCsrf();
        AuthMiddleware::requireAdmin();

        $pdo = Database::getConnection();
        // Soft-delete preserves product_code in DB so deleted product codes are NEVER reused!
        $stmt = $pdo->prepare('UPDATE products SET is_deleted = 1, is_active = 0 WHERE id = ? AND is_deleted = 0');
        $stmt->execute([$id]);
        if ($stmt->rowCount() === 0) {
            Response::error('Product not found.', 404);
        }
        Response::success(null, 'Product deleted safely (product code remains permanently retired).');
    }

    private static function attachRelations(PDO $pdo, array $products, bool $includeAdminFields): array
    {
        if (empty($products)) {
            return [];
        }

        $ids = array_map(static fn(array $p): int => (int)$p['id'], $products);
        $ph  = implode(',', array_fill(0, count($ids), '?'));

        $imgStmt = $pdo->prepare(
            "SELECT id, product_id, image_url, alt_text, is_primary, sort_order
             FROM product_images WHERE product_id IN ({$ph})
             ORDER BY is_primary DESC, sort_order ASC, id ASC"
        );
        $imgStmt->execute($ids);
        $imagesByProduct = [];
        foreach ($imgStmt->fetchAll() as $img) {
            $imagesByProduct[(int)$img['product_id']][] = $img;
        }

        $varStmt = $pdo->prepare(
            "SELECT id, product_id, variant_type, variant_value, additional_price, stock_quantity, is_active
             FROM product_variants WHERE product_id IN ({$ph}) AND is_active = 1
             ORDER BY id ASC"
        );
        $varStmt->execute($ids);
        $variantsByProduct = [];
        foreach ($varStmt->fetchAll() as $v) {
            $variantsByProduct[(int)$v['product_id']][] = $v;
        }

        foreach ($products as &$p) {
            $pid             = (int)$p['id'];
            $p['images']     = $imagesByProduct[$pid] ?? [];
            $p['variants']   = $variantsByProduct[$pid] ?? [];
            $p['primary_image'] = $p['primary_image'] ?? ($p['images'][0]['image_url'] ?? null);
            $p['selling_price']  = (float)$p['selling_price'];
            $p['original_price'] = $p['original_price'] !== null ? (float)$p['original_price'] : null;
            $p['discount_percent'] = (float)$p['discount_percent'];
            $p['stock_quantity']   = (int)$p['stock_quantity'];
            if ($includeAdminFields && isset($p['purchase_price'])) {
                $p['purchase_price'] = (float)$p['purchase_price'];
            }
        }
        return $products;
    }
}
