<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/env.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/Response.php';

/**
 * Session security, CSRF protection, and login rate limiting.
 */
final class Security
{
    public static function startSession(): void
    {
        if (session_status() === PHP_SESSION_ACTIVE) {
            return;
        }

        Env::load();
        $sessionName = Env::get('SESSION_NAME', 'MELLIYAL_SESSID');
        $lifetime    = Env::int('SESSION_LIFETIME', 86400);
        $isHttps     = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
            || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');

        session_name($sessionName);
        session_set_cookie_params([
            'lifetime' => $lifetime,
            'path'     => '/',
            'domain'   => '',
            'secure'   => $isHttps,
            'httponly' => true,
            'samesite' => $isHttps ? 'None' : 'Lax',
        ]);
        ini_set('session.use_strict_mode', '1');
        session_start();
    }

    public static function getCsrfToken(): string
    {
        self::startSession();
        if (empty($_SESSION['csrf_token'])) {
            $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
        }
        return (string)$_SESSION['csrf_token'];
    }

    public static function verifyCsrf(): void
    {
        $method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
        if (in_array($method, ['GET', 'HEAD', 'OPTIONS'], true)) {
            return;
        }

        self::startSession();
        $sessionToken = $_SESSION['csrf_token'] ?? '';
        $headerToken  = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? ($_POST['csrf_token'] ?? '');

        if ($sessionToken === '' || $headerToken === '' || !hash_equals($sessionToken, (string)$headerToken)) {
            Response::error('Invalid or missing CSRF security token. Please refresh and try again.', 403);
        }
    }

    public static function getClientIp(): string
    {
        $ip = $_SERVER['REMOTE_ADDR'] ?? '127.0.0.1';
        return substr((string)$ip, 0, 64);
    }

    public static function checkRateLimit(string $identifier, string $scope, int $maxAttempts = 6, int $windowMinutes = 15): void
    {
        $pdo = Database::getConnection();
        $ip  = self::getClientIp();

        // Purge stale entries older than 24 hours occasionally
        $pdo->prepare("DELETE FROM login_attempts WHERE attempted_at < DATE_SUB(NOW(), INTERVAL 24 HOUR)")->execute();

        $stmt = $pdo->prepare(
            "SELECT COUNT(*) FROM login_attempts
             WHERE identifier = ? AND ip_address = ? AND scope = ?
               AND attempted_at >= DATE_SUB(NOW(), INTERVAL ? MINUTE)"
        );
        $stmt->execute([strtolower($identifier), $ip, $scope, $windowMinutes]);
        $count = (int)$stmt->fetchColumn();

        if ($count >= $maxAttempts) {
            Response::error("Too many failed login attempts. Please wait {$windowMinutes} minutes and try again.", 429);
        }
    }

    public static function recordFailedAttempt(string $identifier, string $scope): void
    {
        $pdo = Database::getConnection();
        $stmt = $pdo->prepare(
            "INSERT INTO login_attempts (identifier, ip_address, scope) VALUES (?, ?, ?)"
        );
        $stmt->execute([strtolower($identifier), self::getClientIp(), $scope]);
    }

    public static function clearFailedAttempts(string $identifier, string $scope): void
    {
        $pdo = Database::getConnection();
        $stmt = $pdo->prepare(
            "DELETE FROM login_attempts WHERE identifier = ? AND ip_address = ? AND scope = ?"
        );
        $stmt->execute([strtolower($identifier), self::getClientIp(), $scope]);
    }
}
