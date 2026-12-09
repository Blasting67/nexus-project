# Análisis Integral del Proyecto y Diagrama UML de Base de Datos — CLEVER (Cleverkor)

Documento técnico con el relevamiento completo del ecosistema **CLEVER / Cleverkor** y el modelo UML unificado de su base de datos, integrando lo ya implementado en los backends actuales junto con todas las entidades funcionales que hoy residen en el frontend, en `localStorage` o en el roadmap arquitectónico.

---

## 1. Diagnóstico del Estado Actual del Proyecto

El repositorio `e:\clever` está dividido en cuatro bloques principales que representan distintas capas y etapas de madurez:

| Bloque | Tecnología | Base de Datos / Persistencia | Estado Actual |
| :--- | :--- | :--- | :--- |
| `clever_backend/` | PHP 8.2+ (API REST nativa para XAMPP/Apache) | MySQL `cleverkor_db` | Implementa autenticación y perfil básico (`users`, `schema_migrations`). Las rutas de mercado, portafolio, trading y eventos en `public/index.php` devuelven respuestas mock/vacías. |
| `clever_api/` | Python FastAPI + SQLAlchemy Async (`aiomysql`) | MySQL `u576901639_exchangevg` | Implementa el Exchange Spot de videojuegos conectado a IGDB v4: `assets`, `portfolios`, `holdings`, `transactions`, `price_snapshots` y el modelo `market_events` (usando `portfolio_id = 'default_user'`). |
| `clever_web/` | React 19 + TypeScript + Tailwind CSS + Vite | APIs REST + `localStorage` / `sessionStorage` + catálogos estáticos | Interfaz completa. Login y registro consumen `clever_backend`; el Exchange Spot consume `clever_api`; todo el módulo educativo, gamificación, diagnósticos, personalización de estudio, mentor IA y comunidad persiste en el navegador (`edu_users`, `edu_session`, `edu_community_posts`, `edu_guest_diagnostico`, `clever_profile_customization_*`, `clever_tutorial_*`) o en `src/data/catalog.ts`. |
| `prototipo/` | HTML + CSS + JavaScript puro | `localStorage` (`edu_*`) | Prototipo funcional previo (bajo el nombre Nexus) que define la estructura conceptual de categorías, módulos, misiones, logros, ranking y mentor. |

### Brechas Arquitectónicas Detectadas para el Modelo de Base de Datos

1. **Dos bases de datos desacopladas**: `cleverkor_db` (`clever_backend`) gestiona usuarios, mientras `u576901639_exchangevg` (`clever_api`) gestiona activos y carteras con un identificador de texto `'default_user'` sin llave foránea hacia `users.id`.
2. **Estado crítico en cliente (`localStorage`)**: El progreso académico (`moduleProgress`, `lessonSurveys`), XP, nivel, monedas Kor, racha diaria, intereses, diagnósticos, logros desbloqueados, historial de actividad, publicaciones de comunidad y más de 25 preferencias de personalización (`ProfileCustomization` y tienda `owned`) aún no cuentan con tablas en MySQL.
3. **Catálogos estáticos en frontend**: Categorías, etapas de aprendizaje, lecciones, preguntas diagnósticas, desafíos de `ExperiencesPage` y misiones diarias viven codificados en `clever_web/src/data/catalog.ts`, `LearnPage.tsx` y `ExperiencesPage.tsx`.
4. **Eventos de mercado sin normalizar**: En `clever_api/app/models/market_event.py`, la tabla `market_events` (omitida del script `clever_api/db/schema.sql`, aunque generada por SQLAlchemy en `init_db()`) guarda los impactos por activo en un campo `impact_data` serializado como JSON.
5. **Funcionalidades del Roadmap (`PROJECT_OVERVIEW_MASTER.md`)**: Contempla tokens JWT/Refresh (`user_tokens`), OAuth2 (`Google`/`Discord`), órdenes pendientes (`Limit`, `Stop-Loss`, `Take-Profit`), historial persistente del Mentor IA y foro completo con likes y comentarios.

---

## 2. Diagrama UML Global de la Base de Datos (Vista Unificada)

El siguiente diagrama UML de clases muestra las **33 entidades de negocio** (más `schema_migrations` como control técnico de migraciones) agrupadas lógicamente en **4 subsistemas**, distinguiendo mediante estereotipos qué existe hoy y qué forma parte del diseño completo proyectado.

