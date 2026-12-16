-- =====================================================================
-- 01_ddl_tables.sql — Tablolar (DDL)
-- Kaynak: report/03_veri_sozlugu.md (iki dosya birebir aynı olmalı)
--
-- Sıra önemli: bir tablo, FK ile başvurduğu tablodan SONRA oluşturulur.
--   roles → users → collections → field_definitions → select_options
--   → items → item_field_values → checklist_items → reminders
--   → tags → item_tags → collection_shares → sessions → activity_log
-- =====================================================================

-- Şifre hash'i (crypt, gen_salt) ve oturum token'ı (gen_random_bytes) için
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ---------------------------------------------------------------------
-- GÜÇLÜ VARLIKLAR
-- ---------------------------------------------------------------------

-- R1: Role 1..1 — 0..* User
CREATE TABLE roles (
    role_id   SMALLINT     GENERATED ALWAYS AS IDENTITY,
    name      VARCHAR(20)  NOT NULL,

    CONSTRAINT pk_roles        PRIMARY KEY (role_id),
    CONSTRAINT uq_roles_name   UNIQUE (name),
    CONSTRAINT ck_roles_name   CHECK (name IN ('admin', 'editor', 'viewer'))
);

CREATE TABLE users (
    user_id        BIGINT        GENERATED ALWAYS AS IDENTITY,
    role_id        SMALLINT      NOT NULL,
    email          VARCHAR(255)  NOT NULL,
    password_hash  TEXT          NOT NULL,
    full_name      VARCHAR(100)  NOT NULL,
    created_at     TIMESTAMPTZ   NOT NULL DEFAULT now(),
    theme          VARCHAR(20)   NOT NULL DEFAULT 'ocean',   -- arayüz teması (kullanıcı seçer)

    CONSTRAINT pk_users            PRIMARY KEY (user_id),
    CONSTRAINT fk_users_role       FOREIGN KEY (role_id)
        REFERENCES roles (role_id) ON DELETE RESTRICT,   -- kullanılan rol silinemez
    CONSTRAINT uq_users_email      UNIQUE (email),
    CONSTRAINT ck_users_email      CHECK (email LIKE '%_@_%._%'),
    CONSTRAINT ck_users_full_name  CHECK (btrim(full_name) <> ''),
    CONSTRAINT ck_users_theme      CHECK (theme IN (
        'ocean', 'coffee', 'nature', 'cyber', 'crimson', 'cosmic',
        'clinic', 'tactile', 'moon', 'fuji', 'sakura'))
);

-- R2: User 1..1 — 0..* Collection
CREATE TABLE collections (
    collection_id  BIGINT        GENERATED ALWAYS AS IDENTITY,
    owner_id       BIGINT        NOT NULL,
    name           VARCHAR(100)  NOT NULL,
    description    TEXT,
    color          CHAR(7)       NOT NULL DEFAULT '#3B82F6',
    created_at     TIMESTAMPTZ   NOT NULL DEFAULT now(),

    CONSTRAINT pk_collections             PRIMARY KEY (collection_id),
    CONSTRAINT fk_collections_owner       FOREIGN KEY (owner_id)
        REFERENCES users (user_id) ON DELETE CASCADE,
    CONSTRAINT uq_collections_owner_name  UNIQUE (owner_id, name),
    CONSTRAINT ck_collections_name        CHECK (btrim(name) <> ''),
    CONSTRAINT ck_collections_color       CHECK (color ~ '^#[0-9A-Fa-f]{6}$')
);

-- R4: Collection 1..1 — 0..* FieldDefinition
CREATE TABLE field_definitions (
    field_id       BIGINT        GENERATED ALWAYS AS IDENTITY,
    collection_id  BIGINT        NOT NULL,
    name           VARCHAR(100)  NOT NULL,
    field_type     VARCHAR(10)   NOT NULL,
    is_required    BOOLEAN       NOT NULL DEFAULT false,
    position       SMALLINT      NOT NULL DEFAULT 0,

    CONSTRAINT pk_field_definitions        PRIMARY KEY (field_id),
    CONSTRAINT fk_field_definitions_coll   FOREIGN KEY (collection_id)
        REFERENCES collections (collection_id) ON DELETE CASCADE,
    CONSTRAINT uq_field_definitions_name   UNIQUE (collection_id, name),
    CONSTRAINT ck_field_definitions_name   CHECK (btrim(name) <> ''),
    CONSTRAINT ck_field_definitions_type   CHECK (field_type IN ('text', 'number', 'date', 'checkbox', 'select')),
    CONSTRAINT ck_field_definitions_pos    CHECK (position >= 0)
);

