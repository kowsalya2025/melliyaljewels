<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../config/env.php';
require_once __DIR__ . '/../utils/Response.php';
require_once __DIR__ . '/../utils/Validator.php';
require_once __DIR__ . '/../utils/Security.php';
require_once __DIR__ . '/../middleware/AuthMiddleware.php';
require_once __DIR__ . '/CartController.php';

final class AuthController
{
    public static function csrf(): void
    {
        Response::success(['csrf_token' => Security::getCsrfToken()], 'CSRF token issued');
    }

    // ==================== ADMIN AUTH ====================

    public static function adminLogin(): void
    {
        Security::verifyCsrf();
        $data = Validator::getJsonBody();

        $email    = strtolower(Validator::cleanString($data['email'] ?? '', 160));
        $password = (string)($data['password'] ?? '');
        $remember = !empty($data['remember']);

        if (!Validator::isValidEmail($email) || $password === '') {
            Response::error('Valid email and password are required.', 422);
        }

        Security::checkRateLimit($email, 'admin');

        $pdo  = Database::getConnection();
        $stmt = $pdo->prepare('SELECT id, name, email, password_hash, role, is_active FROM admins WHERE email = ? LIMIT 1');
        $stmt->execute([$email]);
        $admin = $stmt->fetch();

        if (!$admin || !password_verify($password, (string)$admin['password_hash'])) {
            Security::recordFailedAttempt($email, 'admin');
            Response::error('Invalid email or password.', 401);
        }

        if ((int)$admin['is_active'] !== 1) {
            Response::error('Your admin account is deactivated.', 403);
        }

        Security::clearFailedAttempts($email, 'admin');
        Security::startSession();
        session_regenerate_id(true);

        if ($remember) {
            $params = session_get_cookie_params();
            setcookie(session_name(), session_id(), [
                'expires'  => time() + (86400 * 14),
                'path'     => $params['path'],
                'domain'   => $params['domain'],
                'secure'   => $params['secure'],
                'httponly' => true,
                'samesite' => $params['samesite'] ?? 'Lax',
            ]);
        }

        $_SESSION['admin_id']   = (int)$admin['id'];
        $_SESSION['admin_role'] = $admin['role'];

        $pdo->prepare('UPDATE admins SET last_login_at = NOW() WHERE id = ?')->execute([(int)$admin['id']]);

        Response::success([
            'admin' => [
                'id'    => (int)$admin['id'],
                'name'  => $admin['name'],
                'email' => $admin['email'],
                'role'  => $admin['role'],
            ],
            'csrf_token' => Security::getCsrfToken(),
        ], 'Admin login successful');
    }

    public static function adminLogout(): void
    {
        Security::verifyCsrf();
        Security::startSession();
        unset($_SESSION['admin_id'], $_SESSION['admin_role']);
        Response::success(null, 'Admin logged out successfully');
    }

    public static function adminMe(): void
    {
        $admin = AuthMiddleware::requireAdmin();
        Response::success(['admin' => $admin]);
    }

    public static function adminChangePassword(): void
    {
        Security::verifyCsrf();
        $admin = AuthMiddleware::requireAdmin();
        $data  = Validator::getJsonBody();

        $current = (string)($data['current_password'] ?? '');
        $newPass = (string)($data['new_password'] ?? '');
        $confirm = (string)($data['confirm_password'] ?? '');

        if ($current === '' || strlen($newPass) < 8) {
            Response::error('Current password and new password (min 8 characters) are required.', 422);
        }
        if ($confirm !== '' && $newPass !== $confirm) {
            Response::error('New password and confirmation do not match.', 422);
        }

        $pdo  = Database::getConnection();
        $stmt = $pdo->prepare('SELECT password_hash FROM admins WHERE id = ? LIMIT 1');
        $stmt->execute([(int)$admin['id']]);
        $row = $stmt->fetch();

        if (!$row || !password_verify($current, (string)$row['password_hash'])) {
            Response::error('Current password is incorrect.', 400);
        }

        $newHash = password_hash($newPass, PASSWORD_BCRYPT, ['cost' => 12]);
        $pdo->prepare('UPDATE admins SET password_hash = ? WHERE id = ?')->execute([$newHash, (int)$admin['id']]);

        Response::success(null, 'Admin password updated successfully.');
    }

    // ==================== CUSTOMER AUTH ====================