```mermaid
classDiagram
    class users {
        <<Implementado Parcial PHP>>
    }
    class user_tokens {
        <<Proyectado>>
    }
    class oauth_accounts {
        <<Proyectado>>
    }
    class user_customizations {
        <<Proyectado>>
    }
    class unlockable_items {
        <<Proyectado>>
    }
    class user_owned_items {
        <<Proyectado>>
    }
    class user_tutorial_progress {
        <<Proyectado>>
    }
    class schema_migrations {
        <<Implementado PHP>>
    }

    class categories {
        <<Proyectado>>
    }
    class user_interests {
        <<Proyectado>>
    }
    class course_stages {
        <<Proyectado>>
    }
    class learning_modules {
        <<Proyectado>>
    }
    class user_progress {
        <<Proyectado>>
    }
    class diagnostic_questions {
        <<Proyectado>>
    }
    class user_diagnostics {
        <<Proyectado>>
    }
    class challenges {
        <<Proyectado>>
    }
    class user_challenges {
        <<Proyectado>>
    }

    class daily_missions {
        <<Proyectado>>
    }
    class user_daily_missions {
        <<Proyectado>>
    }
    class achievements {
        <<Proyectado>>
    }
    class user_achievements {
        <<Proyectado>>
    }
    class user_activity_logs {
        <<Proyectado>>
    }
    class mentor_conversations {
        <<Proyectado>>
    }
    class mentor_messages {
        <<Proyectado>>
    }
    class community_posts {
        <<Proyectado>>
    }
    class community_post_likes {
        <<Proyectado>>
    }
    class community_comments {
        <<Proyectado>>
    }

    class portfolios {
        <<Implementado Python>>
    }
    class assets {
        <<Implementado Python>>
    }
    class holdings {
        <<Implementado Python>>
    }
    class transactions {
        <<Implementado Python>>
    }
    class pending_orders {
        <<Proyectado>>
    }
    class price_snapshots {
        <<Implementado Python>>
    }
    class market_events {
        <<Implementado Python>>
    }
    class market_event_impacts {
        <<Proyectado>>
    }

    users "1" --> "0..*" user_tokens : autentica
    users "1" --> "0..*" oauth_accounts : vincula
    users "1" *-- "0..1" user_customizations : personaliza
    users "1" --> "0..*" user_owned_items : adquiere
    unlockable_items "1" <-- "0..*" user_owned_items : referencia
    users "1" --> "0..*" user_tutorial_progress : completa

    users "1" --> "0..*" user_interests : suscribe
    categories "1" <-- "0..*" user_interests : agrupa
    categories "1" *-- "0..*" course_stages : divide
    course_stages "1" *-- "0..*" learning_modules : contiene
    categories "1" -- "0..*" learning_modules : clasifica
    users "1" --> "0..*" user_progress : registra
    learning_modules "1" <-- "0..*" user_progress : evalua

    categories "1" *-- "0..*" diagnostic_questions : compone
    users "1" --> "0..*" user_diagnostics : realiza
    categories "1" <-- "0..*" user_diagnostics : mide
    categories "1" *-- "0..*" challenges : ofrece
    users "1" --> "0..*" user_challenges : resuelve
    challenges "1" <-- "0..*" user_challenges : corresponde

    categories "1" -- "0..*" daily_missions : define
    users "1" --> "0..*" user_daily_missions : reclama
    daily_missions "1" <-- "0..*" user_daily_missions : instancia
    users "1" --> "0..*" user_achievements : desbloquea
    achievements "1" <-- "0..*" user_achievements : otorga
    users "1" --> "0..*" user_activity_logs : audita

    users "1" --> "0..*" mentor_conversations : inicia
    categories "0..1" <-- "0..*" mentor_conversations : contextualiza
    mentor_conversations "1" *-- "0..*" mentor_messages : almacena

    users "1" --> "0..*" community_posts : publica
    categories "1" <-- "0..*" community_posts : etiqueta
    community_posts "1" *-- "0..*" community_post_likes : recibe
    users "1" --> "0..*" community_post_likes : reacciona
    community_posts "1" *-- "0..*" community_comments : contiene
    users "1" --> "0..*" community_comments : comenta

    users "1" --> "0..1" portfolios : posee
    portfolios "1" *-- "0..*" holdings : mantiene
    assets "1" <-- "0..*" holdings : respalda
    portfolios "1" --> "0..*" transactions : ejecuta
    assets "1" <-- "0..*" transactions : negocia
    portfolios "1" --> "0..*" pending_orders : programa
    assets "1" <-- "0..*" pending_orders : referencia
    assets "1" *-- "0..*" price_snapshots : registra
    market_events "1" *-- "0..*" market_event_impacts : detalla
    assets "1" <-- "0..*" market_event_impacts : afecta
```