-- ---------------------------------------------------------------------
-- ZAYIF VARLIK: SelectOption (sahibi FieldDefinition) — R7
-- PK = sahibin PK'si (field_id) + kısmi anahtar (option_no)
-- Sahip alanın field_type = 'select' olması trigger ile kontrol edilir (05_triggers.sql)
-- ---------------------------------------------------------------------
CREATE TABLE select_options (
    field_id   BIGINT        NOT NULL,
    option_no  SMALLINT      NOT NULL,
    label      VARCHAR(100)  NOT NULL,

    CONSTRAINT pk_select_options        PRIMARY KEY (field_id, option_no),
    CONSTRAINT fk_select_options_field  FOREIGN KEY (field_id)
        REFERENCES field_definitions (field_id) ON DELETE CASCADE,
    CONSTRAINT uq_select_options_label  UNIQUE (field_id, label),
    CONSTRAINT ck_select_options_no     CHECK (option_no > 0),
    CONSTRAINT ck_select_options_label  CHECK (btrim(label) <> '')
);

-- R5: Collection 1..1 — 0..* Item   |   R6: User 0..1 — 0..* Item
CREATE TABLE items (
    item_id        BIGINT        GENERATED ALWAYS AS IDENTITY,
    collection_id  BIGINT        NOT NULL,
    created_by     BIGINT,                                   -- hesap silinirse NULL
    title          VARCHAR(200)  NOT NULL,
    description    TEXT,
    status         VARCHAR(20)   NOT NULL DEFAULT 'todo',
    priority       VARCHAR(10)   NOT NULL DEFAULT 'medium',
    due_at         TIMESTAMPTZ,
    completed_at   TIMESTAMPTZ,                              -- trigger doldurur
    created_at     TIMESTAMPTZ   NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ   NOT NULL DEFAULT now(),     -- trigger günceller

    CONSTRAINT pk_items             PRIMARY KEY (item_id),
    CONSTRAINT fk_items_collection  FOREIGN KEY (collection_id)
        REFERENCES collections (collection_id) ON DELETE CASCADE,
    CONSTRAINT fk_items_created_by  FOREIGN KEY (created_by)
        REFERENCES users (user_id) ON DELETE SET NULL,
    CONSTRAINT ck_items_title       CHECK (btrim(title) <> ''),
    CONSTRAINT ck_items_status      CHECK (status IN ('todo', 'in_progress', 'done', 'cancelled')),
    CONSTRAINT ck_items_priority    CHECK (priority IN ('low', 'medium', 'high')),
    CONSTRAINT ck_items_completed   CHECK ((status = 'done') = (completed_at IS NOT NULL))
);

-- ---------------------------------------------------------------------
-- ZAYIF VARLIK + M:N: ItemFieldValue (sahipleri Item ve FieldDefinition) — R10, R15
-- Bir satırda en fazla bir değer kolonu dolu olabilir.
-- Dolu kolonun alanın tipiyle uyuşması trigger ile kontrol edilir.
-- ---------------------------------------------------------------------
CREATE TABLE item_field_values (
    item_id       BIGINT         NOT NULL,
    field_id      BIGINT         NOT NULL,
    value_text    TEXT,
    value_number  NUMERIC(12,2),
    value_date    DATE,
    value_bool    BOOLEAN,
    option_no     SMALLINT,

    CONSTRAINT pk_item_field_values         PRIMARY KEY (item_id, field_id),
    CONSTRAINT fk_item_field_values_item    FOREIGN KEY (item_id)
        REFERENCES items (item_id) ON DELETE CASCADE,
    CONSTRAINT fk_item_field_values_field   FOREIGN KEY (field_id)
        REFERENCES field_definitions (field_id) ON DELETE CASCADE,
    -- R15: seçenek silinirse sadece option_no boşalır, satır kalır (PostgreSQL 15+ sözdizimi)
    CONSTRAINT fk_item_field_values_option  FOREIGN KEY (field_id, option_no)
        REFERENCES select_options (field_id, option_no) ON DELETE SET NULL (option_no),
    CONSTRAINT ck_item_field_values_one     CHECK (num_nonnulls(value_text, value_number, value_date, value_bool, option_no) <= 1)
);

-- ZAYIF VARLIK: ChecklistItem (sahibi Item) — R8
CREATE TABLE checklist_items (
    item_id  BIGINT        NOT NULL,
    line_no  SMALLINT      NOT NULL,
    content  VARCHAR(300)  NOT NULL,
    is_done  BOOLEAN       NOT NULL DEFAULT false,

    CONSTRAINT pk_checklist_items          PRIMARY KEY (item_id, line_no),
    CONSTRAINT fk_checklist_items_item     FOREIGN KEY (item_id)
        REFERENCES items (item_id) ON DELETE CASCADE,
    CONSTRAINT ck_checklist_items_line_no  CHECK (line_no > 0),
    CONSTRAINT ck_checklist_items_content  CHECK (btrim(content) <> '')
);

