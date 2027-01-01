<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../utils/Response.php';
require_once __DIR__ . '/../utils/Validator.php';
require_once __DIR__ . '/../utils/Security.php';
require_once __DIR__ . '/../utils/FileUpload.php';
require_once __DIR__ . '/../middleware/AuthMiddleware.php';

final class CategoryController
{
    public static function publicList(): void
    {
        $pdo = Database::getConnection();
        $sql = "SELECT c.id, c.name, c.slug, c.code_prefix, c.description, c.image_url, c.sort_order,
                       COUNT(CASE WHEN p.is_active = 1 AND p.is_deleted = 0 THEN 1 END) AS product_count
                FROM categories c
                LEFT JOIN products p ON p.category_id = c.id
                WHERE c.is_active = 1
                GROUP BY c.id
                ORDER BY c.sort_order ASC, c.id ASC";
        $categories = $pdo->query($sql)->fetchAll();
        Response::success($categories);
    }

    public static function adminList(): void
    {
        AuthMiddleware::requireAdmin();
        $pdo = Database::getConnection();
        $sql = "SELECT c.*,
                       COUNT(CASE WHEN p.is_deleted = 0 THEN 1 END) AS total_products,
                       COUNT(CASE WHEN p.is_active = 1 AND p.is_deleted = 0 THEN 1 END) AS active_products,
                       COALESCE(s.last_number, 100) AS last_code_number
                FROM categories c
                LEFT JOIN products p ON p.category_id = c.id
                LEFT JOIN product_code_sequences s ON s.category_id = c.id
                GROUP BY c.id
                ORDER BY c.sort_order ASC, c.id ASC";
        $categories = $pdo->query($sql)->fetchAll();
        Response::success($categories);
    }

    public static function adminCreate(): void
    {
        Security::verifyCsrf();
        AuthMiddleware::requireAdmin();

        $name        = Validator::cleanString($_POST['name'] ?? '', 120);
        $prefix      = strtoupper(preg_replace('/[^A-Za-z]/', '', (string)($_POST['code_prefix'] ?? '')) ?? '');
        $description = Validator::cleanString($_POST['description'] ?? '', 1000);
        $sortOrder   = (int)($_POST['sort_order'] ?? 0);
        $isActive    = isset($_POST['is_active']) ? (int)$_POST['is_active'] : 1;

        if ($name === '') {
            Response::error('Category name is required.', 422);
        }
        if (strlen($prefix) < 2 || strlen($prefix) > 6) {
            $prefix = strtoupper(substr(preg_replace('/[^A-Za-z]/', '', $name), 0, 2) ?: 'PR');
        }

        $slug = Validator::slugify($name);
        $pdo  = Database::getConnection();

        $chk = $pdo->prepare('SELECT id FROM categories WHERE slug = ? OR code_prefix = ? LIMIT 1');
        $chk->execute([$slug, $prefix]);
        if ($chk->fetch()) {
            Response::error('A category with this name or code prefix already exists.', 409);
        }

        $imageUrl = Validator::cleanString($_POST['image_url'] ?? '', 500);
        if (!empty($_FILES['image']['name'])) {
            try {
                $imageUrl = FileUpload::uploadImage($_FILES['image'], 'categories');
            } catch (RuntimeException $e) {
                Response::error($e->getMessage(), 422);
            }
        }

        $pdo->beginTransaction();
        try {
            $stmt = $pdo->prepare(
                'INSERT INTO categories (name, slug, code_prefix, description, image_url, sort_order, is_active)
                 VALUES (?, ?, ?, ?, ?, ?, ?)'
            );
            $stmt->execute([$name, $slug, $prefix, $description, $imageUrl ?: null, $sortOrder, $isActive ? 1 : 0]);
            $catId = (int)$pdo->lastInsertId();

            $pdo->prepare('INSERT INTO product_code_sequences (category_id, prefix, last_number) VALUES (?, ?, 100)')
                ->execute([$catId, $prefix]);

            $pdo->commit();
            Response::success(['id' => $catId, 'code_prefix' => $prefix], 'Category created successfully.', 201);
        } catch (Throwable $e) {
            $pdo->rollBack();
            Response::error('Failed to create category: ' . $e->getMessage(), 500);
        }
    }