---

## 3. Diagramas UML Detallados por Subsistema

Para facilitar la lectura de cada atributo, tipo de dato y restricción (`PK`, `FK`, `UK`), el modelo completo se detalla en cuatro diagramas UML por dominio funcional.

### 3.1 Subsistema de Identidad, Seguridad y Personalización

Cubre la tabla `users` ya existente en `cleverkor_db`, ampliada con los campos de perfil, onboarding y gamificación de `UserProfile`, junto con tokens de sesión, OAuth2, personalización visual de `ProfileCustomization` y tienda de desbloqueables con monedas Kor.

```mermaid
classDiagram
    class users {
        <<Implementado Parcial PHP>>
        +int id PK
        +varchar name
        +varchar username UK
        +varchar email UK
        +varchar password_hash
        +varchar role
        +boolean is_active
        +varchar avatar
        +varchar cover
        +text bio
        +varchar goal
        +varchar learning_style
        +boolean onboarding_completed
        +boolean diagnostico_completed
        +int level
        +varchar level_label
        +int xp
        +int xp_to_next
        +int coins
        +int streak
        +date last_active_date
        +varchar featured_achievement
        +varchar theme
        +varchar accent_color
        +timestamp created_at
        +timestamp updated_at
    }

    class user_tokens {
        <<Proyectado>>
        +bigint id PK
        +int user_id FK
        +varchar token_hash UK
        +enum token_type
        +datetime expires_at
        +datetime revoked_at
        +timestamp created_at
    }

    class oauth_accounts {
        <<Proyectado>>
        +int id PK
        +int user_id FK
        +varchar provider
        +varchar provider_user_id
        +timestamp created_at
    }

    class user_customizations {
        <<Proyectado>>
        +int user_id PK
        +varchar banner_style
        +varchar banner_color_a
        +varchar banner_color_b
        +decimal banner_speed
        +varchar frame_style
        +varchar frame_color
        +varchar avatar_shape
        +boolean show_level_ring
        +varchar status_text
        +varchar status_icon
        +varchar profile_layout
        +varchar nav_style
        +varchar learn_world
        +varchar density
        +boolean glow
        +boolean tilt
        +boolean show_streak_calendar
        +boolean show_level_journey
        +varchar home_greeting
        +varchar home_greeting_text
        +varchar home_lesson_bg
        +boolean home_sidebar_left
        +boolean home_mascot
        +boolean home_credential_cover
        +boolean home_compact
        +json home_layout_config
        +json widgets_config
        +json public_profile_config
        +timestamp updated_at
    }

    class unlockable_items {
        <<Proyectado>>
        +varchar id PK
        +varchar item_group
        +varchar label
        +int price_coins
        +int required_level
    }

    class user_owned_items {
        <<Proyectado>>
        +int id PK
        +int user_id FK
        +varchar item_id FK
        +timestamp unlocked_at
    }

    class user_tutorial_progress {
        <<Proyectado>>
        +int id PK
        +int user_id FK
        +varchar page_key
        +timestamp completed_at
    }

    class schema_migrations {
        <<Implementado PHP>>
        +varchar version PK
        +timestamp applied_at
    }

    users "1" --> "0..*" user_tokens : emite
    users "1" --> "0..*" oauth_accounts : conecta
    users "1" *-- "0..1" user_customizations : configura
    users "1" --> "0..*" user_owned_items : posee
    unlockable_items "1" <-- "0..*" user_owned_items : cataloga
    users "1" --> "0..*" user_tutorial_progress : completa
```

---

### 3.2 Subsistema Educativo, Diagnóstico y Desafíos

Normaliza todo el contenido pedagógico que hoy vive en `catalog.ts`, `LearnPage.tsx`, `DiagnosticPage.tsx` y `ExperiencesPage.tsx`: las 8 categorías, intereses de usuario, etapas del mapa de aprendizaje, módulos/lecciones, encuestas de cierre de lección, banco de preguntas diagnósticas, resultados adaptativos y retos situacionales.

