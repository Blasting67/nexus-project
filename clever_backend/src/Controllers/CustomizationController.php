<?php
declare(strict_types=1);

namespace CleverBackend\Controllers;

use CleverBackend\Config\Database;
use CleverBackend\Utils\Auth;
use CleverBackend\Utils\Response;
use PDO;

class CustomizationController
{
    private const ALLOWED_BANNER_STYLES = ['guilloche', 'cover', 'aurora', 'candles', 'skyline', 'waves', 'stars'];
    private const ALLOWED_FRAME_STYLES = ['none', 'solid', 'rainbow', 'pulse', 'orbit'];
    private const ALLOWED_AVATAR_SHAPES = ['circle', 'rounded', 'hexagon'];
    private const ALLOWED_PROFILE_LAYOUTS = ['credential', 'office', 'card'];
    private const ALLOWED_NAV_STYLES = ['bill', 'island', 'ticker', 'sidebar'];
    private const ALLOWED_LEARN_WORLDS = ['city', 'candles', 'island'];
    private const ALLOWED_DENSITIES = ['comfortable', 'compact'];
    private const ALLOWED_HOME_GREETINGS = ['continue', 'ready', 'market', 'custom'];
    private const ALLOWED_HOME_LESSON_BGS = ['bill', 'paper', 'ink', 'aurora', 'stars', 'candles', 'waves', 'skyline'];
    private const ALLOWED_THEMES = ['default', 'light', 'dark', 'minimal', 'terminal', 'marble', 'aurora', 'neon', 'sunset', 'ocean', 'sakura'];

    private const BOOL_FIELDS = [
        'show_level_ring' => ['show_level_ring', 'showLevelRing'],
        'glow' => ['glow'],
        'tilt' => ['tilt'],
        'show_streak_calendar' => ['show_streak_calendar', 'showStreakCalendar'],
        'show_level_journey' => ['show_level_journey', 'showLevelJourney'],
        'home_sidebar_left' => ['home_sidebar_left', 'homeSidebarLeft'],
        'home_mascot' => ['home_mascot', 'homeMascot'],
        'home_credential_cover' => ['home_credential_cover', 'homeCredentialCover'],
        'home_compact' => ['home_compact', 'homeCompact'],
    ];

    private const ENUM_FIELDS = [
        'banner_style' => ['keys' => ['banner_style', 'bannerStyle'], 'allowed' => self::ALLOWED_BANNER_STYLES, 'label' => 'estilo de portada'],
        'frame_style' => ['keys' => ['frame_style', 'frameStyle'], 'allowed' => self::ALLOWED_FRAME_STYLES, 'label' => 'estilo de marco'],
        'avatar_shape' => ['keys' => ['avatar_shape', 'avatarShape'], 'allowed' => self::ALLOWED_AVATAR_SHAPES, 'label' => 'forma de avatar'],
        'profile_layout' => ['keys' => ['profile_layout', 'profileLayout'], 'allowed' => self::ALLOWED_PROFILE_LAYOUTS, 'label' => 'diseno de perfil'],
        'nav_style' => ['keys' => ['nav_style', 'navStyle'], 'allowed' => self::ALLOWED_NAV_STYLES, 'label' => 'estilo de barra'],
        'learn_world' => ['keys' => ['learn_world', 'learnWorld'], 'allowed' => self::ALLOWED_LEARN_WORLDS, 'label' => 'mundo de aprendizaje'],
        'density' => ['keys' => ['density'], 'allowed' => self::ALLOWED_DENSITIES, 'label' => 'densidad'],
        'home_greeting' => ['keys' => ['home_greeting', 'homeGreeting'], 'allowed' => self::ALLOWED_HOME_GREETINGS, 'label' => 'tipo de saludo'],
        'home_lesson_bg' => ['keys' => ['home_lesson_bg', 'homeLessonBg'], 'allowed' => self::ALLOWED_HOME_LESSON_BGS, 'label' => 'fondo de leccion'],
    ];

