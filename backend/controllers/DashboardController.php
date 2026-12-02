<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../utils/Response.php';
require_once __DIR__ . '/../middleware/AuthMiddleware.php';

final class DashboardController
{
    public static function overview(): void
    {
        AuthMiddleware::requireAdmin();
        $pdo = Database::getConnection();

        $kpis = [
            'total_products'       => (int)$pdo->query('SELECT COUNT(*) FROM products WHERE is_deleted = 0')->fetchColumn(),
            'total_categories'     => (int)$pdo->query('SELECT COUNT(*) FROM categories WHERE is_active = 1')->fetchColumn(),
            'total_orders'         => (int)$pdo->query('SELECT COUNT(*) FROM orders')->fetchColumn(),
            'pending_orders'       => (int)$pdo->query("SELECT COUNT(*) FROM orders WHERE order_status IN ('Pending','Confirmed','Processing','Packed','Shipped')")->fetchColumn(),
            'completed_orders'     => (int)$pdo->query("SELECT COUNT(*) FROM orders WHERE order_status = 'Delivered'")->fetchColumn(),
            'cancelled_orders'     => (int)$pdo->query("SELECT COUNT(*) FROM orders WHERE order_status IN ('Cancelled','Returned')")->fetchColumn(),
            'total_customers'      => (int)$pdo->query('SELECT COUNT(*) FROM customers')->fetchColumn(),
            'total_revenue'        => (float)$pdo->query("SELECT COALESCE(SUM(total_amount), 0) FROM orders WHERE order_status NOT IN ('Cancelled','Returned')")->fetchColumn(),
            'low_stock_products'   => (int)$pdo->query('SELECT COUNT(*) FROM products WHERE is_deleted = 0 AND stock_quantity > 0 AND stock_quantity <= low_stock_threshold')->fetchColumn(),
            'out_of_stock_products'=> (int)$pdo->query('SELECT COUNT(*) FROM products WHERE is_deleted = 0 AND stock_quantity = 0')->fetchColumn(),
        ];

        // Monthly revenue chart (last 6 months)
        $monthlyRevenue = $pdo->query(
            "SELECT DATE_FORMAT(created_at, '%Y-%m') AS month_key,
                    DATE_FORMAT(created_at, '%b %Y') AS label,
                    COUNT(*) AS order_count,
                    COALESCE(SUM(total_amount), 0) AS revenue
             FROM orders
             WHERE order_status NOT IN ('Cancelled','Returned')
               AND created_at >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
             GROUP BY DATE_FORMAT(created_at, '%Y-%m'), DATE_FORMAT(created_at, '%b %Y')
             ORDER BY month_key ASC"
        )->fetchAll();

        // Daily sales chart (last 14 days)
        $dailySales = $pdo->query(
            "SELECT DATE(created_at) AS sale_date,
                    DATE_FORMAT(created_at, '%d %b') AS label,
                    COUNT(*) AS order_count,
                    COALESCE(SUM(total_amount), 0) AS revenue
             FROM orders
             WHERE order_status NOT IN ('Cancelled','Returned')
               AND created_at >= DATE_SUB(CURDATE(), INTERVAL 14 DAY)
             GROUP BY DATE(created_at), DATE_FORMAT(created_at, '%d %b')
             ORDER BY sale_date ASC"
        )->fetchAll();

        // Recent orders
        $recentOrders = $pdo->query(
            'SELECT id, order_number, customer_name, customer_mobile, total_amount, payment_method, payment_status, order_status, created_at
             FROM orders ORDER BY created_at DESC LIMIT 6'
        )->fetchAll();

        // Best-selling products
        $bestSelling = $pdo->query(
            "SELECT oi.product_id, oi.product_code, oi.product_name, oi.product_image,
                    SUM(oi.quantity) AS units_sold,
                    SUM(oi.line_total) AS total_sales
             FROM order_items oi
             INNER JOIN orders o ON o.id = oi.order_id
             WHERE o.order_status NOT IN ('Cancelled','Returned')
             GROUP BY oi.product_id, oi.product_code, oi.product_name, oi.product_image
             ORDER BY units_sold DESC
             LIMIT 5"
        )->fetchAll();

        // Low-stock alerts
        $lowStockAlerts = $pdo->query(
            "SELECT p.id, p.product_code, p.name, p.stock_quantity, p.low_stock_threshold, c.name AS category_name
             FROM products p
             INNER JOIN categories c ON c.id = p.category_id
             WHERE p.is_deleted = 0 AND p.stock_quantity <= p.low_stock_threshold
             ORDER BY p.stock_quantity ASC
             LIMIT 8"
        )->fetchAll();

        Response::success([
            'kpis'             => $kpis,
            'monthly_revenue'  => $monthlyRevenue,
            'daily_sales'      => $dailySales,
            'recent_orders'    => $recentOrders,
            'best_selling'     => $bestSelling,
            'low_stock_alerts' => $lowStockAlerts,
        ]);
    }
}