    public static function adminUpdate(int $id): void
    {
        Security::verifyCsrf();
        AuthMiddleware::requireAdmin();

        $pdo  = Database::getConnection();
        $stmt = $pdo->prepare('SELECT * FROM categories WHERE id = ? LIMIT 1');
        $stmt->execute([$id]);
        $existing = $stmt->fetch();
        if (!$existing) {
            Response::error('Category not found.', 404);
        }

        // Support both multipart/form-data (POST) and JSON (PUT)
        $isJson = str_contains($_SERVER['CONTENT_TYPE'] ?? '', 'application/json');
        $input  = $isJson ? Validator::getJsonBody() : $_POST;

        $name        = Validator::cleanString($input['name'] ?? $existing['name'], 120);
        $description = Validator::cleanString($input['description'] ?? ($existing['description'] ?? ''), 1000);
        $sortOrder   = isset($input['sort_order']) ? (int)$input['sort_order'] : (int)$existing['sort_order'];
        $isActive    = isset($input['is_active']) ? ((int)$input['is_active'] ? 1 : 0) : (int)$existing['is_active'];
        $prefix      = strtoupper(preg_replace('/[^A-Za-z]/', '', (string)($input['code_prefix'] ?? $existing['code_prefix'])) ?? $existing['code_prefix']);

        if ($name === '') {
            Response::error('Category name is required.', 422);
        }

        $slug = Validator::slugify($name);
        $dup  = $pdo->prepare('SELECT id FROM categories WHERE (slug = ? OR code_prefix = ?) AND id != ? LIMIT 1');
        $dup->execute([$slug, $prefix, $id]);
        if ($dup->fetch()) {
            Response::error('Another category already uses this name or code prefix.', 409);
        }

        $imageUrl = $existing['image_url'];
        if (!empty($input['image_url'])) {
            $imageUrl = Validator::cleanString($input['image_url'], 500);
        }
        if (!empty($_FILES['image']['name'])) {
            try {
                $imageUrl = FileUpload::uploadImage($_FILES['image'], 'categories');
            } catch (RuntimeException $e) {
                Response::error($e->getMessage(), 422);
            }
        }

        $pdo->beginTransaction();
        try {
            $upd = $pdo->prepare(
                'UPDATE categories SET name = ?, slug = ?, code_prefix = ?, description = ?, image_url = ?, sort_order = ?, is_active = ? WHERE id = ?'
            );
            $upd->execute([$name, $slug, $prefix, $description, $imageUrl, $sortOrder, $isActive, $id]);

            $pdo->prepare('UPDATE product_code_sequences SET prefix = ? WHERE category_id = ?')->execute([$prefix, $id]);
            $pdo->commit();

            Response::success(null, 'Category updated successfully.');
        } catch (Throwable $e) {
            $pdo->rollBack();
            Response::error('Failed to update category: ' . $e->getMessage(), 500);
        }
    }

    public static function adminToggle(int $id): void
    {
        Security::verifyCsrf();
        AuthMiddleware::requireAdmin();

        $pdo  = Database::getConnection();
        $stmt = $pdo->prepare('SELECT is_active FROM categories WHERE id = ? LIMIT 1');
        $stmt->execute([$id]);
        $cat = $stmt->fetch();
        if (!$cat) {
            Response::error('Category not found.', 404);
        }

        $newState = ((int)$cat['is_active'] === 1) ? 0 : 1;
        $pdo->prepare('UPDATE categories SET is_active = ? WHERE id = ?')->execute([$newState, $id]);

        Response::success(['is_active' => $newState], $newState ? 'Category activated.' : 'Category deactivated.');
    }

    public static function adminDelete(int $id): void
    {
        Security::verifyCsrf();
        AuthMiddleware::requireAdmin();

        $pdo = Database::getConnection();
        $chk = $pdo->prepare('SELECT COUNT(*) FROM products WHERE category_id = ? AND is_deleted = 0');
        $chk->execute([$id]);
        if ((int)$chk->fetchColumn() > 0) {
            Response::error('Cannot delete a category that still has active products. Deactivate it or reassign its products first.', 409);
        }

        $delCheck = $pdo->prepare('SELECT COUNT(*) FROM products WHERE category_id = ?');
        $delCheck->execute([$id]);
        if ((int)$delCheck->fetchColumn() > 0) {
            // Preserve foreign key integrity with soft-deleted products by deactivating
            $pdo->prepare('UPDATE categories SET is_active = 0 WHERE id = ?')->execute([$id]);
            Response::success(null, 'Category has historical deleted products so it has been deactivated instead.');
        }

        $pdo->prepare('DELETE FROM categories WHERE id = ?')->execute([$id]);
        Response::success(null, 'Category deleted successfully.');
    }
}
