<?php
declare(strict_types=1);

namespace CleverBackend\Utils;

use PDO;

class Auth
{
    public const TOKEN_TTL_SECONDS = 604800;

    public static function extractBearerToken(): ?string
    {
        $header = $_SERVER['HTTP_AUTHORIZATION']
            ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION']
            ?? null;

        if (!$header && function_exists('getallheaders')) {
            foreach (getallheaders() as $key => $value) {
                if (strcasecmp((string)$key, 'Authorization') === 0) {
                    $header = (string)$value;
                    break;
                }
            }
        }

        if (!is_string($header) || !preg_match('/^\s*Bearer\s+(.+?)\s*$/i', $header, $matches)) {
            return null;
        }

        return $matches[1] !== '' ? $matches[1] : null;
    }

    public static function issueToken(PDO $pdo, int $userId, string $role): string
    {
        $token = Jwt::encode([
            'sub' => $userId,
            'role' => $role,
        ], self::TOKEN_TTL_SECONDS);

        $hash = hash('sha256', $token);
        $expiresAt = date('Y-m-d H:i:s', time() + self::TOKEN_TTL_SECONDS);

        $stmt = $pdo->prepare(
            "INSERT INTO user_tokens (user_id, token_hash, token_type, expires_at) VALUES (?, ?, 'ACCESS', ?)"
        );
        $stmt->execute([$userId, $hash, $expiresAt]);

        return $token;
    }

    public static function requireUser(PDO $pdo, ?int $targetUserId = null, bool $requireAdmin = false): ?array
    {
        $token = self::extractBearerToken();
        if ($token === null) {
            Response::error('Sesion no valida o expirada.', 401);
            return null;
        }

        $claims = Jwt::decode($token);
        if (!$claims || !isset($claims['sub'])) {
            Response::error('Sesion no valida o expirada.', 401);
            return null;
        }

        $hash = hash('sha256', $token);
        $stmt = $pdo->prepare(
            "SELECT ut.user_id, ut.token_hash, ut.expires_at, ut.revoked_at, u.role, u.is_active
             FROM user_tokens ut
             INNER JOIN users u ON u.id = ut.user_id
             WHERE ut.token_hash = ? AND ut.token_type = 'ACCESS'
             LIMIT 1"
        );
        $stmt->execute([$hash]);
        $row = $stmt->fetch();

        if (
            !$row ||
            (int)$row['user_id'] !== (int)$claims['sub'] ||
            $row['revoked_at'] !== null ||
            strtotime((string)$row['expires_at']) <= time() ||
            !(bool)$row['is_active']
        ) {
            Response::error('Sesion no valida o expirada.', 401);
            return null;
        }

        if ($requireAdmin && $row['role'] !== 'admin') {
            Response::error('No tienes permisos para esta accion.', 403);
            return null;
        }

        if ($targetUserId !== null && (int)$row['user_id'] !== $targetUserId && $row['role'] !== 'admin') {
            Response::error('No tienes permisos para acceder a este recurso.', 403);
            return null;
        }

        return [
            'id' => (int)$row['user_id'],
            'role' => $row['role'],
            'token_hash' => $row['token_hash'],
        ];
    }

    public static function revokeCurrentToken(PDO $pdo): bool
    {
        $token = self::extractBearerToken();
        if ($token === null) {
            return false;
        }

        $hash = hash('sha256', $token);
        $stmt = $pdo->prepare(
            "UPDATE user_tokens SET revoked_at = NOW() WHERE token_hash = ? AND revoked_at IS NULL"
        );
        $stmt->execute([$hash]);

        return $stmt->rowCount() > 0;
    }

    public static function revokeAllUserTokens(PDO $pdo, int $userId, ?string $exceptHash = null): void
    {
        if ($exceptHash !== null) {
            $stmt = $pdo->prepare(
                "UPDATE user_tokens SET revoked_at = NOW() WHERE user_id = ? AND token_hash <> ? AND revoked_at IS NULL"
            );
            $stmt->execute([$userId, $exceptHash]);
            return;
        }

        $stmt = $pdo->prepare(
            "UPDATE user_tokens SET revoked_at = NOW() WHERE user_id = ? AND revoked_at IS NULL"
        );
        $stmt->execute([$userId]);
    }

    public static function touchDailyStreak(PDO $pdo, int $userId): array
    {
        $stmt = $pdo->prepare('SELECT streak, last_active_date FROM users WHERE id = ? LIMIT 1');
        $stmt->execute([$userId]);
        $row = $stmt->fetch();

        $today = date('Y-m-d');
        $yesterday = date('Y-m-d', strtotime('-1 day'));

        $currentStreak = max(1, (int)($row['streak'] ?? 1));
        $lastActive = $row['last_active_date'] ?? null;

        if ($lastActive === $today) {
            $newStreak = $currentStreak;
        } elseif ($lastActive === $yesterday) {
            $newStreak = $currentStreak + 1;
        } else {
            $newStreak = 1;
        }

        if ($lastActive !== $today || (int)($row['streak'] ?? 0) !== $newStreak) {
            $upd = $pdo->prepare('UPDATE users SET streak = ?, last_active_date = ? WHERE id = ?');
            $upd->execute([$newStreak, $today, $userId]);
        }

        return [
            'streak' => $newStreak,
            'last_active_date' => $today,
        ];
    }
}