```mermaid
classDiagram
    class users_ref {
        <<Referencia users>>
        +int id PK
        +varchar username UK
    }

    class categories {
        <<Proyectado>>
        +varchar id PK
        +varchar name
        +varchar icon
        +text description
        +boolean is_active
    }

    class user_interests {
        <<Proyectado>>
        +int id PK
        +int user_id FK
        +varchar category_id FK
        +timestamp created_at
    }

    class course_stages {
        <<Proyectado>>
        +int id PK
        +varchar category_id FK
        +int stage_index
        +varchar title
        +text objective
    }

    class learning_modules {
        <<Proyectado>>
        +int id PK
        +varchar category_id FK
        +int stage_id FK
        +int module_index
        +varchar title
        +varchar scene_key
        +text content_technical
        +text content_simple
        +text example_text
        +text practice_prompt
        +int xp_reward
        +int coins_reward
    }

    class user_progress {
        <<Proyectado>>
        +int id PK
        +int user_id FK
        +int module_id FK
        +int score
        +tinyint clarity_rating
        +varchar next_step_choice
        +text practice_notes
        +timestamp completed_at
    }

    class diagnostic_questions {
        <<Proyectado>>
        +int id PK
        +varchar category_id FK
        +enum question_type
        +text question_text
        +json options_json
        +json correct_answer_json
        +int sort_order
    }

    class user_diagnostics {
        <<Proyectado>>
        +int id PK
        +int user_id FK
        +varchar category_id FK
        +int knowledge_score
        +int analytical_score
        +int decision_score
        +enum level_assigned
        +timestamp created_at
    }

    class challenges {
        <<Proyectado>>
        +varchar id PK
        +varchar category_id FK
        +varchar title
        +varchar challenge_type
        +text description
        +text question
        +json options_json
        +int correct_index
        +text explanation
        +int xp_reward
        +int coins_reward
    }

    class user_challenges {
        <<Proyectado>>
        +int id PK
        +int user_id FK
        +varchar challenge_id FK
        +boolean is_correct
        +timestamp completed_at
    }

    users_ref "1" --> "0..*" user_interests : elige
    categories "1" <-- "0..*" user_interests : pertenece
    categories "1" *-- "0..*" course_stages : estructura
    course_stages "1" *-- "0..*" learning_modules : agrupa
    categories "1" -- "0..*" learning_modules : clasifica
    users_ref "1" --> "0..*" user_progress : avanza
    learning_modules "1" <-- "0..*" user_progress : registra
    categories "1" *-- "0..*" diagnostic_questions : contiene
    users_ref "1" --> "0..*" user_diagnostics : presenta
    categories "1" <-- "0..*" user_diagnostics : evalua
    categories "1" *-- "0..*" challenges : incluye
    users_ref "1" --> "0..*" user_challenges : responde
    challenges "1" <-- "0..*" user_challenges : valida
```

---

### 3.3 Subsistema de Gamificación, Mentor IA y Comunidad

Modela la retención del alumno (misiones diarias por categoría, logros desbloqueables y destacados, bitácora de actividad), las conversaciones persistentes con el Mentor IA Kor y el módulo social de publicaciones, reacciones y comentarios.