    public static function customerRegister(): void
    {
        Security::verifyCsrf();
        $data = Validator::getJsonBody();

        $fullName = Validator::cleanString($data['full_name'] ?? '', 150);
        $email    = strtolower(Validator::cleanString($data['email'] ?? '', 160));
        $mobile   = preg_replace('/\D+/', '', (string)($data['mobile'] ?? '')) ?? '';
        $password = (string)($data['password'] ?? '');

        $errors = [];
        if (mb_strlen($fullName) < 2) {
            $errors['full_name'] = 'Full name is required.';
        }
        if (!Validator::isValidEmail($email)) {
            $errors['email'] = 'Please enter a valid email address.';
        }
        if (!Validator::isValidIndianMobile($mobile)) {
            $errors['mobile'] = 'Please enter a valid 10-digit Indian mobile number.';
        }
        if (strlen($password) < 6) {
            $errors['password'] = 'Password must be at least 6 characters.';
        }
        if (!empty($errors)) {
            Response::error('Validation failed.', 422, $errors);
        }

        $pdo = Database::getConnection();
        $chk = $pdo->prepare('SELECT id FROM customers WHERE email = ? LIMIT 1');
        $chk->execute([$email]);
        if ($chk->fetch()) {
            Response::error('An account with this email already exists.', 409);
        }

        $hash = password_hash($password, PASSWORD_BCRYPT, ['cost' => 12]);
        $ins  = $pdo->prepare('INSERT INTO customers (full_name, email, mobile, password_hash, is_active) VALUES (?, ?, ?, ?, 1)');
        $ins->execute([$fullName, $email, $mobile, $hash]);
        $customerId = (int)$pdo->lastInsertId();

        $pdo->prepare('INSERT IGNORE INTO wishlists (customer_id) VALUES (?)')->execute([$customerId]);

        Security::startSession();
        session_regenerate_id(true);
        $_SESSION['customer_id'] = $customerId;

        $guestSession = $_SERVER['HTTP_X_CART_SESSION'] ?? ($data['cart_session'] ?? null);
        if ($guestSession) {
            CartController::mergeGuestCart($pdo, (string)$guestSession, $customerId);
        }

        Response::success([
            'customer' => [
                'id'        => $customerId,
                'full_name' => $fullName,
                'email'     => $email,
                'mobile'    => $mobile,
            ],
            'csrf_token' => Security::getCsrfToken(),
        ], 'Welcome to MelliYaal Boutique! Your account has been created.', 201);
    }

    public static function customerLogin(): void
    {
        Security::verifyCsrf();
        $data = Validator::getJsonBody();

        $email    = strtolower(Validator::cleanString($data['email'] ?? '', 160));
        $password = (string)($data['password'] ?? '');

        if (!Validator::isValidEmail($email) || $password === '') {
            Response::error('Valid email and password are required.', 422);
        }

        Security::checkRateLimit($email, 'customer');

        $pdo  = Database::getConnection();
        $stmt = $pdo->prepare('SELECT id, full_name, email, mobile, password_hash, is_active FROM customers WHERE email = ? LIMIT 1');
        $stmt->execute([$email]);
        $customer = $stmt->fetch();

        if (!$customer || !password_verify($password, (string)$customer['password_hash'])) {
            Security::recordFailedAttempt($email, 'customer');
            Response::error('Invalid email or password.', 401);
        }

        if ((int)$customer['is_active'] !== 1) {
            Response::error('Your account has been deactivated. Please contact boutique support.', 403);
        }

        Security::clearFailedAttempts($email, 'customer');
        Security::startSession();
        session_regenerate_id(true);
        $_SESSION['customer_id'] = (int)$customer['id'];

        $guestSession = $_SERVER['HTTP_X_CART_SESSION'] ?? ($data['cart_session'] ?? null);
        if ($guestSession) {
            CartController::mergeGuestCart($pdo, (string)$guestSession, (int)$customer['id']);
        }

        Response::success([
            'customer' => [
                'id'        => (int)$customer['id'],
                'full_name' => $customer['full_name'],
                'email'     => $customer['email'],
                'mobile'    => $customer['mobile'],
            ],
            'csrf_token' => Security::getCsrfToken(),
        ], 'Signed in successfully');
    }

    public static function customerLogout(): void
    {
        Security::verifyCsrf();
        Security::startSession();
        unset($_SESSION['customer_id']);
        Response::success(null, 'Logged out successfully');
    }

    public static function customerMe(): void
    {
        $customer = AuthMiddleware::requireCustomer();
        Response::success(['customer' => $customer]);
    }

