<?php
declare(strict_types=1);

namespace CleverBackend\Controllers;

use CleverBackend\Config\Database;
use CleverBackend\Utils\Auth;
use CleverBackend\Utils\Response;
use PDO;

class ProgressController
{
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
        $userRow = $this->findUserStatsRow($pdo, $userId);
        if (!$userRow) {
            Response::error('Usuario no encontrado', 404);
            return;
        }

        $modulesData = $this->fetchModuleProgressData($pdo, $userId);

        Response::success([
            'stats' => $this->formatStats($userRow),
            'module_progress' => $modulesData['module_progress'],
            'lesson_surveys' => $modulesData['lesson_surveys'],
            'checkpoints' => $this->fetchCheckpoints($pdo, $userId),
            'quiz_progress' => $this->fetchQuizProgress($pdo, $userId),
            'activity' => $this->fetchActivityLogs($pdo, $userId),
            'interests' => $this->fetchInterests($pdo, $userId),
            'diagnostic' => $this->fetchLatestDiagnostic($pdo, $userId),
            'tutorials' => $this->fetchTutorials($pdo, $userId),
        ]);
    }

    public function updateStats(array $params): void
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
        if (!$this->findUserStatsRow($pdo, $userId)) {
            Response::error('Usuario no encontrado', 404);
            return;
        }

        $sets = [];
        $values = [];

        $intBounds = [
            'level' => ['keys' => ['level'], 'min' => 1],
            'xp' => ['keys' => ['xp'], 'min' => 0],
            'xp_to_next' => ['keys' => ['xp_to_next', 'xpToNext'], 'min' => 1],
            'coins' => ['keys' => ['coins'], 'min' => 0],
            'streak' => ['keys' => ['streak'], 'min' => 0],
        ];

        foreach ($intBounds as $column => $cfg) {
            $match = $this->extractKey($input, $cfg['keys']);
            if (!$match['found']) {
                continue;
            }
            if (!is_numeric($match['value'])) {
                Response::error("El campo {$column} debe ser numerico.", 422);
                return;
            }
            $val = (int)$match['value'];
            if ($val < $cfg['min']) {
                Response::error("El campo {$column} debe ser mayor o igual a {$cfg['min']}.", 422);
                return;
            }
            $sets[] = "{$column} = ?";
            $values[] = $val;
        }

        $labelMatch = $this->extractKey($input, ['level_label', 'levelLabel']);
        if ($labelMatch['found']) {
            $label = trim((string)($labelMatch['value'] ?? ''));
            if ($label === '' || mb_strlen($label) > 32) {
                Response::error('La etiqueta de nivel debe tener entre 1 y 32 caracteres.', 422);
                return;
            }
            $sets[] = 'level_label = ?';
            $values[] = $label;
        }

        $styleMatch = $this->extractKey($input, ['learning_style', 'learningStyle']);
        if ($styleMatch['found']) {
            $rawStyle = $styleMatch['value'];
            if ($rawStyle !== null && !is_string($rawStyle)) {
                Response::error('El estilo de aprendizaje debe ser una cadena de texto.', 422);
                return;
            }
            $style = trim((string)($rawStyle ?? ''));
            if (mb_strlen($style) > 64) {
                Response::error('El estilo de aprendizaje debe tener maximo 64 caracteres.', 422);
                return;
            }
            $sets[] = 'learning_style = ?';
            $values[] = $style === '' ? null : $style;
        }

        $dateMatch = $this->extractKey($input, ['last_active_date', 'lastActiveDate']);
        if ($dateMatch['found']) {
            $rawDate = $dateMatch['value'];
            if ($rawDate === null || $rawDate === '') {
                $sets[] = 'last_active_date = ?';
                $values[] = null;
            } elseif (is_string($rawDate) && preg_match('/^\d{4}-\d{2}-\d{2}$/', $rawDate)) {
                $sets[] = 'last_active_date = ?';
                $values[] = $rawDate;
            } else {
                Response::error('La fecha de actividad debe tener formato YYYY-MM-DD.', 422);
                return;
            }
        }

        $boolColumns = [
            'onboarding_completed' => ['onboarding_completed', 'onboardingCompleted'],
            'diagnostico_completed' => ['diagnostico_completed', 'diagnosticoCompleted'],
        ];

        foreach ($boolColumns as $column => $keys) {
            $match = $this->extractKey($input, $keys);
            if (!$match['found']) {
                continue;
            }
            $parsed = $this->parseBoolean($match['value']);
            if ($parsed === null) {
                Response::error("El campo {$column} debe ser booleano.", 422);
                return;
            }
            $sets[] = "{$column} = ?";
            $values[] = $parsed ? 1 : 0;
        }

        if ($sets === []) {
            Response::error('No hay campos validos para actualizar.', 422);
            return;
        }

        $values[] = $userId;
        $stmt = $pdo->prepare('UPDATE users SET ' . implode(', ', $sets) . ' WHERE id = ?');
        $stmt->execute($values);

        $updated = $this->findUserStatsRow($pdo, $userId);
        Response::success($this->formatStats($updated ?: []), 'Progreso actualizado');
    }

    public function saveModule(array $params): void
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

        $catMatch = $this->extractKey($input, ['category_id', 'categoryId']);
        $categoryId = trim((string)($catMatch['value'] ?? ''));
        if ($categoryId === '' || !preg_match('/^[A-Za-z0-9_\-]{1,32}$/', $categoryId)) {
            Response::error('El category_id no es valido.', 422);
            return;
        }

        $modMatch = $this->extractKey($input, ['module_index', 'moduleIndex']);
        if (!$modMatch['found'] || !is_numeric($modMatch['value'])) {
            Response::error('El module_index debe ser un numero entero.', 422);
            return;
        }
        $moduleIndex = (int)$modMatch['value'];
        if ($moduleIndex < 0) {
            Response::error('El module_index debe ser mayor o igual a 0.', 422);
            return;
        }

        $score = null;
        $scoreMatch = $this->extractKey($input, ['score']);
        if ($scoreMatch['found'] && $scoreMatch['value'] !== null) {
            if (!is_numeric($scoreMatch['value'])) {
                Response::error('El campo score debe ser numerico.', 422);
                return;
            }
            $score = (int)$scoreMatch['value'];
        }

        $clarity = null;
        $clarityMatch = $this->extractKey($input, ['clarity_rating', 'clarity']);
        if ($clarityMatch['found'] && $clarityMatch['value'] !== null) {
            if (!is_numeric($clarityMatch['value'])) {
                Response::error('El campo clarity_rating debe ser numerico.', 422);
                return;
            }
            $clarity = (int)$clarityMatch['value'];
            if ($clarity < 1 || $clarity > 5) {
                Response::error('La calificacion de claridad debe estar entre 1 y 5.', 422);
                return;
            }
        }

        $nextStep = null;
        $nextStepMatch = $this->extractKey($input, ['next_step_choice', 'nextStep']);
        if ($nextStepMatch['found'] && $nextStepMatch['value'] !== null) {
            $nextStep = trim((string)$nextStepMatch['value']);
            if (mb_strlen($nextStep) > 120) {
                Response::error('La eleccion del siguiente paso debe tener maximo 120 caracteres.', 422);
                return;
            }
            if ($nextStep === '') {
                $nextStep = null;
            }
        }

        $notes = null;
        $notesMatch = $this->extractKey($input, ['practice_notes', 'practiceNotes']);
        if ($notesMatch['found'] && $notesMatch['value'] !== null) {
            $notes = trim((string)$notesMatch['value']);
            if ($notes === '') {
                $notes = null;
            }
        }

        $pdo = Database::getConnection();
        if (!Auth::requireUser($pdo, $userId)) {
            return;
        }
        if (!$this->findUserStatsRow($pdo, $userId)) {
            Response::error('Usuario no encontrado', 404);
            return;
        }

        $stmt = $pdo->prepare(
            'INSERT INTO user_progress (user_id, category_id, module_index, score, clarity_rating, next_step_choice, practice_notes)
             VALUES (?, ?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
               score = COALESCE(VALUES(score), score),
               clarity_rating = COALESCE(VALUES(clarity_rating), clarity_rating),
               next_step_choice = COALESCE(VALUES(next_step_choice), next_step_choice),
               practice_notes = COALESCE(VALUES(practice_notes), practice_notes)'
        );
        $stmt->execute([$userId, $categoryId, $moduleIndex, $score, $clarity, $nextStep, $notes]);
        Auth::touchDailyStreak($pdo, $userId);

        Response::success($this->fetchModuleProgressData($pdo, $userId), 'Modulo guardado');
    }

    public function getLessonCheckpoint(array $params): void
    {
        $userId = $this->parseUserId($params);
        if ($userId === null) {
            return;
        }

        $lessonId = $this->parseLessonId($params);
        if ($lessonId === null) {
            return;
        }

        $pdo = Database::getConnection();
        if (!Auth::requireUser($pdo, $userId)) {
            return;
        }
        if (!$this->findUserStatsRow($pdo, $userId)) {
            Response::error('Usuario no encontrado', 404);
            return;
        }

        $stmt = $pdo->prepare('SELECT * FROM user_lesson_checkpoints WHERE user_id = ? AND lesson_id = ? LIMIT 1');
        $stmt->execute([$userId, $lessonId]);
        $row = $stmt->fetch();

        Response::success($row ? $this->formatCheckpointRow($row) : null);
    }

    public function saveLessonCheckpoint(array $params): void
    {
        $userId = $this->parseUserId($params);
        if ($userId === null) {
            return;
        }

        $lessonId = $this->parseLessonId($params);
        if ($lessonId === null) {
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
        if (!$this->findUserStatsRow($pdo, $userId)) {
            Response::error('Usuario no encontrado', 404);
            return;
        }

        $stepMatch = $this->extractKey($input, ['step', 'current_step', 'currentStep']);
        $step = $stepMatch['found'] && is_numeric($stepMatch['value']) ? max(0, (int)$stepMatch['value']) : 0;

        $furthestMatch = $this->extractKey($input, ['furthest', 'furthest_step', 'furthestStep']);
        $furthest = $furthestMatch['found'] && is_numeric($furthestMatch['value']) ? max($step, (int)$furthestMatch['value']) : $step;

        $totalMatch = $this->extractKey($input, ['total_steps', 'totalSteps']);
        $totalSteps = $totalMatch['found'] && is_numeric($totalMatch['value']) ? max(0, (int)$totalMatch['value']) : 0;

        $checksMatch = $this->extractKey($input, ['checks', 'completed_checks', 'completedChecks']);
        $checks = [];
        if ($checksMatch['found']) {
            if (!is_array($checksMatch['value'])) {
                Response::error('El campo checks debe ser un arreglo.', 422);
                return;
            }
            $checks = array_values(array_unique(array_map('strval', $checksMatch['value'])));
        }

        $planMatch = $this->extractKey($input, ['plan', 'plan_state', 'planState']);
        $plan = [];
        if ($planMatch['found']) {
            if (!is_array($planMatch['value'])) {
                Response::error('El campo plan debe ser un arreglo.', 422);
                return;
            }
            $plan = array_values(array_map(static fn (mixed $v): bool => (bool)$v, $planMatch['value']));
        }

        $selfMatch = $this->extractKey($input, ['self', 'self_check_state', 'selfCheckState']);
        $self = [];
        if ($selfMatch['found']) {
            if (!is_array($selfMatch['value'])) {
                Response::error('El campo self debe ser un arreglo.', 422);
                return;
            }
            $self = array_values(array_map(static fn (mixed $v): bool => (bool)$v, $selfMatch['value']));
        }

        $completedMatch = $this->extractKey($input, ['is_completed', 'isCompleted']);
        $isCompleted = $completedMatch['found'] ? (bool)$this->parseBoolean($completedMatch['value']) : false;

        $stmt = $pdo->prepare(
            'INSERT INTO user_lesson_checkpoints (user_id, lesson_id, current_step, furthest_step, total_steps, completed_checks, plan_state, self_check_state, is_completed)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
               current_step = VALUES(current_step),
               furthest_step = GREATEST(furthest_step, VALUES(furthest_step)),
               total_steps = GREATEST(total_steps, VALUES(total_steps)),
               completed_checks = VALUES(completed_checks),
               plan_state = VALUES(plan_state),
               self_check_state = VALUES(self_check_state),
               is_completed = GREATEST(is_completed, VALUES(is_completed))'
        );
        $stmt->execute([
            $userId,
            $lessonId,
            $step,
            $furthest,
            $totalSteps,
            json_encode($checks, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
            json_encode($plan, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
            json_encode($self, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
            $isCompleted ? 1 : 0,
        ]);
        Auth::touchDailyStreak($pdo, $userId);

        $stmtFetch = $pdo->prepare('SELECT * FROM user_lesson_checkpoints WHERE user_id = ? AND lesson_id = ? LIMIT 1');
        $stmtFetch->execute([$userId, $lessonId]);
        $saved = $stmtFetch->fetch();

        Response::success($saved ? $this->formatCheckpointRow($saved) : null, 'Avance guardado');
    }

    public function saveQuiz(array $params): void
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

        $scope = (string)($input['scope'] ?? '');
        if (!in_array($scope, ['lesson', 'topic'], true)) {
            Response::error('El campo scope debe ser lesson o topic.', 422);
            return;
        }

        $keyMatch = $this->extractKey($input, ['record_key', 'recordKey']);
        $recordKey = trim((string)($keyMatch['value'] ?? ''));
        if ($recordKey === '' || !preg_match('/^[A-Za-z0-9._\-]{1,32}$/', $recordKey)) {
            Response::error('El record_key no es valido.', 422);
            return;
        }

        $attempts = max(0, (int)($input['attempts'] ?? 0));
        $best = max(0, (int)($input['best'] ?? 0));
        $last = max(0, (int)($input['last'] ?? 0));
        $total = max(0, (int)($input['total'] ?? 0));
        $passed = (bool)($this->parseBoolean($input['passed'] ?? false) ?? false);

        $missed = [];
        if (array_key_exists('missed', $input)) {
            if (!is_array($input['missed'])) {
                Response::error('El campo missed debe ser un arreglo.', 422);
                return;
            }
            $missed = array_values(array_map('strval', $input['missed']));
        }

        $pdo = Database::getConnection();
        if (!Auth::requireUser($pdo, $userId)) {
            return;
        }
        if (!$this->findUserStatsRow($pdo, $userId)) {
            Response::error('Usuario no encontrado', 404);
            return;
        }

        $stmt = $pdo->prepare(
            'INSERT INTO user_quiz_progress (user_id, scope, record_key, attempts, best_score, last_score, total_questions, passed, missed_questions)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
               attempts = GREATEST(attempts, VALUES(attempts)),
               best_score = GREATEST(best_score, VALUES(best_score)),
               last_score = VALUES(last_score),
               total_questions = GREATEST(total_questions, VALUES(total_questions)),
               passed = GREATEST(passed, VALUES(passed)),
               missed_questions = VALUES(missed_questions)'
        );
        $stmt->execute([
            $userId,
            $scope,
            $recordKey,
            $attempts,
            $best,
            $last,
            $total,
            $passed ? 1 : 0,
            json_encode($missed, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
        ]);

        Response::success($this->fetchQuizProgress($pdo, $userId), 'Resultado guardado');
    }

    public function logActivity(array $params): void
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

        $descMatch = $this->extractKey($input, ['description', 'text']);
        $description = trim((string)($descMatch['value'] ?? ''));
        if ($description === '' || mb_strlen($description) > 255) {
            Response::error('La descripcion debe tener entre 1 y 255 caracteres.', 422);
            return;
        }

        $pdo = Database::getConnection();
        if (!Auth::requireUser($pdo, $userId)) {
            return;
        }
        if (!$this->findUserStatsRow($pdo, $userId)) {
            Response::error('Usuario no encontrado', 404);
            return;
        }

        $stmt = $pdo->prepare('INSERT INTO user_activity_logs (user_id, description) VALUES (?, ?)');
        $stmt->execute([$userId, $description]);
        $logId = (int)$pdo->lastInsertId();

        Response::success([
            'id' => $logId,
            'text' => $description,
            'date' => time() * 1000,
        ], 'Actividad registrada', 201);
    }

    public function getInterests(array $params): void
    {
        $userId = $this->parseUserId($params);
        if ($userId === null) {
            return;
        }

        $pdo = Database::getConnection();
        if (!Auth::requireUser($pdo, $userId)) {
            return;
        }
        if (!$this->findUserStatsRow($pdo, $userId)) {
            Response::error('Usuario no encontrado', 404);
            return;
        }

        Response::success($this->fetchInterests($pdo, $userId));
    }

    public function saveInterests(array $params): void
    {
        $userId = $this->parseUserId($params);
        if ($userId === null) {
            return;
        }

        $input = json_decode(file_get_contents('php://input'), true);
        if (!is_array($input) || !isset($input['interests']) || !is_array($input['interests'])) {
            Response::error('Debes enviar un arreglo de intereses.', 422);
            return;
        }

        $clean = [];
        foreach ($input['interests'] as $raw) {
            $cat = trim((string)$raw);
            if ($cat === '' || !preg_match('/^[A-Za-z0-9_\-]{1,32}$/', $cat)) {
                Response::error('Uno de los intereses no es valido.', 422);
                return;
            }
            if (!in_array($cat, $clean, true)) {
                $clean[] = $cat;
            }
        }

        if ($clean === [] || count($clean) > 20) {
            Response::error('Selecciona entre 1 y 20 intereses.', 422);
            return;
        }

        $pdo = Database::getConnection();
        if (!Auth::requireUser($pdo, $userId)) {
            return;
        }
        if (!$this->findUserStatsRow($pdo, $userId)) {
            Response::error('Usuario no encontrado', 404);
            return;
        }

        $pdo->beginTransaction();
        try {
            $pdo->prepare('DELETE FROM user_interests WHERE user_id = ?')->execute([$userId]);
            $ins = $pdo->prepare('INSERT INTO user_interests (user_id, category_id) VALUES (?, ?)');
            foreach ($clean as $cat) {
                $ins->execute([$userId, $cat]);
            }
            $pdo->commit();
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            Response::error('No se pudieron guardar los intereses.', 500);
            return;
        }

        Response::success($this->fetchInterests($pdo, $userId), 'Intereses guardados');
    }

    public function listDiagnostics(array $params): void
    {
        $userId = $this->parseUserId($params);
        if ($userId === null) {
            return;
        }

        $pdo = Database::getConnection();
        if (!Auth::requireUser($pdo, $userId)) {
            return;
        }
        if (!$this->findUserStatsRow($pdo, $userId)) {
            Response::error('Usuario no encontrado', 404);
            return;
        }

        $stmt = $pdo->prepare('SELECT * FROM user_diagnostics WHERE user_id = ? ORDER BY id DESC LIMIT 20');
        $stmt->execute([$userId]);
        $rows = $stmt->fetchAll();

        Response::success(array_map(fn (array $row): array => $this->formatDiagnosticRow($row), $rows));
    }

    public function saveDiagnostic(array $params): void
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

        $catMatch = $this->extractKey($input, ['category', 'category_id', 'categoryId']);
        $categoryId = trim((string)($catMatch['value'] ?? 'curso'));
        if ($categoryId === '' || !preg_match('/^[A-Za-z0-9_\-]{1,32}$/', $categoryId)) {
            Response::error('La categoria del diagnostico no es valida.', 422);
            return;
        }

        $knowledgeMatch = $this->extractKey($input, ['knowledge', 'knowledge_score', 'knowledgeScore']);
        $analyticalMatch = $this->extractKey($input, ['analyticalThinking', 'analytical_score', 'analyticalScore']);
        $decisionMatch = $this->extractKey($input, ['decisionMaking', 'decision_score', 'decisionScore']);
        $knowledge = max(0, min(100, (int)($knowledgeMatch['value'] ?? 0)));
        $analytical = max(0, min(100, (int)($analyticalMatch['value'] ?? 0)));
        $decision = max(0, min(100, (int)($decisionMatch['value'] ?? 0)));

        $levelMatch = $this->extractKey($input, ['level', 'level_assigned', 'levelAssigned']);
        $level = (string)($levelMatch['value'] ?? 'Principiante');
        if (!in_array($level, ['Principiante', 'Intermedio', 'Avanzado'], true)) {
            Response::error('El nivel asignado no es valido.', 422);
            return;
        }

        $details = [];
        foreach (['score', 'total', 'unknown', 'topics', 'startLesson', 'profile'] as $extraKey) {
            if (array_key_exists($extraKey, $input)) {
                $details[$extraKey] = $input[$extraKey];
            }
        }

        $pdo = Database::getConnection();
        if (!Auth::requireUser($pdo, $userId)) {
            return;
        }
        if (!$this->findUserStatsRow($pdo, $userId)) {
            Response::error('Usuario no encontrado', 404);
            return;
        }

        $stmt = $pdo->prepare(
            'INSERT INTO user_diagnostics (user_id, category_id, knowledge_score, analytical_score, decision_score, level_assigned, details_json)
             VALUES (?, ?, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([
            $userId,
            $categoryId,
            $knowledge,
            $analytical,
            $decision,
            $level,
            $details === [] ? null : json_encode($details, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
        ]);
        $diagId = (int)$pdo->lastInsertId();

        $pdo->prepare('UPDATE users SET diagnostico_completed = 1 WHERE id = ?')->execute([$userId]);
        Auth::touchDailyStreak($pdo, $userId);

        $stmtFetch = $pdo->prepare('SELECT * FROM user_diagnostics WHERE id = ? LIMIT 1');
        $stmtFetch->execute([$diagId]);
        $row = $stmtFetch->fetch();

        Response::success($row ? $this->formatDiagnosticRow($row) : null, 'Diagnostico guardado', 201);
    }

    public function listTutorials(array $params): void
    {
        $userId = $this->parseUserId($params);
        if ($userId === null) {
            return;
        }

        $pdo = Database::getConnection();
        if (!Auth::requireUser($pdo, $userId)) {
            return;
        }
        if (!$this->findUserStatsRow($pdo, $userId)) {
            Response::error('Usuario no encontrado', 404);
            return;
        }

        Response::success($this->fetchTutorials($pdo, $userId));
    }

    public function completeTutorial(array $params): void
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

        $keyMatch = $this->extractKey($input, ['page_key', 'pageKey']);
        $pageKey = trim((string)($keyMatch['value'] ?? ''));
        if ($pageKey === '' || !preg_match('/^[A-Za-z0-9_\-]{1,32}$/', $pageKey)) {
            Response::error('La clave del tutorial no es valida.', 422);
            return;
        }

        $pdo = Database::getConnection();
        if (!Auth::requireUser($pdo, $userId)) {
            return;
        }
        if (!$this->findUserStatsRow($pdo, $userId)) {
            Response::error('Usuario no encontrado', 404);
            return;
        }

        $pdo->prepare('INSERT IGNORE INTO user_tutorial_progress (user_id, page_key) VALUES (?, ?)')->execute([$userId, $pageKey]);

        Response::success($this->fetchTutorials($pdo, $userId), 'Tutorial completado');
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

    private function parseLessonId(array $params): ?string
    {
        $lessonId = urldecode((string)($params['lessonId'] ?? ''));
        $lessonId = trim($lessonId);
        if ($lessonId === '' || !preg_match('/^[A-Za-z0-9._\-]{1,32}$/', $lessonId)) {
            Response::error('Identificador de leccion invalido', 422);
            return null;
        }
        return $lessonId;
    }

    private function findUserStatsRow(PDO $pdo, int $userId): array|false
    {
        $stmt = $pdo->prepare(
            'SELECT id, level, level_label, xp, xp_to_next, coins, streak, last_active_date, onboarding_completed, diagnostico_completed, learning_style
             FROM users WHERE id = ? LIMIT 1'
        );
        $stmt->execute([$userId]);
        return $stmt->fetch();
    }

    private function formatStats(array $row): array
    {
        return [
            'level' => (int)($row['level'] ?? 1),
            'level_label' => $row['level_label'] ?? 'Explorador',
            'xp' => (int)($row['xp'] ?? 0),
            'xp_to_next' => (int)($row['xp_to_next'] ?? 500),
            'coins' => (int)($row['coins'] ?? 100),
            'streak' => (int)($row['streak'] ?? 1),
            'last_active_date' => $row['last_active_date'] ?? null,
            'onboarding_completed' => (bool)($row['onboarding_completed'] ?? false),
            'diagnostico_completed' => (bool)($row['diagnostico_completed'] ?? false),
            'learning_style' => $row['learning_style'] ?? null,
        ];
    }

    private function fetchModuleProgressData(PDO $pdo, int $userId): array
    {
        $stmt = $pdo->prepare('SELECT category_id, module_index, clarity_rating, next_step_choice, completed_at FROM user_progress WHERE user_id = ? ORDER BY module_index ASC');
        $stmt->execute([$userId]);
        $rows = $stmt->fetchAll();

        $moduleProgress = [];
        $lessonSurveys = [];

        foreach ($rows as $row) {
            $cat = $row['category_id'];
            $idx = (int)$row['module_index'];
            if (!isset($moduleProgress[$cat])) {
                $moduleProgress[$cat] = [];
            }
            $moduleProgress[$cat][] = $idx;

            if ($row['clarity_rating'] !== null || $row['next_step_choice'] !== null) {
                if (!isset($lessonSurveys[$cat])) {
                    $lessonSurveys[$cat] = [];
                }
                $ts = $row['completed_at'] ? strtotime((string)$row['completed_at']) : time();
                $lessonSurveys[$cat][(string)$idx] = [
                    'clarity' => $row['clarity_rating'] !== null ? (int)$row['clarity_rating'] : null,
                    'nextStep' => $row['next_step_choice'] ?? '',
                    'completedAt' => ($ts ?: time()) * 1000,
                ];
            }
        }

        $lessonSurveys = array_map(static fn (array $map): object => (object)$map, $lessonSurveys);

        return [
            'module_progress' => $moduleProgress === [] ? (object)[] : $moduleProgress,
            'lesson_surveys' => $lessonSurveys === [] ? (object)[] : $lessonSurveys,
        ];
    }

    private function fetchCheckpoints(PDO $pdo, int $userId): object|array
    {
        $stmt = $pdo->prepare('SELECT * FROM user_lesson_checkpoints WHERE user_id = ? ORDER BY updated_at DESC');
        $stmt->execute([$userId]);
        $rows = $stmt->fetchAll();

        if ($rows === []) {
            return (object)[];
        }

        $result = [];
        foreach ($rows as $row) {
            $result[$row['lesson_id']] = $this->formatCheckpointRow($row);
        }
        return $result;
    }

    private function formatCheckpointRow(array $row): array
    {
        $checks = json_decode((string)($row['completed_checks'] ?? '[]'), true);
        $plan = json_decode((string)($row['plan_state'] ?? '[]'), true);
        $self = json_decode((string)($row['self_check_state'] ?? '[]'), true);

        return [
            'lesson_id' => $row['lesson_id'],
            'step' => (int)$row['current_step'],
            'furthest' => (int)$row['furthest_step'],
            'total_steps' => (int)$row['total_steps'],
            'checks' => is_array($checks) ? array_values(array_map('strval', $checks)) : [],
            'plan' => is_array($plan) ? array_values(array_map('boolval', $plan)) : [],
            'self' => is_array($self) ? array_values(array_map('boolval', $self)) : [],
            'is_completed' => (bool)$row['is_completed'],
            'updated_at' => $row['updated_at'],
        ];
    }

    private function fetchQuizProgress(PDO $pdo, int $userId): array
    {
        $stmt = $pdo->prepare('SELECT * FROM user_quiz_progress WHERE user_id = ?');
        $stmt->execute([$userId]);
        $rows = $stmt->fetchAll();

        $lessons = [];
        $topics = [];

        foreach ($rows as $row) {
            $missed = json_decode((string)($row['missed_questions'] ?? '[]'), true);
            $ts = $row['updated_at'] ? strtotime((string)$row['updated_at']) : time();
            $entry = [
                'attempts' => (int)$row['attempts'],
                'best' => (int)$row['best_score'],
                'last' => (int)$row['last_score'],
                'total' => (int)$row['total_questions'],
                'passed' => (bool)$row['passed'],
                'missed' => is_array($missed) ? array_values(array_map('strval', $missed)) : [],
                'updatedAt' => ($ts ?: time()) * 1000,
            ];
            if ($row['scope'] === 'topic') {
                $topics[$row['record_key']] = $entry;
            } else {
                $lessons[$row['record_key']] = $entry;
            }
        }

        return [
            'lessons' => $lessons === [] ? (object)[] : $lessons,
            'topics' => $topics === [] ? (object)[] : $topics,
        ];
    }

    private function fetchInterests(PDO $pdo, int $userId): array
    {
        $stmt = $pdo->prepare('SELECT category_id FROM user_interests WHERE user_id = ? ORDER BY id ASC');
        $stmt->execute([$userId]);
        return array_values($stmt->fetchAll(PDO::FETCH_COLUMN));
    }

    private function fetchLatestDiagnostic(PDO $pdo, int $userId): ?array
    {
        $stmt = $pdo->prepare('SELECT * FROM user_diagnostics WHERE user_id = ? ORDER BY id DESC LIMIT 1');
        $stmt->execute([$userId]);
        $row = $stmt->fetch();
        return $row ? $this->formatDiagnosticRow($row) : null;
    }

    private function formatDiagnosticRow(array $row): array
    {
        $details = json_decode((string)($row['details_json'] ?? ''), true);
        if (!is_array($details)) {
            $details = [];
        }
        $ts = $row['created_at'] ? strtotime((string)$row['created_at']) : time();

        return array_merge($details, [
            'id' => (int)$row['id'],
            'category' => $row['category_id'],
            'knowledge' => (int)$row['knowledge_score'],
            'analyticalThinking' => (int)$row['analytical_score'],
            'decisionMaking' => (int)$row['decision_score'],
            'level' => $row['level_assigned'],
            'date' => ($ts ?: time()) * 1000,
        ]);
    }

    private function fetchTutorials(PDO $pdo, int $userId): array
    {
        $stmt = $pdo->prepare('SELECT page_key FROM user_tutorial_progress WHERE user_id = ? ORDER BY id ASC');
        $stmt->execute([$userId]);
        return array_values($stmt->fetchAll(PDO::FETCH_COLUMN));
    }

    private function fetchActivityLogs(PDO $pdo, int $userId): array
    {
        $stmt = $pdo->prepare('SELECT description, created_at FROM user_activity_logs WHERE user_id = ? ORDER BY id DESC LIMIT 15');
        $stmt->execute([$userId]);
        $rows = $stmt->fetchAll();

        return array_map(static function (array $row): array {
            $ts = $row['created_at'] ? strtotime((string)$row['created_at']) : time();
            return [
                'text' => $row['description'],
                'date' => ($ts ?: time()) * 1000,
            ];
        }, $rows);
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
