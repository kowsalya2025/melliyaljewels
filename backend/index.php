<?php
declare(strict_types=1);

/**
 * MelliYaal Boutique - Central PHP 8+ REST API Router
 * Supports both Apache (XAMPP) and PHP built-in server (php -S 127.0.0.1:8000 index.php).
 */

$requestUri = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';

// Serve uploaded images safely when using PHP built-in dev server
if (PHP_SAPI === 'cli-server') {
    $uploadsMarker = strpos($requestUri, '/uploads/');
    if ($uploadsMarker !== false) {
        $relPath  = substr($requestUri, $uploadsMarker);
        $fullPath = realpath(__DIR__ . str_replace('/', DIRECTORY_SEPARATOR, $relPath));
        $baseDir  = realpath(__DIR__ . DIRECTORY_SEPARATOR . 'uploads');
        if ($fullPath && $baseDir && str_starts_with($fullPath, $baseDir) && is_file($fullPath)) {
            $mime = mime_content_type($fullPath) ?: 'application/octet-stream';
            header("Content-Type: {$mime}");
            header('Cache-Control: public, max-age=86400');
            readfile($fullPath);
            exit;
        }
        http_response_code(404);
        exit('File not found');
    }
}

require_once __DIR__ . '/config/env.php';
require_once __DIR__ . '/config/cors.php';
require_once __DIR__ . '/utils/Response.php';
require_once __DIR__ . '/utils/Security.php';

Env::load();
if (!Env::bool('APP_DEBUG', false)) {
    ini_set('display_errors', '0');
}
Cors::apply();
Security::startSession();

// Load controllers
require_once __DIR__ . '/controllers/AuthController.php';
require_once __DIR__ . '/controllers/CategoryController.php';
require_once __DIR__ . '/controllers/ProductController.php';
require_once __DIR__ . '/controllers/CartController.php';
require_once __DIR__ . '/controllers/WishlistController.php';
require_once __DIR__ . '/controllers/AddressController.php';
require_once __DIR__ . '/controllers/OrderController.php';
require_once __DIR__ . '/controllers/InventoryController.php';
require_once __DIR__ . '/controllers/CustomerAdminController.php';
require_once __DIR__ . '/controllers/OfferController.php';
require_once __DIR__ . '/controllers/ContentController.php';
require_once __DIR__ . '/controllers/DashboardController.php';
require_once __DIR__ . '/controllers/ReportController.php';

// Normalize route path starting from /api/... regardless of XAMPP subfolder
$apiPos = strpos($requestUri, '/api/');
if ($apiPos !== false) {
    $path = substr($requestUri, $apiPos);
} elseif (str_ends_with($requestUri, '/api')) {
    $path = '/api';
} else {
    $path = $requestUri;
}
$path   = rtrim($path, '/') ?: '/';
$method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');