-- ZAYIF VARLIK: Reminder (sahibi Item) — R9
CREATE TABLE reminders (
    item_id      BIGINT       NOT NULL,
    reminder_no  SMALLINT     NOT NULL,
    remind_at    TIMESTAMPTZ  NOT NULL,
    is_sent      BOOLEAN      NOT NULL DEFAULT false,

    CONSTRAINT pk_reminders       PRIMARY KEY (item_id, reminder_no),
    CONSTRAINT fk_reminders_item  FOREIGN KEY (item_id)
        REFERENCES items (item_id) ON DELETE CASCADE,
    CONSTRAINT ck_reminders_no    CHECK (reminder_no > 0)
);

-- R12: User 1..1 — 0..* Tag
CREATE TABLE tags (
    tag_id    BIGINT       GENERATED ALWAYS AS IDENTITY,
    owner_id  BIGINT       NOT NULL,
    name      VARCHAR(50)  NOT NULL,

    CONSTRAINT pk_tags             PRIMARY KEY (tag_id),
    CONSTRAINT fk_tags_owner       FOREIGN KEY (owner_id)
        REFERENCES users (user_id) ON DELETE CASCADE,
    CONSTRAINT uq_tags_owner_name  UNIQUE (owner_id, name),
    CONSTRAINT ck_tags_name        CHECK (btrim(name) <> '')
);

-- ---------------------------------------------------------------------
-- İLİŞKİ TABLOLARI (M:N)
-- ---------------------------------------------------------------------

-- R11: Item 0..* — 0..* Tag
CREATE TABLE item_tags (
    item_id  BIGINT  NOT NULL,
    tag_id   BIGINT  NOT NULL,

    CONSTRAINT pk_item_tags       PRIMARY KEY (item_id, tag_id),
    CONSTRAINT fk_item_tags_item  FOREIGN KEY (item_id)
        REFERENCES items (item_id) ON DELETE CASCADE,
    CONSTRAINT fk_item_tags_tag   FOREIGN KEY (tag_id)
        REFERENCES tags (tag_id) ON DELETE CASCADE
);

-- R3: Collection 0..* — 0..* User (paylaşım)
-- Kullanıcının kendi koleksiyonunu kendisiyle paylaşamaması trigger ile kontrol edilir.
CREATE TABLE collection_shares (
    collection_id  BIGINT       NOT NULL,
    user_id        BIGINT       NOT NULL,
    permission     VARCHAR(5)   NOT NULL DEFAULT 'read',
    shared_at      TIMESTAMPTZ  NOT NULL DEFAULT now(),

    CONSTRAINT pk_collection_shares             PRIMARY KEY (collection_id, user_id),
    CONSTRAINT fk_collection_shares_collection  FOREIGN KEY (collection_id)
        REFERENCES collections (collection_id) ON DELETE CASCADE,
    CONSTRAINT fk_collection_shares_user        FOREIGN KEY (user_id)
        REFERENCES users (user_id) ON DELETE CASCADE,
    CONSTRAINT ck_collection_shares_permission  CHECK (permission IN ('read', 'write'))
);

-- ---------------------------------------------------------------------
-- SİSTEM TABLOLARI
-- ---------------------------------------------------------------------

-- R13: User 1..1 — 0..* Session (oturum süresi 7 gün)
CREATE TABLE sessions (
    token       CHAR(64)     NOT NULL DEFAULT encode(gen_random_bytes(32), 'hex'),
    user_id     BIGINT       NOT NULL,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
    expires_at  TIMESTAMPTZ  NOT NULL DEFAULT now() + INTERVAL '7 days',

    CONSTRAINT pk_sessions          PRIMARY KEY (token),
    CONSTRAINT fk_sessions_user     FOREIGN KEY (user_id)
        REFERENCES users (user_id) ON DELETE CASCADE,
    CONSTRAINT ck_sessions_expires  CHECK (expires_at > created_at)
);

-- R14: User 0..1 — 0..* ActivityLog
-- Bu tabloya SADECE trigger'lar yazar (06_roles_grants.sql uygulama rolüne INSERT vermez).
CREATE TABLE activity_log (
    log_id      BIGINT       GENERATED ALWAYS AS IDENTITY,
    user_id     BIGINT,
    table_name  VARCHAR(50)  NOT NULL,
    record_id   TEXT         NOT NULL,   -- bileşik anahtarlar "42:2" biçiminde
    action      VARCHAR(6)   NOT NULL,
    details     JSONB,
    changed_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),

    CONSTRAINT pk_activity_log         PRIMARY KEY (log_id),
    CONSTRAINT fk_activity_log_user    FOREIGN KEY (user_id)
        REFERENCES users (user_id) ON DELETE SET NULL,   -- log kaybolmaz
    CONSTRAINT ck_activity_log_action  CHECK (action IN ('INSERT', 'UPDATE', 'DELETE'))
);
