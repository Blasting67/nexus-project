<?php
declare(strict_types=1);

namespace CleverBackend\Utils;

use CleverBackend\Config\Env;

class Jwt
{
    public static function encode(array $payload, int $ttlSeconds = 604800): string
    {
        $now = time();
        $header = self::base64UrlEncode((string)json_encode(['alg' => 'HS256', 'typ' => 'JWT']));
        $claims = array_merge($payload, [
            'iat' => $now,
            'exp' => $now + $ttlSeconds,
            'jti' => bin2hex(random_bytes(8)),
        ]);
        $body = self::base64UrlEncode((string)json_encode($claims, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
        $signingInput = $header . '.' . $body;
        $signature = self::base64UrlEncode(hash_hmac('sha256', $signingInput, self::secret(), true));

        return $signingInput . '.' . $signature;
    }

    public static function decode(string $token): ?array
    {
        $parts = explode('.', $token);
        if (count($parts) !== 3) {
            return null;
        }

        [$header, $body, $signature] = $parts;
        if ($header === '' || $body === '' || $signature === '') {
            return null;
        }

        $expected = self::base64UrlEncode(hash_hmac('sha256', $header . '.' . $body, self::secret(), true));
        if (!hash_equals($expected, $signature)) {
            return null;
        }

        $decoded = json_decode(self::base64UrlDecode($body), true);
        if (!is_array($decoded)) {
            return null;
        }

        $exp = $decoded['exp'] ?? null;
        if (!is_int($exp) || $exp <= time()) {
            return null;
        }

        return $decoded;
    }

    private static function secret(): string
    {
        return (string)Env::get('JWT_SECRET', 'cleverkor_local_secret_key_2026');
    }

    private static function base64UrlEncode(string $data): string
    {
        return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
    }

    private static function base64UrlDecode(string $data): string
    {
        $remainder = strlen($data) % 4;
        if ($remainder > 0) {
            $data .= str_repeat('=', 4 - $remainder);
        }
        $decoded = base64_decode(strtr($data, '-_', '+/'), true);
        return $decoded === false ? '' : $decoded;
    }
}
