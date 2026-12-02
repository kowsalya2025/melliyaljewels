<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../utils/Response.php';
require_once __DIR__ . '/../middleware/AuthMiddleware.php';

final class ReportController
{
    public static function generate(): void
    {
        AuthMiddleware::requireAdmin();
        $pdo  = Database::getConnection();
        $type = $_GET['type'] ?? 'monthly';

        $rows = match ($type) {
            'daily'         => self::dailySales($pdo),
            'weekly'        => self::weeklySales($pdo),
            'yearly'        => self::yearlySales($pdo),
            'product_wise'  => self::productWise($pdo),
            'category_wise' => self::categoryWise($pdo),
            'best_sellers'  => self::bestSellers($pdo),
            'inventory'     => self::inventoryReport($pdo),
            default         => self::monthlySales($pdo),
        };

        if (($_GET['format'] ?? 'json') === 'csv') {
            self::streamCsv($type, $rows);
        }

        Response::success([
            'type' => $type,
            'rows' => $rows,
        ]);
    }

    private static function dailySales(PDO $pdo): array
    {
        return $pdo->query(
            "SELECT DATE(created_at) AS period, COUNT(*) AS orders_count,
                    SUM(subtotal) AS gross_sales, SUM(discount_amount) AS discounts,
                    SUM(shipping_amount) AS shipping_collected, SUM(total_amount) AS net_revenue
             FROM orders
             WHERE order_status NOT IN ('Cancelled','Returned')
             GROUP BY DATE(created_at)
             ORDER BY period DESC LIMIT 60"
        )->fetchAll();
    }

    private static function weeklySales(PDO $pdo): array
    {
        return $pdo->query(
            "SELECT CONCAT(YEAR(created_at), '-W', LPAD(WEEK(created_at, 1), 2, '0')) AS period,
                    COUNT(*) AS orders_count,
                    SUM(subtotal) AS gross_sales, SUM(discount_amount) AS discounts,
                    SUM(shipping_amount) AS shipping_collected, SUM(total_amount) AS net_revenue
             FROM orders
             WHERE order_status NOT IN ('Cancelled','Returned')
             GROUP BY period
             ORDER BY period DESC LIMIT 52"
        )->fetchAll();
    }

    private static function monthlySales(PDO $pdo): array
    {
        return $pdo->query(
            "SELECT DATE_FORMAT(created_at, '%Y-%m') AS period,
                    COUNT(*) AS orders_count,
                    SUM(subtotal) AS gross_sales, SUM(discount_amount) AS discounts,
                    SUM(shipping_amount) AS shipping_collected, SUM(total_amount) AS net_revenue
             FROM orders
             WHERE order_status NOT IN ('Cancelled','Returned')
             GROUP BY period
             ORDER BY period DESC LIMIT 24"
        )->fetchAll();
    }

    private static function yearlySales(PDO $pdo): array
    {
        return $pdo->query(
            "SELECT YEAR(created_at) AS period,
                    COUNT(*) AS orders_count,
                    SUM(subtotal) AS gross_sales, SUM(discount_amount) AS discounts,
                    SUM(shipping_amount) AS shipping_collected, SUM(total_amount) AS net_revenue
             FROM orders
             WHERE order_status NOT IN ('Cancelled','Returned')
             GROUP BY YEAR(created_at)
             ORDER BY period DESC"
        )->fetchAll();
    }

    private static function productWise(PDO $pdo): array
    {
        return $pdo->query(
            "SELECT p.product_code, p.name AS product_name, c.name AS category_name,
                    COALESCE(SUM(CASE WHEN o.order_status NOT IN ('Cancelled','Returned') THEN oi.quantity ELSE 0 END), 0) AS units_sold,
                    COALESCE(SUM(CASE WHEN o.order_status NOT IN ('Cancelled','Returned') THEN oi.line_total ELSE 0 END), 0) AS total_revenue,
                    COALESCE(SUM(CASE WHEN o.order_status NOT IN ('Cancelled','Returned') THEN (oi.unit_price - oi.purchase_price) * oi.quantity ELSE 0 END), 0) AS estimated_profit
             FROM products p
             INNER JOIN categories c ON c.id = p.category_id
             LEFT JOIN order_items oi ON oi.product_id = p.id
             LEFT JOIN orders o ON o.id = oi.order_id
             WHERE p.is_deleted = 0
             GROUP BY p.id, p.product_code, p.name, c.name
             ORDER BY total_revenue DESC"
        )->fetchAll();
    }

    private static function categoryWise(PDO $pdo): array
    {
        return $pdo->query(
            "SELECT c.name AS category_name, c.code_prefix,
                    COUNT(DISTINCT p.id) AS active_skus,
                    COALESCE(SUM(CASE WHEN o.order_status NOT IN ('Cancelled','Returned') THEN oi.quantity ELSE 0 END), 0) AS units_sold,
                    COALESCE(SUM(CASE WHEN o.order_status NOT IN ('Cancelled','Returned') THEN oi.line_total ELSE 0 END), 0) AS total_revenue
             FROM categories c
             LEFT JOIN products p ON p.category_id = c.id AND p.is_deleted = 0
             LEFT JOIN order_items oi ON oi.product_id = p.id
             LEFT JOIN orders o ON o.id = oi.order_id
             GROUP BY c.id, c.name, c.code_prefix
             ORDER BY total_revenue DESC"
        )->fetchAll();
    }

    private static function bestSellers(PDO $pdo): array
    {
        return $pdo->query(
            "SELECT oi.product_code, oi.product_name,
                    SUM(oi.quantity) AS units_sold,
                    SUM(oi.line_total) AS total_revenue
             FROM order_items oi
             INNER JOIN orders o ON o.id = oi.order_id
             WHERE o.order_status NOT IN ('Cancelled','Returned')
             GROUP BY oi.product_code, oi.product_name
             ORDER BY units_sold DESC LIMIT 20"
        )->fetchAll();
    }

    private static function inventoryReport(PDO $pdo): array
    {
        return $pdo->query(
            "SELECT p.product_code, p.name AS product_name, c.name AS category_name,
                    p.purchase_price, p.selling_price, p.stock_quantity, p.low_stock_threshold,
                    (p.purchase_price * p.stock_quantity) AS cost_valuation,
                    (p.selling_price * p.stock_quantity) AS retail_valuation,
                    CASE
                        WHEN p.stock_quantity = 0 THEN 'Out of Stock'
                        WHEN p.stock_quantity <= p.low_stock_threshold THEN 'Low Stock'
                        ELSE 'In Stock'
                    END AS stock_status
             FROM products p
             INNER JOIN categories c ON c.id = p.category_id
             WHERE p.is_deleted = 0
             ORDER BY p.stock_quantity ASC"
        )->fetchAll();
    }

    private static function streamCsv(string $type, array $rows): never
    {
        $filename = "melliyal-{$type}-report-" . date('Ymd-His') . '.csv';
        header('Content-Type: text/csv; charset=utf-8');
        header("Content-Disposition: attachment; filename=\"{$filename}\"");

        $out = fopen('php://output', 'w');
        if ($out !== false) {
            // UTF-8 BOM for Excel compatibility
            fwrite($out, "\xEF\xBB\xBF");
            if (!empty($rows)) {
                fputcsv($out, array_keys($rows[0]));
                foreach ($rows as $row) {
                    fputcsv($out, $row);
                }
            }
            fclose($out);
        }
        exit;
    }
}