```mermaid
classDiagram
    class users_ref {
        <<Referencia users>>
        +int id PK
        +int level
        +int xp
        +int coins
        +int streak
    }

    class categories_ref {
        <<Referencia categories>>
        +varchar id PK
        +varchar name
    }

    class daily_missions {
        <<Proyectado>>
        +int id PK
        +varchar category_id FK
        +text description
        +int xp_reward
        +int coins_reward
        +boolean is_active
    }

    class user_daily_missions {
        <<Proyectado>>
        +int id PK
        +int user_id FK
        +int mission_id FK
        +date mission_date
        +timestamp claimed_at
    }

    class achievements {
        <<Proyectado>>
        +varchar id PK
        +varchar name
        +varchar icon
        +text description
    }

    class user_achievements {
        <<Proyectado>>
        +int id PK
        +int user_id FK
        +varchar achievement_id FK
        +boolean is_pinned
        +timestamp unlocked_at
    }

    class user_activity_logs {
        <<Proyectado>>
        +bigint id PK
        +int user_id FK
        +varchar description
        +timestamp created_at
    }

    class mentor_conversations {
        <<Proyectado>>
        +int id PK
        +int user_id FK
        +varchar category_id FK
        +timestamp created_at
    }

    class mentor_messages {
        <<Proyectado>>
        +bigint id PK
        +int conversation_id FK
        +enum sender
        +text message_text
        +timestamp created_at
    }

    class community_posts {
        <<Proyectado>>
        +int id PK
        +int user_id FK
        +varchar category_id FK
        +text content
        +varchar attachment_url
        +int likes_count
        +timestamp created_at
        +timestamp updated_at
    }

    class community_post_likes {
        <<Proyectado>>
        +int id PK
        +int post_id FK
        +int user_id FK
        +timestamp created_at
    }

    class community_comments {
        <<Proyectado>>
        +int id PK
        +int post_id FK
        +int user_id FK
        +text content
        +timestamp created_at
    }

    categories_ref "1" -- "0..*" daily_missions : genera
    users_ref "1" --> "0..*" user_daily_missions : cumple
    daily_missions "1" <-- "0..*" user_daily_missions : referencia
    users_ref "1" --> "0..*" user_achievements : gana
    achievements "1" <-- "0..*" user_achievements : describe
    users_ref "1" --> "0..*" user_activity_logs : registra
    users_ref "1" --> "0..*" mentor_conversations : abre
    categories_ref "0..1" <-- "0..*" mentor_conversations : enfoca
    mentor_conversations "1" *-- "0..*" mentor_messages : contiene
    users_ref "1" --> "0..*" community_posts : escribe
    categories_ref "1" <-- "0..*" community_posts : categoriza
    community_posts "1" *-- "0..*" community_post_likes : acumula
    users_ref "1" --> "0..*" community_post_likes : vota
    community_posts "1" *-- "0..*" community_comments : recibe
    users_ref "1" --> "0..*" community_comments : responde
```

---

### 3.4 Subsistema Exchange Spot y Simulación Financiera

Refleja fielmente el esquema ya construido en `clever_api` (`assets`, `portfolios`, `holdings`, `transactions`, `price_snapshots`, `market_events`) integrando la relación proyectada `portfolios.user_id -> users.id`, las órdenes avanzadas (`pending_orders` para `LIMIT`, `STOP_LOSS`, `TAKE_PROFIT`) y la normalización `market_event_impacts` descrita en `PROJECT_OVERVIEW_MASTER.md`.

```mermaid
classDiagram
    class users_ref {
        <<Referencia users>>
        +int id PK
        +varchar username UK
    }

    class portfolios {
        <<Implementado Python>>
        +varchar id PK
        +int user_id FK
        +double cash_balance
        +datetime created_at
        +datetime updated_at
    }

    class assets {
        <<Implementado Python>>
        +int id PK
        +int igdb_id UK
        +varchar name
        +varchar slug
        +text summary
        +varchar cover_url
        +varchar genres
        +bigint release_date
        +double initial_price
        +double current_price
        +double change_24h
        +double high_24h
        +double low_24h
        +double volume_24h
        +double rating
        +int rating_count
        +int hypes
        +int follows
        +double sentiment_score
        +datetime created_at
        +datetime updated_at
    }

    class holdings {
        <<Implementado Python>>
        +int id PK
        +varchar portfolio_id FK
        +int asset_id FK
        +double quantity
        +double average_buy_price
        +datetime updated_at
    }

    class transactions {
        <<Implementado Python>>
        +int id PK
        +varchar portfolio_id FK
        +int asset_id FK
        +varchar transaction_type
        +double quantity
        +double price_per_unit
        +double total_amount
        +double fee_amount
        +datetime timestamp
    }

    class pending_orders {
        <<Proyectado>>
        +int id PK
        +varchar portfolio_id FK
        +int asset_id FK
        +enum order_type
        +enum side
        +double quantity
        +double target_price
        +enum status
        +datetime created_at
        +datetime executed_at
    }

    class price_snapshots {
        <<Implementado Python>>
        +int id PK
        +int asset_id FK
        +double price
        +double volume
        +double rating
        +int hypes
        +double sentiment_score
        +datetime timestamp
    }

    class market_events {
        <<Implementado Python>>
        +int id PK
        +varchar title
        +text description
        +varchar category
        +text impact_data
        +boolean is_active
        +datetime created_at
    }

    class market_event_impacts {
        <<Proyectado>>
        +int id PK
        +int event_id FK
        +int asset_id FK
        +double old_price
        +double new_price
        +double change_pct
        +double sentiment_delta
        +varchar reason
    }

    users_ref "1" --> "0..1" portfolios : administra
    portfolios "1" *-- "0..*" holdings : mantiene
    assets "1" <-- "0..*" holdings : corresponde
    portfolios "1" --> "0..*" transactions : registra
    assets "1" <-- "0..*" transactions : liquida
    portfolios "1" --> "0..*" pending_orders : coloca
    assets "1" <-- "0..*" pending_orders : vigila
    assets "1" *-- "0..*" price_snapshots : historiza
    market_events "1" *-- "0..*" market_event_impacts : desglosa
    assets "1" <-- "0..*" market_event_impacts : impacta
```

