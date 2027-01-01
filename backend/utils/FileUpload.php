<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/env.php';

/**
 * Secure image upload handler with MIME type inspection, EXIF orientation, and auto-resize.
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
        $maxBytes = Env::int('UPLOAD_MAX_BYTES', 15728640); // 15 MB default

        $errCode = (int)($file['error'] ?? UPLOAD_ERR_NO_FILE);
        if ($errCode !== UPLOAD_ERR_OK) {
            if ($errCode === UPLOAD_ERR_INI_SIZE || $errCode === UPLOAD_ERR_FORM_SIZE) {
                throw new RuntimeException('Uploaded photo is larger than the server upload limit. Please resize or use a smaller JPG/PNG image.');
            }
            if ($errCode === UPLOAD_ERR_NO_FILE) {
                throw new RuntimeException('No image file was received by the server.');
            }
            throw new RuntimeException('File upload failed with error code: ' . $errCode);
        }

        $size = (int)($file['size'] ?? 0);
        if ($size <= 0 || $size > $maxBytes) {
            throw new RuntimeException('Image size must be under ' . round($maxBytes / 1048576, 1) . ' MB.');
        }

        $tmpPath = (string)($file['tmp_name'] ?? '');
        if ($tmpPath === '' || !is_uploaded_file($tmpPath)) {
            throw new RuntimeException('Invalid uploaded file source.');
        }

        $finfo = new finfo(FILEINFO_MIME_TYPE);
        $mime  = (string)$finfo->file($tmpPath);
        if (in_array($mime, ['image/heic', 'image/heif'], true)) {
            throw new RuntimeException('HEIC/HEIF photos are not supported by all browsers. Please upload a JPG, PNG, or WEBP photo.');
        }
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

        if (!self::saveOptimizedImage($tmpPath, $destPath, $mime, (int)$imageInfo[0], (int)$imageInfo[1], $size)) {
            if (!move_uploaded_file($tmpPath, $destPath)) {
                throw new RuntimeException('Unable to save uploaded image.');
            }
        }

        return '/uploads/' . $safeFolder . '/' . $filename;
    }

    private static function saveOptimizedImage(
        string $tmpPath,
        string $destPath,
        string $mime,
        int $width,
        int $height,
        int $size
    ): bool {
        if (!extension_loaded('gd') || $width <= 0 || $height <= 0) {
            return false;
        }
        $maxDim = 1600;
        $needsResize = $width > $maxDim || $height > $maxDim;
        $needsCompress = $size > 1572864;
        if (!$needsResize && !$needsCompress) {
            return false;
        }

        $srcImg = match ($mime) {
            'image/jpeg' => @imagecreatefromjpeg($tmpPath),
            'image/png'  => @imagecreatefrompng($tmpPath),
            'image/webp' => function_exists('imagecreatefromwebp') ? @imagecreatefromwebp($tmpPath) : false,
            default      => false,
        };
        if (!$srcImg) {
            return false;
        }

        // Fix mobile portrait EXIF orientation when JPEG metadata exists
        if ($mime === 'image/jpeg' && function_exists('exif_read_data')) {
            $exif = @exif_read_data($tmpPath);
            $orientation = (int)($exif['Orientation'] ?? 1);
            $angle = match ($orientation) {
                3 => 180,
                6 => -90,
                8 => 90,
                default => 0,
            };
            if ($angle !== 0 && function_exists('imagerotate')) {
                $rotated = @imagerotate($srcImg, $angle, 0);
                if ($rotated) {
                    imagedestroy($srcImg);
                    $srcImg = $rotated;
                    $width  = imagesx($srcImg);
                    $height = imagesy($srcImg);
                }
            }
        }

        $targetImg = $srcImg;
        if ($width > $maxDim || $height > $maxDim) {
            $scale = min($maxDim / $width, $maxDim / $height);
            $newW  = max(1, (int)round($width * $scale));
            $newH  = max(1, (int)round($height * $scale));
            $resized = imagecreatetruecolor($newW, $newH);
            if ($resized) {
                if ($mime === 'image/png' || $mime === 'image/webp') {
                    imagealphablending($resized, false);
                    imagesavealpha($resized, true);
                }
                imagecopyresampled($resized, $srcImg, 0, 0, 0, 0, $newW, $newH, $width, $height);
                imagedestroy($srcImg);
                $targetImg = $resized;
            }
        }

        $saved = match ($mime) {
            'image/jpeg' => @imagejpeg($targetImg, $destPath, 86),
            'image/png'  => @imagepng($targetImg, $destPath, 6),
            'image/webp' => function_exists('imagewebp') ? @imagewebp($targetImg, $destPath, 86) : false,
            default      => false,
        };
        imagedestroy($targetImg);
        return (bool)$saved;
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
