<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../utils/Response.php';
require_once __DIR__ . '/../utils/Validator.php';
require_once __DIR__ . '/../utils/Security.php';
require_once __DIR__ . '/../middleware/AuthMiddleware.php';

final class AddressController
{
    public static function list(): void
    {
        $customer = AuthMiddleware::requireCustomer();
        $pdo      = Database::getConnection();
        $stmt     = $pdo->prepare('SELECT * FROM addresses WHERE customer_id = ? ORDER BY is_default DESC, id DESC');
        $stmt->execute([(int)$customer['id']]);
        Response::success($stmt->fetchAll());
    }

    public static function create(): void
    {
        Security::verifyCsrf();
        $customer = AuthMiddleware::requireCustomer();
        $data     = Validator::getJsonBody();

        $validated = self::validateAddress($data);
        $pdo       = Database::getConnection();

        if ($validated['is_default']) {
            $pdo->prepare('UPDATE addresses SET is_default = 0 WHERE customer_id = ?')->execute([(int)$customer['id']]);
        }

        $stmt = $pdo->prepare(
            'INSERT INTO addresses (customer_id, label, full_name, mobile, house_no, street, city, district, state, pin_code, is_default)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([
            (int)$customer['id'],
            $validated['label'],
            $validated['full_name'],
            $validated['mobile'],
            $validated['house_no'],
            $validated['street'],
            $validated['city'],
            $validated['district'],
            $validated['state'],
            $validated['pin_code'],
            $validated['is_default'],
        ]);

        Response::success(['id' => (int)$pdo->lastInsertId()], 'Address saved successfully.', 201);
    }

    public static function update(int $id): void
    {
        Security::verifyCsrf();
        $customer = AuthMiddleware::requireCustomer();
        $pdo      = Database::getConnection();

        $chk = $pdo->prepare('SELECT id FROM addresses WHERE id = ? AND customer_id = ? LIMIT 1');
        $chk->execute([$id, (int)$customer['id']]);
        if (!$chk->fetch()) {
            Response::error('Address not found.', 404);
        }

        $validated = self::validateAddress(Validator::getJsonBody());
        if ($validated['is_default']) {
            $pdo->prepare('UPDATE addresses SET is_default = 0 WHERE customer_id = ?')->execute([(int)$customer['id']]);
        }

        $stmt = $pdo->prepare(
            'UPDATE addresses SET label = ?, full_name = ?, mobile = ?, house_no = ?, street = ?, city = ?, district = ?, state = ?, pin_code = ?, is_default = ?
             WHERE id = ? AND customer_id = ?'
        );
        $stmt->execute([
            $validated['label'],
            $validated['full_name'],
            $validated['mobile'],
            $validated['house_no'],
            $validated['street'],
            $validated['city'],
            $validated['district'],
            $validated['state'],
            $validated['pin_code'],
            $validated['is_default'],
            $id,
            (int)$customer['id'],
        ]);

        Response::success(null, 'Address updated.');
    }

    public static function delete(int $id): void
    {
        Security::verifyCsrf();
        $customer = AuthMiddleware::requireCustomer();
        $pdo      = Database::getConnection();

        $stmt = $pdo->prepare('DELETE FROM addresses WHERE id = ? AND customer_id = ?');
        $stmt->execute([$id, (int)$customer['id']]);
        if ($stmt->rowCount() === 0) {
            Response::error('Address not found.', 404);
        }
        Response::success(null, 'Address removed.');
    }

    private static function validateAddress(array $data): array
    {
        $label    = Validator::cleanString($data['label'] ?? 'Home', 60) ?: 'Home';
        $fullName = Validator::cleanString($data['full_name'] ?? '', 150);
        $mobile   = preg_replace('/\D+/', '', (string)($data['mobile'] ?? '')) ?? '';
        $houseNo  = Validator::cleanString($data['house_no'] ?? '', 120);
        $street   = Validator::cleanString($data['street'] ?? '', 200);
        $city     = Validator::cleanString($data['city'] ?? '', 120);
        $district = Validator::cleanString($data['district'] ?? '', 120);
        $state    = Validator::cleanString($data['state'] ?? '', 120);
        $pinCode  = trim((string)($data['pin_code'] ?? ''));
        $isDef    = !empty($data['is_default']) ? 1 : 0;

        $errors = [];
        if ($fullName === '') $errors['full_name'] = 'Full name is required.';
        if (!Validator::isValidIndianMobile($mobile)) $errors['mobile'] = 'Valid 10-digit Indian mobile number is required.';
        if ($houseNo === '') $errors['house_no'] = 'House/Door number is required.';
        if ($street === '') $errors['street'] = 'Street is required.';
        if ($city === '') $errors['city'] = 'City is required.';
        if ($district === '') $errors['district'] = 'District is required.';
        if ($state === '') $errors['state'] = 'State is required.';
        if (!Validator::isValidPinCode($pinCode)) $errors['pin_code'] = 'Valid 6-digit Indian PIN code is required.';

        if (!empty($errors)) {
            Response::error('Please check your address details.', 422, $errors);
        }

        return [
            'label'      => $label,
            'full_name'  => $fullName,
            'mobile'     => $mobile,
            'house_no'   => $houseNo,
            'street'     => $street,
            'city'       => $city,
            'district'   => $district,
            'state'      => $state,
            'pin_code'   => $pinCode,
            'is_default' => $isDef,
        ];
    }
}