---

## 4. Diagrama Entidad-Relación (ER) de Referencia Rápida

Complemento en notación Crow's Foot (`erDiagram`) con las cardinalidades principales entre tablas para documentación técnica de arquitectura y revisiones SQL.

```mermaid
erDiagram
    users ||--o{ user_tokens : "posee"
    users ||--o{ oauth_accounts : "vincula"
    users ||--o| user_customizations : "personaliza"
    users ||--o{ user_owned_items : "desbloquea"
    unlockable_items ||--o{ user_owned_items : "define"
    users ||--o{ user_tutorial_progress : "completa"

    users ||--o{ user_interests : "selecciona"
    categories ||--o{ user_interests : "clasifica"
    categories ||--o{ course_stages : "organiza"
    course_stages ||--o{ learning_modules : "contiene"
    categories ||--o{ learning_modules : "agrupa"
    users ||--o{ user_progress : "avanza"
    learning_modules ||--o{ user_progress : "mide"

    categories ||--o{ diagnostic_questions : "evalua"
    users ||--o{ user_diagnostics : "presenta"
    categories ||--o{ user_diagnostics : "califica"
    categories ||--o{ challenges : "ofrece"
    users ||--o{ user_challenges : "resuelve"
    challenges ||--o{ user_challenges : "registra"

    categories ||--o{ daily_missions : "asigna"
    users ||--o{ user_daily_missions : "reclama"
    daily_missions ||--o{ user_daily_missions : "origina"
    users ||--o{ user_achievements : "obtiene"
    achievements ||--o{ user_achievements : "representa"
    users ||--o{ user_activity_logs : "genera"

    users ||--o{ mentor_conversations : "inicia"
    categories ||--o{ mentor_conversations : "contextualiza"
    mentor_conversations ||--o{ mentor_messages : "contiene"

    users ||--o{ community_posts : "publica"
    categories ||--o{ community_posts : "tematiza"
    community_posts ||--o{ community_post_likes : "recibe"
    users ||--o{ community_post_likes : "emite"
    community_posts ||--o{ community_comments : "recibe"
    users ||--o{ community_comments : "redacta"

    users ||--o| portfolios : "opera"
    portfolios ||--o{ holdings : "retiene"
    assets ||--o{ holdings : "integra"
    portfolios ||--o{ transactions : "liquida"
    assets ||--o{ transactions : "opera"
    portfolios ||--o{ pending_orders : "programa"
    assets ||--o{ pending_orders : "monitorea"
    assets ||--o{ price_snapshots : "grafica"
    market_events ||--o{ market_event_impacts : "provoca"
    assets ||--o{ market_event_impacts : "sufre"
```

---

## 5. Inventario Completo de Tablas y Estado de Implementación

