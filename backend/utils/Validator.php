<?php
declare(strict_types=1);

/**
 * Input validation, sanitization, and XSS escaping helpers.
 */
final class Validator
{
    public static function getJsonBody(): array
    {
        $raw = file_get_contents('php://input');
        if ($raw === false || trim($raw) === '') {
            return [];
        }
        $decoded = json_decode($raw, true);
        return is_array($decoded) ? $decoded : [];
    }

    public static function cleanString(?string $value, int $maxLength = 5000): string
    {
        $val = trim((string)$value);
        $val = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', $val) ?? $val;
        if (mb_strlen($val, 'UTF-8') > $maxLength) {
            $val = mb_substr($val, 0, $maxLength, 'UTF-8');
        }
        return $val;
    }

    public static function escapeHtml(?string $value): string
    {
        return htmlspecialchars((string)$value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    }

    public static function slugify(string $text): string
    {
        $text = strtolower(trim($text));
        $text = preg_replace('/[^a-z0-9]+/', '-', $text) ?? '';
        $text = trim($text, '-');
        return $text !== '' ? $text : 'item-' . bin2hex(random_bytes(3));
    }

    public static function isValidEmail(string $email): bool
    {
        return filter_var($email, FILTER_VALIDATE_EMAIL) !== false;
    }

    public static function isValidIndianMobile(string $mobile): bool
    {
        $digits = preg_replace('/\D+/', '', $mobile) ?? '';
        return preg_match('/^[6-9]\d{9}$/', $digits) === 1;
    }

    public static function isValidPinCode(string $pin): bool
    {
        return preg_match('/^[1-9]\d{5}$/', trim($pin)) === 1;
    }

    public static function requireFields(array $data, array $fields): array
    {
        $errors = [];
        foreach ($fields as $field => $label) {
            $val = $data[$field] ?? null;
            if ($val === null || (is_string($val) && trim($val) === '')) {
                $errors[$field] = "{$label} is required.";
            }
        }
        return $errors;
    }
}
