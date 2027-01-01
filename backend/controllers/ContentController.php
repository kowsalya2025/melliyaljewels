<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../utils/Response.php';
require_once __DIR__ . '/../utils/Validator.php';
require_once __DIR__ . '/../utils/Security.php';
require_once __DIR__ . '/../utils/FileUpload.php';
require_once __DIR__ . '/../middleware/AuthMiddleware.php';

final class ContentController
{
    private static function normalizeLegacyBrandSettings(array $settings): array
    {
        if (($settings['instagram_handle'] ?? '') === '@melliyalboutique') {
            $settings['instagram_handle'] = '@melliyaal.boutique';
        }
        if (($settings['instagram_url'] ?? '') === 'https://instagram.com/melliyalboutique') {
            $settings['instagram_url'] = 'https://instagram.com/melliyaal.boutique';
        }
        if (($settings['business_name'] ?? '') === 'MelliYal Boutique') {
            $settings['business_name'] = 'MelliYaal Boutique';
        }
        if (($settings['business_name_tamil'] ?? '') === 'மெல்லியல் Boutique') {
            $settings['business_name_tamil'] = 'மெல்லியாழ்';
        }
        return $settings;
    }

    public static function publicConfig(): void
    {
        $pdo = Database::getConnection();

        $settingsRows = $pdo->query('SELECT setting_key, setting_value FROM site_settings')->fetchAll();
        $settings     = [];
        foreach ($settingsRows as $r) {
            $settings[$r['setting_key']] = $r['setting_value'];
        }
        // Never leak gateway secret keys to storefront
        unset($settings['payment_gateway_key']);
        $settings = self::normalizeLegacyBrandSettings($settings);

        $banners = $pdo->query(
            'SELECT id, title, subtitle, badge_text, cta_text, cta_link, image_url, placement, sort_order
             FROM banners WHERE is_active = 1 ORDER BY sort_order ASC, id ASC'
        )->fetchAll();

        $testimonials = $pdo->query(
            'SELECT id, customer_name, location, rating, comment, created_at
             FROM customer_reviews
             WHERE is_featured_testimonial = 1 AND is_approved = 1
             ORDER BY id DESC LIMIT 8'
        )->fetchAll();

        Response::success([
            'settings'     => $settings,
            'banners'      => $banners,
            'testimonials' => $testimonials,
        ]);
    }

    public static function subscribeNewsletter(): void
    {
        Security::verifyCsrf();
        $data  = Validator::getJsonBody();
        $email = strtolower(Validator::cleanString($data['email'] ?? '', 160));

        if (!Validator::isValidEmail($email)) {
            Response::error('Please enter a valid email address.', 422);
        }

        $pdo = Database::getConnection();
        $pdo->prepare('INSERT INTO newsletter_subscribers (email, is_active) VALUES (?, 1) ON DUPLICATE KEY UPDATE is_active = 1')
            ->execute([$email]);

        Response::success(null, 'Thank you for joining the MelliYaal Boutique circle!');
    }

    public static function submitContact(): void
    {
        Security::verifyCsrf();
        $data    = Validator::getJsonBody();
        $name    = Validator::cleanString($data['name'] ?? '', 120);
        $email   = strtolower(Validator::cleanString($data['email'] ?? '', 160));
        $mobile  = preg_replace('/\D+/', '', (string)($data['mobile'] ?? '')) ?? '';
        $subject = Validator::cleanString($data['subject'] ?? 'Boutique Inquiry', 200);
        $message = Validator::cleanString($data['message'] ?? '', 3000);

        if ($name === '' || !Validator::isValidEmail($email) || $message === '') {
            Response::error('Name, valid email, and message are required.', 422);
        }

        $pdo = Database::getConnection();
        $pdo->prepare('INSERT INTO contact_messages (name, email, mobile, subject, message) VALUES (?, ?, ?, ?, ?)')
            ->execute([$name, $email, $mobile ?: null, $subject, $message]);

        Response::success(null, 'Your message has been received. Our boutique team will respond shortly!', 201);
    }

    // ==================== ADMIN CONTENT MANAGEMENT ====================

    public static function adminGetSettings(): void
    {
        AuthMiddleware::requireAdmin();
        $pdo  = Database::getConnection();
        $rows = $pdo->query('SELECT setting_key, setting_value, setting_group FROM site_settings')->fetchAll();
        $map  = [];
        foreach ($rows as $r) {
            $map[$r['setting_key']] = $r['setting_value'];
        }
        $map          = self::normalizeLegacyBrandSettings($map);
        $banners      = $pdo->query('SELECT * FROM banners ORDER BY sort_order ASC, id ASC')->fetchAll();
        $testimonials = $pdo->query('SELECT * FROM customer_reviews ORDER BY id DESC LIMIT 30')->fetchAll();
        $messages     = $pdo->query('SELECT * FROM contact_messages ORDER BY id DESC LIMIT 30')->fetchAll();

        Response::success([
            'settings'     => $map,
            'banners'      => $banners,
            'testimonials' => $testimonials,
            'messages'     => $messages,
        ]);
    }