| Tabla | Dominio | Estado Real | Origen en el Repositorio | Propósito Principal |
| :--- | :--- | :--- | :--- | :--- |
| `schema_migrations` | Control Técnico | `[IMPLEMENTADO]` | `clever_backend/db/schema.sql`, `migrate.php` | Registro idempotente de migraciones SQL aplicadas en `cleverkor_db`. |
| `users` | Identidad | `[PARCIAL]` | `clever_backend/db/schema.sql`, `updates/001..003`, `PlatformContext.tsx` | Cuenta de usuario, credenciales, avatar/portada y tema. Se amplía con XP, nivel, monedas, racha, meta y estilo de aprendizaje. |
| `user_tokens` | Identidad | `[PROYECTADO]` | `clever_backend/README.md`, `PROJECT_OVERVIEW_MASTER.md` | Gestión de refresh tokens, revocación de sesiones JWT y recuperación. |
| `oauth_accounts` | Identidad | `[PROYECTADO]` | `PROJECT_OVERVIEW_MASTER.md` | Vinculación de inicio de sesión social con Google y Discord. |
| `user_customizations` | Personalización | `[PROYECTADO]` | `profileCustomization.ts`, `profileCustomizationService.ts`, `UserProfile` | Persistencia de los ajustes visuales del perfil, barra, mundo de aprendizaje, widgets y bloques de inicio. |
| `unlockable_items` | Personalización | `[PROYECTADO]` | `profileCustomizationOptions.ts`, `themeOptions.ts` | Catálogo de temas, marcos, layouts, barras y mundos desbloqueables por nivel o monedas Kor. |
| `user_owned_items` | Personalización | `[PROYECTADO]` | `ProfileCustomization.owned`, `ProfileStudio.tsx` | Registro de elementos cosméticos comprados o desbloqueados por cada usuario. |
| `user_tutorial_progress` | Experiencia UX | `[PROYECTADO]` | `PageTutorial.tsx` (`clever_tutorial_*`) | Control de tutoriales guiados completados por página y usuario. |
| `categories` | Educación | `[PROYECTADO]` | `src/data/catalog.ts` (`CATEGORIES`), `prototipo/js/app.js` | Catálogo maestro de áreas de conocimiento (`trading`, `gaming`, `cine`, `libros`, `musica`, `historia`, `ciencia`, `cultura`). |
| `user_interests` | Educación | `[PROYECTADO]` | `UserProfile.interests`, `OnboardingPage.tsx`, `ExplorePage.tsx` | Relación N:M de categorías activas elegidas por cada usuario. |
| `course_stages` | Educación | `[PROYECTADO]` | `catalog.ts` (`COURSE_STAGES`), `LearnPage.tsx` (`STAGES`) | Agrupación secuencial de lecciones en etapas formativas por categoría. |
| `learning_modules` | Educación | `[PROYECTADO]` | `catalog.ts` (`MODULES_BY_CATEGORY`), `LearnPage.tsx` | Lecciones del mapa interactivo con explicación técnica, versión simple, ejemplo y recompensa. |
| `user_progress` | Educación | `[PROYECTADO]` | `UserProfile.moduleProgress`, `lessonSurveys`, `LearnPage.tsx` | Avance por lección, calificación de claridad (1 a 5), siguiente paso elegido y notas de práctica. |
| `diagnostic_questions` | Diagnóstico | `[PROYECTADO]` | `catalog.ts` (`DIAGNOSTIC_QUESTIONS`), `DiagnosticPage.tsx` | Banco de preguntas adaptativas (`mcq`, `tf`, `scenario`, `order`) por categoría. |
| `user_diagnostics` | Diagnóstico | `[PROYECTADO]` | `DiagnosticResult`, `ResultPage.tsx`, `PROJECT_OVERVIEW_MASTER.md` | Resultados históricos de evaluación: conocimiento, análisis, toma de decisiones y nivel asignado. |
| `challenges` | Desafíos | `[PROYECTADO]` | `ExperiencesPage.tsx` (`CHALLENGES`) | Casos prácticos y quizzes evaluables con explicación y recompensa en XP/monedas. |
| `user_challenges` | Desafíos | `[PROYECTADO]` | `ExperiencesPage.tsx` (`completedChallenges`) | Registro de desafíos resueltos por cada usuario. |
| `daily_missions` | Gamificación | `[PROYECTADO]` | `catalog.ts` (`MISSIONS_BY_CATEGORY`), `MissionsPage.tsx` | Misiones diarias configuradas por categoría y sus recompensas. |
| `user_daily_missions` | Gamificación | `[PROYECTADO]` | `UserProfile._lastMissionDate`, `PROJECT_OVERVIEW_MASTER.md` | Reclamo diario único por fecha y misión para sostener la racha. |
| `achievements` | Gamificación | `[PROYECTADO]` | `catalog.ts` (`ACHIEVEMENTS`), `AchievementsPage.tsx` | Catálogo de insignias/sellos de la plataforma. |
| `user_achievements` | Gamificación | `[PROYECTADO]` | `UserProfile.achievements`, `ProfilePage.tsx` (`pinnedAchievements`) | Logros desbloqueados por usuario e indicador de sellos destacados en la credencial. |
| `user_activity_logs` | Gamificación | `[PROYECTADO]` | `UserProfile.activity`, `ProgressPage.tsx` | Bitácora cronológica de eventos del usuario (lecciones, retos, diagnósticos, aportes). |
| `mentor_conversations` | Mentor IA | `[PROYECTADO]` | `MentorPage.tsx`, `MentorWidget.tsx`, `PROJECT_OVERVIEW_MASTER.md` | Sesiones de conversación con Kor contextualizadas por usuario y categoría. |
| `mentor_messages` | Mentor IA | `[PROYECTADO]` | `MentorMessage`, `PlatformContext.tsx` | Historial de mensajes usuario/bot enviados al Mentor IA. |
| `community_posts` | Comunidad | `[PROYECTADO]` | `CommunityPost`, `CommunityPage.tsx`, `PROJECT_OVERVIEW_MASTER.md` | Publicaciones, tesis de análisis y adjuntos compartidos por categoría. |
| `community_post_likes` | Comunidad | `[PROYECTADO]` | `likeCommunityPost`, `PROJECT_OVERVIEW_MASTER.md` | Control único de likes/reacciones por usuario y publicación. |
| `community_comments` | Comunidad | `[PROYECTADO]` | `PROJECT_OVERVIEW_MASTER.md` | Hilos de comentarios y respuestas entre miembros de la comunidad. |
| `assets` | Exchange Spot | `[IMPLEMENTADO]` | `clever_api/db/schema.sql`, `app/models/asset.py` | Videojuegos sincronizados desde IGDB v4 que cotizan como activos bursátiles. |
| `price_snapshots` | Exchange Spot | `[IMPLEMENTADO]` | `clever_api/db/schema.sql`, `app/models/snapshot.py` | Serie temporal de precios, volumen y sentimiento para alimentar gráficas históricas. |
| `portfolios` | Exchange Spot | `[IMPLEMENTADO]` | `clever_api/db/schema.sql`, `app/models/portfolio.py` | Cartera virtual del usuario con liquidez disponible (`cash_balance`, inicial \$10,000) y vínculo proyectado `user_id`. |
| `holdings` | Exchange Spot | `[IMPLEMENTADO]` | `clever_api/db/schema.sql`, `app/models/holding.py` | Posiciones abiertas por activo con cantidad y precio promedio de compra. |
| `transactions` | Exchange Spot | `[IMPLEMENTADO]` | `clever_api/db/schema.sql`, `app/models/transaction.py` | Libro mayor inmutable de órdenes `BUY` / `SELL` ejecutadas (ampliable con `fee_amount`). |
| `pending_orders` | Exchange Spot | `[PROYECTADO]` | `PROJECT_OVERVIEW_MASTER.md` (Módulo 4) | Órdenes automáticas `LIMIT`, `STOP_LOSS` y `TAKE_PROFIT` pendientes de ejecución. |
| `market_events` | Exchange Spot | `[IMPLEMENTADO]` | `clever_api/app/models/market_event.py` | Noticias y catalizadores de mercado generados o disparados en el simulador. |
| `market_event_impacts` | Exchange Spot | `[PROYECTADO]` | `event_service.py` (`impact_data`), `PROJECT_OVERVIEW_MASTER.md` | Desglose relacional de variación porcentual, sentimiento y razón por cada activo afectado en un evento. |