try {
    // Health & Security
    if ($method === 'GET' && ($path === '/' || $path === '/api' || $path === '/api/health')) {
        Response::success(['status' => 'ok', 'brand' => 'MelliYaal Boutique'], 'MelliYaal Boutique API is running.');
    }
    if ($method === 'GET' && $path === '/api/csrf-token') {
        AuthController::csrf();
    }

    // ==================== AUTH ROUTES ====================
    if ($method === 'POST' && $path === '/api/admin/auth/login')       AuthController::adminLogin();
    if ($method === 'POST' && $path === '/api/admin/auth/logout')      AuthController::adminLogout();
    if ($method === 'GET'  && $path === '/api/admin/auth/me')          AuthController::adminMe();
    if ($method === 'POST' && $path === '/api/admin/auth/password')    AuthController::adminChangePassword();

    if ($method === 'POST' && $path === '/api/auth/register')          AuthController::customerRegister();
    if ($method === 'POST' && $path === '/api/auth/login')             AuthController::customerLogin();
    if ($method === 'POST' && $path === '/api/auth/logout')            AuthController::customerLogout();
    if ($method === 'GET'  && $path === '/api/auth/me')                AuthController::customerMe();
    if ($method === 'PUT'  && $path === '/api/auth/profile')           AuthController::customerUpdateProfile();
    if ($method === 'POST' && $path === '/api/auth/password')          AuthController::customerChangePassword();
    if ($method === 'POST' && $path === '/api/auth/forgot-password')   AuthController::customerForgotPassword();
    if ($method === 'POST' && $path === '/api/auth/reset-password')    AuthController::customerResetPassword();

    // ==================== PUBLIC STOREFRONT ROUTES ====================
    if ($method === 'GET'  && $path === '/api/site-config')            ContentController::publicConfig();
    if ($method === 'POST' && $path === '/api/newsletter')             ContentController::subscribeNewsletter();
    if ($method === 'POST' && $path === '/api/contact')                ContentController::submitContact();

    if ($method === 'GET'  && $path === '/api/categories')             CategoryController::publicList();
    if ($method === 'GET'  && $path === '/api/products')               ProductController::publicList();
    if ($method === 'GET'  && preg_match('#^/api/products/([^/]+)$#', $path, $m)) {
        ProductController::publicDetail($m[1]);
    }

    if ($method === 'GET'  && $path === '/api/offers')                 OfferController::publicOffers();
    if ($method === 'POST' && $path === '/api/coupons/validate')       OfferController::validateCoupon();

    // ==================== CART ROUTES ====================
    if ($method === 'GET'    && $path === '/api/cart')                 CartController::getCart();
    if ($method === 'POST'   && $path === '/api/cart')                 CartController::addItem();
    if ($method === 'PUT'    && preg_match('#^/api/cart/(\d+)$#', $path, $m)) {
        CartController::updateItem((int)$m[1]);
    }
    if ($method === 'DELETE' && preg_match('#^/api/cart/(\d+)$#', $path, $m)) {
        CartController::removeItem((int)$m[1]);
    }

    // ==================== CUSTOMER PROTECTED ROUTES ====================
    if ($method === 'GET'  && $path === '/api/wishlist')               WishlistController::list();
    if ($method === 'POST' && $path === '/api/wishlist/toggle')        WishlistController::toggle();

    if ($method === 'GET'    && $path === '/api/addresses')            AddressController::list();
    if ($method === 'POST'   && $path === '/api/addresses')            AddressController::create();
    if ($method === 'PUT'    && preg_match('#^/api/addresses/(\d+)$#', $path, $m)) {
        AddressController::update((int)$m[1]);
    }
    if ($method === 'DELETE' && preg_match('#^/api/addresses/(\d+)$#', $path, $m)) {
        AddressController::delete((int)$m[1]);
    }

    if ($method === 'POST' && $path === '/api/orders')                 OrderController::placeOrder();
    if ($method === 'GET'  && $path === '/api/orders/my')              OrderController::customerOrders();
    if ($method === 'GET'  && preg_match('#^/api/orders/my/(\d+)$#', $path, $m)) {
        OrderController::customerOrderDetail((int)$m[1]);
    }

    // ==================== ADMIN DASHBOARD & CRUD ROUTES ====================
    if ($method === 'GET' && $path === '/api/admin/dashboard')         DashboardController::overview();

    // Admin Categories
    if ($method === 'GET'    && $path === '/api/admin/categories')     CategoryController::adminList();
    if ($method === 'POST'   && $path === '/api/admin/categories')     CategoryController::adminCreate();
    if (in_array($method, ['POST', 'PUT'], true) && preg_match('#^/api/admin/categories/(\d+)$#', $path, $m)) {
        CategoryController::adminUpdate((int)$m[1]);
    }
    if ($method === 'PATCH'  && preg_match('#^/api/admin/categories/(\d+)/toggle$#', $path, $m)) {
        CategoryController::adminToggle((int)$m[1]);
    }
    if ($method === 'DELETE' && preg_match('#^/api/admin/categories/(\d+)$#', $path, $m)) {
        CategoryController::adminDelete((int)$m[1]);
    }

    // Admin Products & Auto Product Code Generator
    if ($method === 'GET'    && $path === '/api/admin/products/next-code') ProductController::adminNextCode();
    if ($method === 'GET'    && $path === '/api/admin/products')       ProductController::adminList();
    if ($method === 'POST'   && $path === '/api/admin/products')       ProductController::adminCreate();
    if (in_array($method, ['POST', 'PUT'], true) && preg_match('#^/api/admin/products/(\d+)$#', $path, $m)) {
        ProductController::adminUpdate((int)$m[1]);
    }
    if ($method === 'PATCH'  && preg_match('#^/api/admin/products/(\d+)/toggle$#', $path, $m)) {
        ProductController::adminToggle((int)$m[1]);
    }
    if ($method === 'DELETE' && preg_match('#^/api/admin/products/(\d+)$#', $path, $m)) {
        ProductController::adminDelete((int)$m[1]);
    }

    // Admin Inventory
    if ($method === 'GET'  && $path === '/api/admin/inventory')         InventoryController::overview();
    if ($method === 'GET'  && $path === '/api/admin/inventory/history') InventoryController::history();
    if ($method === 'POST' && $path === '/api/admin/inventory/adjust')  InventoryController::adjust();

    // Admin Orders
    if ($method === 'GET'  && $path === '/api/admin/orders')            OrderController::adminList();
    if ($method === 'GET'  && preg_match('#^/api/admin/orders/(\d+)$#', $path, $m)) {
        OrderController::adminDetail((int)$m[1]);
    }
    if ($method === 'PUT'  && preg_match('#^/api/admin/orders/(\d+)/status$#', $path, $m)) {
        OrderController::adminUpdateStatus((int)$m[1]);
    }

    // Admin Customers
    if ($method === 'GET'   && $path === '/api/admin/customers')        CustomerAdminController::list();
    if ($method === 'GET'   && preg_match('#^/api/admin/customers/(\d+)$#', $path, $m)) {
        CustomerAdminController::detail((int)$m[1]);
    }
    if ($method === 'PATCH' && preg_match('#^/api/admin/customers/(\d+)/toggle$#', $path, $m)) {
        CustomerAdminController::toggleStatus((int)$m[1]);
    }

    // Admin Offers / Coupons
    if ($method === 'GET'    && $path === '/api/admin/coupons')        OfferController::adminList();
    if ($method === 'POST'   && $path === '/api/admin/coupons')        OfferController::adminCreate();
    if ($method === 'PUT'    && preg_match('#^/api/admin/coupons/(\d+)$#', $path, $m)) {
        OfferController::adminUpdate((int)$m[1]);
    }
    if ($method === 'PATCH'  && preg_match('#^/api/admin/coupons/(\d+)/toggle$#', $path, $m)) {
        OfferController::adminToggle((int)$m[1]);
    }
    if ($method === 'DELETE' && preg_match('#^/api/admin/coupons/(\d+)$#', $path, $m)) {
        OfferController::adminDelete((int)$m[1]);
    }

    // Admin Content & Settings
    if ($method === 'GET'    && $path === '/api/admin/content')        ContentController::adminGetSettings();
    if ($method === 'PUT'    && $path === '/api/admin/settings')       ContentController::adminUpdateSettings();
    if ($method === 'POST'   && $path === '/api/admin/banners')        ContentController::adminSaveBanner();
    if ($method === 'DELETE' && preg_match('#^/api/admin/banners/(\d+)$#', $path, $m)) {
        ContentController::adminDeleteBanner((int)$m[1]);
    }
    if ($method === 'POST'   && $path === '/api/admin/testimonials')   ContentController::adminSaveTestimonial();
    if ($method === 'DELETE' && preg_match('#^/api/admin/testimonials/(\d+)$#', $path, $m)) {
        ContentController::adminDeleteTestimonial((int)$m[1]);
    }

    // Admin Reports
    if ($method === 'GET' && $path === '/api/admin/reports')           ReportController::generate();

    Response::error('API endpoint not found.', 404);
} catch (Throwable $e) {
    $debug = Env::bool('APP_DEBUG', false);
    Response::error(
        $debug ? ('Server error: ' . $e->getMessage()) : 'An unexpected server error occurred.',
        500
    );
}