    public static function adminUpdateSettings(): void
    {
        Security::verifyCsrf();
        AuthMiddleware::requireAdmin();
        $data = Validator::getJsonBody();

        if (empty($data) || !is_array($data)) {
            Response::error('Settings payload required.', 422);
        }

        $pdo  = Database::getConnection();
        $stmt = $pdo->prepare(
            'INSERT INTO site_settings (setting_key, setting_value, setting_group)
             VALUES (?, ?, "general")
             ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)'
        );

        foreach ($data as $key => $val) {
            $cleanKey = preg_replace('/[^a-z0-9_]/i', '', (string)$key);
            if ($cleanKey === '') {
                continue;
            }
            $stmt->execute([$cleanKey, Validator::cleanString((string)$val, 5000)]);
        }

        Response::success(null, 'Website settings saved successfully.');
    }

    public static function adminSaveBanner(): void
    {
        Security::verifyCsrf();
        AuthMiddleware::requireAdmin();

        $isJson = str_contains($_SERVER['CONTENT_TYPE'] ?? '', 'application/json');
        $input  = $isJson ? Validator::getJsonBody() : $_POST;

        $id        = !empty($input['id']) ? (int)$input['id'] : null;
        $title     = Validator::cleanString($input['title'] ?? '', 200);
        $subtitle  = Validator::cleanString($input['subtitle'] ?? '', 300);
        $badgeText = Validator::cleanString($input['badge_text'] ?? '', 80);
        $ctaText   = Validator::cleanString($input['cta_text'] ?? 'Shop Now', 60);
        $ctaLink   = Validator::cleanString($input['cta_link'] ?? '/shop', 255);
        $placement = in_array($input['placement'] ?? 'hero', ['hero', 'promo', 'collection'], true) ? $input['placement'] : 'hero';
        $sortOrder = (int)($input['sort_order'] ?? 0);
        $isActive  = isset($input['is_active']) ? ((int)$input['is_active'] ? 1 : 0) : 1;

        if ($title === '') {
            Response::error('Banner title is required.', 422);
        }

        $imageUrl = Validator::cleanString($input['image_url'] ?? '', 500);
        if (!empty($_FILES['image']['name'])) {
            try {
                $imageUrl = FileUpload::uploadImage($_FILES['image'], 'banners');
            } catch (RuntimeException $e) {
                Response::error($e->getMessage(), 422);
            }
        }

        $pdo = Database::getConnection();
        if ($id) {
            if ($imageUrl === '') {
                $old = $pdo->prepare('SELECT image_url FROM banners WHERE id = ? LIMIT 1');
                $old->execute([$id]);
                $imageUrl = (string)$old->fetchColumn();
            }
            $pdo->prepare(
                'UPDATE banners SET title = ?, subtitle = ?, badge_text = ?, cta_text = ?, cta_link = ?, image_url = ?, placement = ?, sort_order = ?, is_active = ? WHERE id = ?'
            )->execute([$title, $subtitle, $badgeText, $ctaText, $ctaLink, $imageUrl, $placement, $sortOrder, $isActive, $id]);
            Response::success(null, 'Banner updated successfully.');
        } else {
            if ($imageUrl === '') {
                $imageUrl = '/uploads/banners/hero-main.png';
            }
            $pdo->prepare(
                'INSERT INTO banners (title, subtitle, badge_text, cta_text, cta_link, image_url, placement, sort_order, is_active)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
            )->execute([$title, $subtitle, $badgeText, $ctaText, $ctaLink, $imageUrl, $placement, $sortOrder, $isActive]);
            Response::success(['id' => (int)$pdo->lastInsertId()], 'Banner created successfully.', 201);
        }
    }

    public static function adminDeleteBanner(int $id): void
    {
        Security::verifyCsrf();
        AuthMiddleware::requireAdmin();
        $pdo = Database::getConnection();
        $pdo->prepare('DELETE FROM banners WHERE id = ?')->execute([$id]);
        Response::success(null, 'Banner deleted.');
    }

    public static function adminSaveTestimonial(): void
    {
        Security::verifyCsrf();
        AuthMiddleware::requireAdmin();
        $data = Validator::getJsonBody();

        $name     = Validator::cleanString($data['customer_name'] ?? '', 120);
        $location = Validator::cleanString($data['location'] ?? 'Namakkal, Tamil Nadu', 120);
        $rating   = max(1, min(5, (int)($data['rating'] ?? 5)));
        $comment  = Validator::cleanString($data['comment'] ?? '', 1000);

        if ($name === '' || $comment === '') {
            Response::error('Customer name and testimonial comment are required.', 422);
        }

        $pdo = Database::getConnection();
        $pdo->prepare(
            'INSERT INTO customer_reviews (customer_name, location, rating, comment, is_featured_testimonial, is_approved)
             VALUES (?, ?, ?, ?, 1, 1)'
        )->execute([$name, $location, $rating, $comment]);

        Response::success(['id' => (int)$pdo->lastInsertId()], 'Testimonial added.', 201);
    }

    public static function adminDeleteTestimonial(int $id): void
    {
        Security::verifyCsrf();
        AuthMiddleware::requireAdmin();
        $pdo = Database::getConnection();
        $pdo->prepare('DELETE FROM customer_reviews WHERE id = ?')->execute([$id]);
        Response::success(null, 'Testimonial deleted.');
    }
}