    private const HEX_COLOR_FIELDS = [
        'banner_color_a' => ['banner_color_a', 'bannerColorA'],
        'banner_color_b' => ['banner_color_b', 'bannerColorB'],
        'frame_color' => ['frame_color', 'frameColor'],
    ];

    private const HOME_LAYOUT_MERGE_KEYS = [
        'homeMain' => ['homeMain', 'home_main'],
        'homeSide' => ['homeSide', 'home_side'],
        'homeHidden' => ['homeHidden', 'home_hidden'],
        'visibleStats' => ['visibleStats', 'visible_stats'],
        'pinnedAchievements' => ['pinnedAchievements', 'pinned_achievements'],
    ];

    public function getByUserId(array $params): void
    {
        $userId = $this->parseUserId($params);
        if ($userId === null) {
            return;
        }

        $pdo = Database::getConnection();
        if (!Auth::requireUser($pdo, $userId)) {
            return;
        }
        if (!$this->findUserSummary($pdo, $userId)) {
            Response::error('Usuario no encontrado', 404);
            return;
        }

        $this->ensureCustomizationRow($pdo, $userId);
        Response::success($this->fetchFullCustomization($pdo, $userId));
    }

    public function update(array $params): void
    {
        $userId = $this->parseUserId($params);
        if ($userId === null) {
            return;
        }

        $input = json_decode(file_get_contents('php://input'), true);
        if (!is_array($input)) {
            Response::error('El cuerpo de la peticion no es un JSON valido.', 422);
            return;
        }

        $pdo = Database::getConnection();
        if (!Auth::requireUser($pdo, $userId)) {
            return;
        }
        if (!$this->findUserSummary($pdo, $userId)) {
            Response::error('Usuario no encontrado', 404);
            return;
        }

        $this->ensureCustomizationRow($pdo, $userId);

        $customSets = [];
        $customValues = [];
        $userSets = [];
        $userValues = [];

        foreach (self::ENUM_FIELDS as $column => $config) {
            $match = $this->extractKey($input, $config['keys']);
            if (!$match['found']) {
                continue;
            }
            $value = $match['value'];
            if (!is_string($value) || !in_array($value, $config['allowed'], true)) {
                Response::error("El {$config['label']} no es valido.", 422);
                return;
            }
            $customSets[] = "{$column} = ?";
            $customValues[] = $value;
        }

        foreach (self::HEX_COLOR_FIELDS as $column => $keys) {
            $match = $this->extractKey($input, $keys);
            if (!$match['found']) {
                continue;
            }
            $color = $match['value'];
            if ($color === '') {
                $color = null;
            }
            if ($color !== null && (!is_string($color) || !preg_match('/^#[0-9A-Fa-f]{6}$/', $color))) {
                Response::error("El color {$column} no es valido (formato #RRGGBB).", 422);
                return;
            }
            $customSets[] = "{$column} = ?";
            $customValues[] = $color;
        }

        $speedMatch = $this->extractKey($input, ['banner_speed', 'bannerSpeed']);
        if ($speedMatch['found']) {
            $speedRaw = $speedMatch['value'];
            if (!is_numeric($speedRaw)) {
                Response::error('La velocidad del banner debe ser numerica.', 422);
                return;
            }
            $speed = round((float)$speedRaw, 2);
            if ($speed < 0.40 || $speed > 2.50) {
                Response::error('La velocidad del banner debe estar entre 0.40 y 2.50.', 422);
                return;
            }
            $customSets[] = 'banner_speed = ?';
            $customValues[] = number_format($speed, 2, '.', '');
        }

        $statusTextMatch = $this->extractKey($input, ['status_text', 'status']);
        if ($statusTextMatch['found']) {
            $rawStatus = $statusTextMatch['value'];
            if ($rawStatus !== null && !is_string($rawStatus)) {
                Response::error('El texto de estado debe ser una cadena de texto.', 422);
                return;
            }
            $statusText = trim((string)($rawStatus ?? ''));
            if (mb_strlen($statusText) > 60) {
                Response::error('El texto de estado debe tener maximo 60 caracteres.', 422);
                return;
            }
            $customSets[] = 'status_text = ?';
            $customValues[] = $statusText === '' ? null : $statusText;
        }

        $statusIconMatch = $this->extractKey($input, ['status_icon', 'statusIcon']);
        if ($statusIconMatch['found']) {
            $statusIcon = trim((string)($statusIconMatch['value'] ?? ''));
            if ($statusIcon === '' || mb_strlen($statusIcon) > 64) {
                Response::error('El icono de estado debe tener entre 1 y 64 caracteres.', 422);
                return;
            }
            $customSets[] = 'status_icon = ?';
            $customValues[] = $statusIcon;
        }

        $greetingTextMatch = $this->extractKey($input, ['home_greeting_text', 'homeGreetingText']);
        if ($greetingTextMatch['found']) {
            $rawGreeting = $greetingTextMatch['value'];
            if ($rawGreeting !== null && !is_string($rawGreeting)) {
                Response::error('El texto de saludo debe ser una cadena de texto.', 422);
                return;
            }
            $greetingText = trim((string)($rawGreeting ?? ''));
            if (mb_strlen($greetingText) > 48) {
                Response::error('El texto de saludo debe tener maximo 48 caracteres.', 422);
                return;
            }
            $customSets[] = 'home_greeting_text = ?';
            $customValues[] = $greetingText === '' ? null : $greetingText;
        }

        foreach (self::BOOL_FIELDS as $column => $keys) {
            $match = $this->extractKey($input, $keys);
            if (!$match['found']) {
                continue;
            }
            $boolVal = $this->parseBoolean($match['value']);
            if ($boolVal === null) {
                Response::error("El campo {$column} debe ser booleano.", 422);
                return;
            }
            $customSets[] = "{$column} = ?";
            $customValues[] = $boolVal ? 1 : 0;
        }

        $homeLayoutMatch = $this->extractKey($input, ['home_layout_config', 'homeLayoutConfig']);
        if ($homeLayoutMatch['found']) {
            $encoded = $this->encodeJsonConfig($homeLayoutMatch['value'], 'home_layout_config');
            if ($encoded === false) {
                return;
            }
            $customSets[] = 'home_layout_config = ?';
            $customValues[] = $encoded;
        } else {
            $mergePatch = [];
            foreach (self::HOME_LAYOUT_MERGE_KEYS as $targetKey => $aliases) {
                $aliasMatch = $this->extractKey($input, $aliases);
                if ($aliasMatch['found']) {
                    if ($aliasMatch['value'] !== null && !is_array($aliasMatch['value'])) {
                        Response::error("El campo {$targetKey} debe ser un arreglo.", 422);
                        return;
                    }
                    $mergePatch[$targetKey] = $aliasMatch['value'];
                }
            }
            if ($mergePatch !== []) {
                $stmtCurrent = $pdo->prepare('SELECT home_layout_config FROM user_customizations WHERE user_id = ?');
                $stmtCurrent->execute([$userId]);
                $rawCurrent = $stmtCurrent->fetchColumn();
                $currentConfig = is_string($rawCurrent) && $rawCurrent !== '' ? json_decode($rawCurrent, true) : [];
                if (!is_array($currentConfig)) {
                    $currentConfig = [];
                }
                $merged = array_merge($currentConfig, $mergePatch);
                $customSets[] = 'home_layout_config = ?';
                $customValues[] = json_encode($merged, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
            }
        }

        $widgetsMatch = $this->extractKey($input, ['widgets_config', 'widgets']);
        if ($widgetsMatch['found']) {
            $encoded = $this->encodeJsonConfig($widgetsMatch['value'], 'widgets_config');
            if ($encoded === false) {
                return;
            }
            $customSets[] = 'widgets_config = ?';
            $customValues[] = $encoded;
        }

        $publicProfileMatch = $this->extractKey($input, ['public_profile_config', 'publicProfile']);
        if ($publicProfileMatch['found']) {
            $encoded = $this->encodeJsonConfig($publicProfileMatch['value'], 'public_profile_config');
            if ($encoded === false) {
                return;
            }
            $customSets[] = 'public_profile_config = ?';
            $customValues[] = $encoded;
        }

        if (array_key_exists('theme', $input)) {
            $theme = $input['theme'];
            if (!is_string($theme) || !in_array($theme, self::ALLOWED_THEMES, true)) {
                Response::error('El tema no es valido.', 422);
                return;
            }
            $userSets[] = 'theme = ?';
            $userValues[] = $theme;
        }

        $accentMatch = $this->extractKey($input, ['accent_color', 'accentColor']);
        if ($accentMatch['found']) {
            $accent = $accentMatch['value'];
            if ($accent === '') {
                $accent = null;
            }
            if ($accent !== null && (!is_string($accent) || !preg_match('/^#[0-9A-Fa-f]{6}$/', $accent))) {
                Response::error('El color de acento no es valido (formato #RRGGBB).', 422);
                return;
            }
            $userSets[] = 'accent_color = ?';
            $userValues[] = $accent;
        }

        if ($customSets === [] && $userSets === []) {
            Response::error('No hay campos validos para actualizar.', 422);
            return;
        }

        if ($customSets !== []) {
            $customValues[] = $userId;
            $stmtCustom = $pdo->prepare('UPDATE user_customizations SET ' . implode(', ', $customSets) . ' WHERE user_id = ?');
            $stmtCustom->execute($customValues);
        }

        if ($userSets !== []) {
            $userValues[] = $userId;
            $stmtUser = $pdo->prepare('UPDATE users SET ' . implode(', ', $userSets) . ' WHERE id = ?');
            $stmtUser->execute($userValues);
        }

        Response::success($this->fetchFullCustomization($pdo, $userId), 'Personalizacion actualizada');
    }

    public function reset(array $params): void
    {
        $userId = $this->parseUserId($params);
        if ($userId === null) {
            return;
        }

        $pdo = Database::getConnection();
        if (!Auth::requireUser($pdo, $userId)) {
            return;
        }
        if (!$this->findUserSummary($pdo, $userId)) {
            Response::error('Usuario no encontrado', 404);
            return;
        }

        $pdo->beginTransaction();
        try {
            $pdo->prepare('DELETE FROM user_customizations WHERE user_id = ?')->execute([$userId]);
            $pdo->prepare('INSERT INTO user_customizations (user_id) VALUES (?)')->execute([$userId]);
            $pdo->commit();
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            Response::error('No se pudo restablecer la personalizacion.', 500);
            return;
        }

        Response::success($this->fetchFullCustomization($pdo, $userId), 'Personalizacion restablecida');
    }

    public function listOwnedItems(array $params): void
    {
        $userId = $this->parseUserId($params);
        if ($userId === null) {
            return;
        }

        $pdo = Database::getConnection();
        if (!Auth::requireUser($pdo, $userId)) {
            return;
        }
        if (!$this->findUserSummary($pdo, $userId)) {
            Response::error('Usuario no encontrado', 404);
            return;
        }

        Response::success($this->fetchOwnedItemRows($pdo, $userId));
    }

    public function addOwnedItem(array $params): void
    {
        $userId = $this->parseUserId($params);
        if ($userId === null) {
            return;
        }

        $input = json_decode(file_get_contents('php://input'), true);
        if (!is_array($input)) {
            Response::error('El cuerpo de la peticion no es un JSON valido.', 422);
            return;
        }

        $match = $this->extractKey($input, ['item_key', 'itemKey']);
        $itemKey = trim((string)($match['value'] ?? ''));
        if ($itemKey === '' || !preg_match('/^[A-Za-z0-9:_\-]{1,64}$/', $itemKey)) {
            Response::error('El item_key no es valido.', 422);
            return;
        }

        $pdo = Database::getConnection();
        if (!Auth::requireUser($pdo, $userId)) {
            return;
        }
        if (!$this->findUserSummary($pdo, $userId)) {
            Response::error('Usuario no encontrado', 404);
            return;
        }

        $stmt = $pdo->prepare('INSERT IGNORE INTO user_owned_items (user_id, item_key) VALUES (?, ?)');
        $stmt->execute([$userId, $itemKey]);

        $statusCode = $stmt->rowCount() > 0 ? 201 : 200;
        $message = $statusCode === 201 ? 'Elemento desbloqueado' : 'El elemento ya estaba desbloqueado';

        Response::success($this->fetchOwnedItemRows($pdo, $userId), $message, $statusCode);
    }

    public function removeOwnedItem(array $params): void
    {
        $userId = $this->parseUserId($params);
        if ($userId === null) {
            return;
        }

        $rawKey = urldecode((string)($params['itemKey'] ?? ''));
        $itemKey = trim($rawKey);
        if ($itemKey === '' || !preg_match('/^[A-Za-z0-9:_\-]{1,64}$/', $itemKey)) {
            Response::error('El item_key no es valido.', 422);
            return;
        }

        $pdo = Database::getConnection();
        if (!Auth::requireUser($pdo, $userId)) {
            return;
        }
        if (!$this->findUserSummary($pdo, $userId)) {
            Response::error('Usuario no encontrado', 404);
            return;
        }

        $stmt = $pdo->prepare('DELETE FROM user_owned_items WHERE user_id = ? AND item_key = ?');
        $stmt->execute([$userId, $itemKey]);

        Response::success($this->fetchOwnedItemRows($pdo, $userId), 'Elemento eliminado');
    }

    private function parseUserId(array $params): ?int
    {
        $id = (int)($params['id'] ?? 0);
        if ($id <= 0) {
            Response::error('Identificador de usuario invalido', 422);
            return null;
        }
        return $id;
    }

    private function findUserSummary(PDO $pdo, int $userId): array|false
    {
        $stmt = $pdo->prepare('SELECT id, theme, accent_color FROM users WHERE id = ? LIMIT 1');
        $stmt->execute([$userId]);
        return $stmt->fetch();
    }

    private function ensureCustomizationRow(PDO $pdo, int $userId): void
    {
        $stmt = $pdo->prepare('INSERT IGNORE INTO user_customizations (user_id) VALUES (?)');
        $stmt->execute([$userId]);
    }

    private function fetchFullCustomization(PDO $pdo, int $userId): array
    {
        $stmtCustom = $pdo->prepare('SELECT * FROM user_customizations WHERE user_id = ? LIMIT 1');
        $stmtCustom->execute([$userId]);
        $row = $stmtCustom->fetch() ?: [];

        $userRow = $this->findUserSummary($pdo, $userId) ?: [];

        $stmtOwned = $pdo->prepare('SELECT item_key FROM user_owned_items WHERE user_id = ? ORDER BY unlocked_at ASC, id ASC');
        $stmtOwned->execute([$userId]);
        $ownedItems = $stmtOwned->fetchAll(PDO::FETCH_COLUMN);

        return $this->buildCustomizationPayload($row, $userRow, $ownedItems);
    }

    private function fetchOwnedItemRows(PDO $pdo, int $userId): array
    {
        $stmt = $pdo->prepare('SELECT id, user_id, item_key, unlocked_at FROM user_owned_items WHERE user_id = ? ORDER BY unlocked_at ASC, id ASC');
        $stmt->execute([$userId]);
        $rows = $stmt->fetchAll();

        return array_map(static fn (array $row): array => [
            'id' => (int)$row['id'],
            'user_id' => (int)$row['user_id'],
            'item_key' => $row['item_key'],
            'unlocked_at' => $row['unlocked_at'],
        ], $rows);
    }

    private function buildCustomizationPayload(array $row, array $userRow, array $ownedItems): array
    {
        return [
            'user_id' => (int)($row['user_id'] ?? $userRow['id'] ?? 0),
            'banner_style' => $row['banner_style'] ?? 'guilloche',
            'banner_color_a' => $row['banner_color_a'] ?? null,
            'banner_color_b' => $row['banner_color_b'] ?? null,
            'banner_speed' => isset($row['banner_speed']) ? (float)$row['banner_speed'] : 1.0,
            'frame_style' => $row['frame_style'] ?? 'solid',
            'frame_color' => $row['frame_color'] ?? null,
            'avatar_shape' => $row['avatar_shape'] ?? 'circle',
            'show_level_ring' => (bool)($row['show_level_ring'] ?? true),
            'status_text' => $row['status_text'] ?? null,
            'status_icon' => $row['status_icon'] ?? 'fa-solid fa-book-open',
            'profile_layout' => $row['profile_layout'] ?? 'credential',
            'nav_style' => $row['nav_style'] ?? 'bill',
            'learn_world' => $row['learn_world'] ?? 'city',
            'density' => $row['density'] ?? 'comfortable',
            'glow' => (bool)($row['glow'] ?? true),
            'tilt' => (bool)($row['tilt'] ?? true),
            'show_streak_calendar' => (bool)($row['show_streak_calendar'] ?? false),
            'show_level_journey' => (bool)($row['show_level_journey'] ?? false),
            'home_greeting' => $row['home_greeting'] ?? 'continue',
            'home_greeting_text' => $row['home_greeting_text'] ?? null,
            'home_lesson_bg' => $row['home_lesson_bg'] ?? 'bill',
            'home_sidebar_left' => (bool)($row['home_sidebar_left'] ?? false),
            'home_mascot' => (bool)($row['home_mascot'] ?? true),
            'home_credential_cover' => (bool)($row['home_credential_cover'] ?? false),
            'home_compact' => (bool)($row['home_compact'] ?? false),
            'home_layout_config' => $this->decodeJsonField($row['home_layout_config'] ?? null),
            'widgets_config' => $this->decodeJsonField($row['widgets_config'] ?? null),
            'public_profile_config' => $this->decodeJsonField($row['public_profile_config'] ?? null),
            'updated_at' => $row['updated_at'] ?? null,
            'theme' => $userRow['theme'] ?? 'default',
            'accent_color' => $userRow['accent_color'] ?? null,
            'owned' => array_values($ownedItems),
        ];
    }

    private function decodeJsonField(mixed $raw): ?array
    {
        if (!is_string($raw) || trim($raw) === '') {
            return null;
        }
        $decoded = json_decode($raw, true);
        return is_array($decoded) ? $decoded : null;
    }

    private function encodeJsonConfig(mixed $value, string $fieldName): string|null|false
    {
        if ($value === null) {
            return null;
        }
        if (is_string($value)) {
            $decoded = json_decode($value, true);
            if (!is_array($decoded) && json_last_error() !== JSON_ERROR_NONE) {
                Response::error("El campo {$fieldName} debe ser un objeto JSON valido o null.", 422);
                return false;
            }
            $value = $decoded;
        }
        if (!is_array($value)) {
            Response::error("El campo {$fieldName} debe ser un objeto/arreglo JSON valido o null.", 422);
            return false;
        }
        return json_encode($value, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    }

    private function extractKey(array $input, array $keys): array
    {
        foreach ($keys as $key) {
            if (array_key_exists($key, $input)) {
                return ['found' => true, 'value' => $input[$key]];
            }
        }
        return ['found' => false, 'value' => null];
    }

    private function parseBoolean(mixed $value): ?bool
    {
        if (is_bool($value)) {
            return $value;
        }
        if (is_int($value)) {
            return match ($value) {
                1 => true,
                0 => false,
                default => null,
            };
        }
        if (is_string($value)) {
            $trimmed = strtolower(trim($value));
            if ($trimmed === '') {
                return null;
            }
            return filter_var($trimmed, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
        }
        return null;
    }
}
