<?php
declare(strict_types=1);

/**
 * Concurrency-safe Product Code Generation Service.
 * Rules:
 * - Bangles -> BA101, BA102...
 * - Stud Earrings -> ST101, ST102...
 * - Chains -> CH101, CH102...
 * - Hair Clips -> HC101, HC102...
 * - Never generates duplicates (uses InnoDB row locking FOR UPDATE).
 * - Never reuses deleted product codes (checks all rows in products + monotonic sequence).
 */
final class ProductCodeService
{
    public static function previewNextCode(PDO $pdo, int $categoryId): string
    {
        $catStmt = $pdo->prepare('SELECT id, code_prefix, name FROM categories WHERE id = ? LIMIT 1');
        $catStmt->execute([$categoryId]);
        $category = $catStmt->fetch();

        if (!$category) {
            throw new RuntimeException('Selected category does not exist.');
        }

        $prefix = strtoupper(trim((string)$category['code_prefix']));
        if ($prefix === '') {
            $prefix = strtoupper(substr(preg_replace('/[^A-Za-z]/', '', (string)$category['name']), 0, 2) ?: 'PR');
        }

        $seqStmt = $pdo->prepare('SELECT last_number, prefix FROM product_code_sequences WHERE category_id = ? LIMIT 1');
        $seqStmt->execute([$categoryId]);
        $seq = $seqStmt->fetch();

        $nextNum = $seq ? ((int)$seq['last_number'] + 1) : 101;
        if ($seq && $seq['prefix'] !== '') {
            $prefix = strtoupper((string)$seq['prefix']);
        }

        while (self::codeExists($pdo, $prefix . $nextNum)) {
            $nextNum++;
        }

        return $prefix . $nextNum;
    }

    /**
     * Must be called inside an active PDO transaction.
     */
    public static function allocateCode(PDO $pdo, int $categoryId, ?string $customCode = null): string
    {
        $catStmt = $pdo->prepare('SELECT id, code_prefix, name FROM categories WHERE id = ? LIMIT 1');
        $catStmt->execute([$categoryId]);
        $category = $catStmt->fetch();

        if (!$category) {
            throw new RuntimeException('Selected category does not exist.');
        }

        $prefix = strtoupper(trim((string)$category['code_prefix']));
        if ($prefix === '') {
            $prefix = strtoupper(substr(preg_replace('/[^A-Za-z]/', '', (string)$category['name']), 0, 2) ?: 'PR');
        }

        // Ensure sequence row exists for this category
        $initStmt = $pdo->prepare(
            'INSERT IGNORE INTO product_code_sequences (category_id, prefix, last_number) VALUES (?, ?, 100)'
        );
        $initStmt->execute([$categoryId, $prefix]);

        // Lock sequence row for the duration of this transaction
        $lockStmt = $pdo->prepare(
            'SELECT prefix, last_number FROM product_code_sequences WHERE category_id = ? FOR UPDATE'
        );
        $lockStmt->execute([$categoryId]);
        $seq = $lockStmt->fetch();

        $seqPrefix  = strtoupper((string)($seq['prefix'] ?? $prefix));
        $lastNumber = (int)($seq['last_number'] ?? 100);

        $custom = strtoupper(trim((string)$customCode));
        if ($custom !== '') {
            if (!preg_match('/^[A-Z0-9_-]{3,32}$/', $custom)) {
                throw new RuntimeException('Product code must be 3-32 alphanumeric characters.');
            }
            if (self::codeExistsForUpdate($pdo, $custom)) {
                throw new RuntimeException("Product code '{$custom}' is already in use or reserved from a deleted product.");
            }
            // If custom code matches prefix + digits and exceeds last_number, advance sequence safely
            if (str_starts_with($custom, $seqPrefix)) {
                $suffix = substr($custom, strlen($seqPrefix));
                if (ctype_digit($suffix) && (int)$suffix > $lastNumber) {
                    $upd = $pdo->prepare('UPDATE product_code_sequences SET last_number = ? WHERE category_id = ?');
                    $upd->execute([(int)$suffix, $categoryId]);
                }
            }
            return $custom;
        }

        $nextNum = $lastNumber + 1;
        while (self::codeExistsForUpdate($pdo, $seqPrefix . $nextNum)) {
            $nextNum++;
        }

        $upd = $pdo->prepare('UPDATE product_code_sequences SET last_number = ? WHERE category_id = ?');
        $upd->execute([$nextNum, $categoryId]);

        return $seqPrefix . $nextNum;
    }

    private static function codeExists(PDO $pdo, string $code): bool
    {
        $stmt = $pdo->prepare('SELECT 1 FROM products WHERE product_code = ? LIMIT 1');
        $stmt->execute([$code]);
        return (bool)$stmt->fetchColumn();
    }

    private static function codeExistsForUpdate(PDO $pdo, string $code): bool
    {
        $stmt = $pdo->prepare('SELECT 1 FROM products WHERE product_code = ? LIMIT 1 FOR UPDATE');
        $stmt->execute([$code]);
        return (bool)$stmt->fetchColumn();
    }
}