    public static function customerUpdateProfile(): void
    {
        Security::verifyCsrf();
        $customer = AuthMiddleware::requireCustomer();
        $data     = Validator::getJsonBody();

        $fullName = Validator::cleanString($data['full_name'] ?? $customer['full_name'], 150);
        $mobile   = preg_replace('/\D+/', '', (string)($data['mobile'] ?? $customer['mobile'])) ?? '';

        if (mb_strlen($fullName) < 2) {
            Response::error('Full name is required.', 422);
        }
        if (!Validator::isValidIndianMobile($mobile)) {
            Response::error('Please enter a valid 10-digit Indian mobile number.', 422);
        }

        $pdo = Database::getConnection();
        $pdo->prepare('UPDATE customers SET full_name = ?, mobile = ? WHERE id = ?')
            ->execute([$fullName, $mobile, (int)$customer['id']]);

        Response::success([
            'customer' => [
                'id'        => (int)$customer['id'],
                'full_name' => $fullName,
                'email'     => $customer['email'],
                'mobile'    => $mobile,
            ],
        ], 'Profile updated successfully.');
    }

    public static function customerChangePassword(): void
    {
        Security::verifyCsrf();
        $customer = AuthMiddleware::requireCustomer();
        $data     = Validator::getJsonBody();

        $current = (string)($data['current_password'] ?? '');
        $newPass = (string)($data['new_password'] ?? '');

        if ($current === '' || strlen($newPass) < 6) {
            Response::error('Current password and new password (min 6 characters) are required.', 422);
        }

        $pdo  = Database::getConnection();
        $stmt = $pdo->prepare('SELECT password_hash FROM customers WHERE id = ? LIMIT 1');
        $stmt->execute([(int)$customer['id']]);
        $row = $stmt->fetch();

        if (!$row || !password_verify($current, (string)$row['password_hash'])) {
            Response::error('Current password is incorrect.', 400);
        }

        $hash = password_hash($newPass, PASSWORD_BCRYPT, ['cost' => 12]);
        $pdo->prepare('UPDATE customers SET password_hash = ? WHERE id = ?')->execute([$hash, (int)$customer['id']]);

        Response::success(null, 'Password changed successfully.');
    }

    public static function customerForgotPassword(): void
    {
        Security::verifyCsrf();
        $data  = Validator::getJsonBody();
        $email = strtolower(Validator::cleanString($data['email'] ?? '', 160));

        if (!Validator::isValidEmail($email)) {
            Response::error('Please enter a valid email address.', 422);
        }

        $pdo  = Database::getConnection();
        $stmt = $pdo->prepare('SELECT id FROM customers WHERE email = ? AND is_active = 1 LIMIT 1');
        $stmt->execute([$email]);
        $customer = $stmt->fetch();

        $demoResetToken = null;
        if ($customer) {
            $token     = bin2hex(random_bytes(24));
            $tokenHash = hash('sha256', $token);
            $pdo->prepare('UPDATE customers SET reset_token_hash = ?, reset_token_expires_at = DATE_ADD(NOW(), INTERVAL 30 MINUTE) WHERE id = ?')
                ->execute([$tokenHash, (int)$customer['id']]);

            Env::load();
            if (Env::get('APP_ENV', 'development') === 'development') {
                $demoResetToken = $token;
            }
        }

        Response::success([
            'dev_reset_token' => $demoResetToken,
        ], 'If an account exists for that email, a password reset link/code has been generated.');
    }

    public static function customerResetPassword(): void
    {
        Security::verifyCsrf();
        $data     = Validator::getJsonBody();
        $email    = strtolower(Validator::cleanString($data['email'] ?? '', 160));
        $token    = trim((string)($data['token'] ?? ''));
        $password = (string)($data['new_password'] ?? '');

        if (!Validator::isValidEmail($email) || $token === '' || strlen($password) < 6) {
            Response::error('Valid email, reset token, and new password (min 6 characters) are required.', 422);
        }

        $pdo       = Database::getConnection();
        $tokenHash = hash('sha256', $token);

        $stmt = $pdo->prepare(
            'SELECT id FROM customers
             WHERE email = ? AND reset_token_hash = ? AND reset_token_expires_at > NOW() AND is_active = 1
             LIMIT 1'
        );
        $stmt->execute([$email, $tokenHash]);
        $customer = $stmt->fetch();

        if (!$customer) {
            Response::error('Invalid or expired reset token.', 400);
        }

        $hash = password_hash($password, PASSWORD_BCRYPT, ['cost' => 12]);
        $pdo->prepare(
            'UPDATE customers SET password_hash = ?, reset_token_hash = NULL, reset_token_expires_at = NULL WHERE id = ?'
        )->execute([$hash, (int)$customer['id']]);

        Response::success(null, 'Your password has been reset. You can now log in.');
    }
}
