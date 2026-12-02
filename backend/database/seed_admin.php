<?php
declare(strict_types=1);

/**
 * CLI Helper to securely create or update an Admin account using password_hash().
 * Usage (from terminal):
 *   php backend/database/seed_admin.php admin@melliyalboutique.in YourStrongPassword "MelliYal Owner"
 */

if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit("This script can only be run from CLI.\n");
}

require_once dirname(__DIR__) . '/config/database.php';

$email    = $argv[1] ?? 'admin@melliyalboutique.in';
$password = $argv[2] ?? '';
$name     = $argv[3] ?? 'MelliYal Owner';

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    exit("Invalid email address.\n");
}
if (strlen($password) < 8) {
    exit("Usage: php backend/database/seed_admin.php <email> <password_min_8_chars> [name]\n");
}

$pdo  = Database::getConnection();
$hash = password_hash($password, PASSWORD_BCRYPT, ['cost' => 12]);

$stmt = $pdo->prepare('SELECT id FROM admins WHERE email = ? LIMIT 1');
$stmt->execute([strtolower($email)]);
$existing = $stmt->fetch();

if ($existing) {
    $upd = $pdo->prepare('UPDATE admins SET name = ?, password_hash = ?, is_active = 1 WHERE id = ?');
    $upd->execute([$name, $hash, $existing['id']]);
    echo "Updated admin account for {$email}.\n";
} else {
    $ins = $pdo->prepare('INSERT INTO admins (name, email, password_hash, role, is_active) VALUES (?, ?, ?, "owner", 1)');
    $ins->execute([$name, strtolower($email), $hash]);
    echo "Created new admin account for {$email}.\n";
}
