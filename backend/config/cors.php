<?php
declare(strict_types=1);

require_once __DIR__ . '/env.php';

/**
 * Configure CORS headers safely for React frontend (Vite / Vercel / Production).
 */
final class Cors
{
    public static function apply(): void
    {
        Env::load();

        $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
        $configuredRaw = Env::get('FRONTEND_URL', 'http://localhost:5173');
        $configuredList = array_filter(array_map(
            static fn(string $u): string => rtrim(trim($u), '/'),
            explode(',', $configuredRaw)
        ));

        $allowedOrigins = array_unique(array_merge($configuredList, [
            'http://localhost:5173',
            'http://127.0.0.1:5173',
            'http://localhost:3000',
            'http://127.0.0.1:3000',
            'http://localhost',
        ]));

        $normalizedOrigin = rtrim($origin, '/');
        if ($normalizedOrigin !== '' && in_array($normalizedOrigin, $allowedOrigins, true)) {
            header("Access-Control-Allow-Origin: {$origin}");
            header('Vary: Origin');
        } elseif (!empty($configuredList)) {
            header('Access-Control-Allow-Origin: ' . $configuredList[0]);
        } else {
            header('Access-Control-Allow-Origin: http://localhost:5173');
        }

        header('Access-Control-Allow-Credentials: true');
        header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');
        header('Access-Control-Allow-Headers: Content-Type, Authorization, X-CSRF-Token, X-Requested-With, X-Cart-Session');
        header('Access-Control-Max-Age: 86400');

        // Security headers
        header('X-Content-Type-Options: nosniff');
        header('X-Frame-Options: SAMEORIGIN');
        header('Referrer-Policy: strict-origin-when-cross-origin');

        if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
            http_response_code(204);
            exit;
        }
    }
}