---

## 6. Reglas de Integridad y Consideraciones para Implementación Futura

1. **Unificación de Identidad (`users.id` vs `portfolios.id`)**: Actualmente `portfolios.id` es `VARCHAR(64)` con valor por defecto `'default_user'`. Al integrar ambos backends o autenticar el Exchange por usuario, conviene agregar la columna `user_id INT NULL UNIQUE` en `portfolios` con clave foránea hacia `users(id)` (y crear automáticamente un portafolio con \$10,000.00 al registrar cada usuario).
2. **Indices únicos compuestos recomendados**:
   - `user_interests (user_id, category_id)`
   - `user_progress (user_id, module_id)`
   - `user_challenges (user_id, challenge_id)`
   - `user_achievements (user_id, achievement_id)`
   - `user_owned_items (user_id, item_id)`
   - `user_daily_missions (user_id, mission_id, mission_date)`
   - `community_post_likes (post_id, user_id)`
   - `holdings (portfolio_id, asset_id)`
   - `oauth_accounts (provider, provider_user_id)`
3. **Sincronización de `market_events` en SQL**: Aunque `clever_api/app/models/market_event.py` existe y se crea automáticamente en tiempo de ejecución con SQLAlchemy, la tabla `market_events` no figura en `clever_api/db/schema.sql`, por lo que debe añadirse en caso de despliegues manuales por SQL.
4. **Cálculo de Ranking Global**: No requiere tabla propia; se resuelve con consulta ordenada sobre `users` (`level`, `xp`, `streak`) en el módulo educativo y no por patrimonio del simulador, tal como establece la regla de negocio del proyecto.
