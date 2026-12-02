<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/env.php';

/**
 * Secure image upload handler with MIME type inspection and size caps.
 */
final class FileUpload
{
    private const ALLOWED_MIMES = [
        'image/jpeg' => 'jpg',
        'image/png'  => 'png',
        'image/webp' => 'webp',
    ];

    public static function uploadImage(array $file, string $subFolder = 'products'): string
    {
        Env::load();
        $maxBytes = Env::int('UPLOAD_MAX_BYTES', 5242880); // 5 MB default

        if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
            throw new RuntimeException('File upload failed with error code: ' . ($file['error'] ?? 'unknown'));
        }

        if (($file['size'] ?? 0) <= 0 || ($file['size'] ?? 0) > $maxBytes) {
            throw new RuntimeException('Image size must be between 1 byte and ' . round($maxBytes / 1048576, 1) . ' MB.');
        }

        $tmpPath = (string)($file['tmp_name'] ?? '');
        if ($tmpPath === '' || !is_uploaded_file($tmpPath)) {
            throw new RuntimeException('Invalid uploaded file source.');
        }

        $finfo = new finfo(FILEINFO_MIME_TYPE);
        $mime  = $finfo->file($tmpPath);
        if (!isset(self::ALLOWED_MIMES[$mime])) {
            throw new RuntimeException('Only JPG, PNG, and WEBP images are allowed.');
        }

        // Verify actual image dimensions to reject malformed files
        $imageInfo = @getimagesize($tmpPath);
        if ($imageInfo === false) {
            throw new RuntimeException('Uploaded file is not a valid image.');
        }

        $safeFolder = preg_replace('/[^a-z0-9_-]/i', '', $subFolder) ?: 'misc';
        $uploadRoot = dirname(__DIR__) . DIRECTORY_SEPARATOR . 'uploads' . DIRECTORY_SEPARATOR . $safeFolder;
        if (!is_dir($uploadRoot) && !mkdir($uploadRoot, 0755, true) && !is_dir($uploadRoot)) {
            throw new RuntimeException('Failed to create upload directory.');
        }

        $ext      = self::ALLOWED_MIMES[$mime];
        $filename = date('YmdHis') . '-' . bin2hex(random_bytes(8)) . '.' . $ext;
        $destPath = $uploadRoot . DIRECTORY_SEPARATOR . $filename;

        if (!move_uploaded_file($tmpPath, $destPath)) {
            throw new RuntimeException('Unable to save uploaded image.');
        }

        return '/uploads/' . $safeFolder . '/' . $filename;
    }

    public static function normalizeFilesArray(array $files): array
    {
        $normalized = [];
        if (!isset($files['name'])) {
            return $normalized;
        }
        if (!is_array($files['name'])) {
            return [$files];
        }
        $count = count($files['name']);
        for ($i = 0; $i < $count; $i++) {
            if (($files['error'][$i] ?? UPLOAD_ERR_NO_FILE) === UPLOAD_ERR_NO_FILE) {
                continue;
            }
            $normalized[] = [
                'name'     => $files['name'][$i],
                'type'     => $files['type'][$i] ?? '',
                'tmp_name' => $files['tmp_name'][$i],
                'error'    => $files['error'][$i],
                'size'     => $files['size'][$i],
            ];
        }
        return $normalized;
    }

    public static function deleteLocalUpload(?string $url): void
    {
        if (!$url || !str_starts_with($url, '/uploads/')) {
            return;
        }
        $relative = str_replace('/', DIRECTORY_SEPARATOR, ltrim($url, '/'));
        $fullPath = dirname(__DIR__) . DIRECTORY_SEPARATOR . $relative;
        $uploadsBase = realpath(dirname(__DIR__) . DIRECTORY_SEPARATOR . 'uploads');
        $realTarget  = realpath($fullPath);
        if ($uploadsBase && $realTarget && str_starts_with($realTarget, $uploadsBase) && is_file($realTarget)) {
            @unlink($realTarget);
        }
    }
}
