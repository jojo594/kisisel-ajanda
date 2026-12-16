-- =====================================================================
-- 04_procedures.sql — Stored procedure'lar (veri değiştiren işlemler)
--
-- Uygulama veri değiştirirken bu procedure'ları CALL ile çağırır, ör.:
--   CALL sp_create_item($1, $2, $3, $4, $5, $6, $7, $8, NULL);
-- INOUT parametreler (yeni kaydın id'si) sonuç satırı olarak döner.
--
-- Her procedure:
--   1) fn_set_actor(p_user_id) → activity_log trigger'ı işlemi yapanı bilir
--   2) yetki kontrolü (fn_assert_can_write / fn_assert_not_viewer + sahiplik / admin)
--   3) INSERT / UPDATE / DELETE
-- Hatalar Türkçe mesajla RAISE edilir; uygulama mesajı kullanıcıya gösterir.
--
-- Gruplar: Kullanıcı · Koleksiyon · Özel alan · Kayıt (item) · Alan değeri
--          · Etiket · Alt adım · Hatırlatıcı · Paylaşım · Admin · Bakım
-- =====================================================================


-- =====================================================================
-- KULLANICI
-- =====================================================================

-- Kayıt ol: şifre pgcrypto (bcrypt) ile hash'lenir, varsayılan rol 'editor'
CREATE OR REPLACE PROCEDURE sp_register_user(
    p_email      TEXT,
    p_password   TEXT,
    p_full_name  TEXT,
    INOUT p_user_id BIGINT DEFAULT NULL
)
LANGUAGE plpgsql
AS $$
BEGIN
    IF p_password IS NULL OR length(p_password) < 8 THEN
        RAISE EXCEPTION 'Şifre en az 8 karakter olmalı';
    END IF;
    IF lower(btrim(p_email)) !~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$' THEN
        RAISE EXCEPTION 'Geçersiz e-posta adresi';
    END IF;

    INSERT INTO users (role_id, email, password_hash, full_name)
    VALUES ((SELECT role_id FROM roles WHERE name = 'editor'),
            lower(btrim(p_email)),
            crypt(p_password, gen_salt('bf')),
            btrim(p_full_name))
    RETURNING user_id INTO p_user_id;
EXCEPTION
    WHEN unique_violation THEN
        RAISE EXCEPTION 'Bu e-posta adresi zaten kayıtlı';
    WHEN check_violation THEN
        RAISE EXCEPTION 'Geçersiz e-posta veya ad soyad';
END;
$$;

-- Profil güncelle (ad soyad, e-posta)
CREATE OR REPLACE PROCEDURE sp_update_profile(
    p_user_id    BIGINT,
    p_full_name  TEXT,
    p_email      TEXT
)
LANGUAGE plpgsql
AS $$
BEGIN
    PERFORM fn_set_actor(p_user_id);

    IF lower(btrim(p_email)) !~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$' THEN
        RAISE EXCEPTION 'Geçersiz e-posta adresi';
    END IF;

    UPDATE users
    SET full_name = btrim(p_full_name),
        email     = lower(btrim(p_email))
    WHERE user_id = p_user_id;
EXCEPTION
    WHEN unique_violation THEN
        RAISE EXCEPTION 'Bu e-posta adresi başka bir hesapta kullanılıyor';
    WHEN check_violation THEN
        RAISE EXCEPTION 'Geçersiz e-posta veya ad soyad';
END;
$$;

-- Arayüz temasını seç. İzin verilen temalar ck_users_theme kısıtındadır;
-- her rol (viewer dahil) kendi temasını değiştirebilir.
CREATE OR REPLACE PROCEDURE sp_set_theme(
    p_user_id  BIGINT,
    p_theme    TEXT
)
LANGUAGE plpgsql
AS $$
BEGIN
    PERFORM fn_set_actor(p_user_id);

    UPDATE users SET theme = p_theme
    WHERE user_id = p_user_id AND theme IS DISTINCT FROM p_theme;
EXCEPTION
    WHEN check_violation OR not_null_violation OR string_data_right_truncation THEN
        RAISE EXCEPTION 'Geçersiz tema: %', p_theme;
END;
$$;

-- Şifre değiştir: eski şifre doğrulanır, tüm oturumlar kapatılır
CREATE OR REPLACE PROCEDURE sp_change_password(
    p_user_id       BIGINT,
    p_old_password  TEXT,
    p_new_password  TEXT
)
LANGUAGE plpgsql
AS $$
BEGIN
    PERFORM fn_set_actor(p_user_id);

    IF NOT EXISTS (SELECT 1 FROM users
                   WHERE user_id = p_user_id
                     AND password_hash = crypt(p_old_password, password_hash)) THEN
        RAISE EXCEPTION 'Mevcut şifre hatalı';
    END IF;

    IF p_new_password IS NULL OR length(p_new_password) < 8 THEN
        RAISE EXCEPTION 'Yeni şifre en az 8 karakter olmalı';
    END IF;

    UPDATE users
    SET password_hash = crypt(p_new_password, gen_salt('bf'))
    WHERE user_id = p_user_id;

    DELETE FROM sessions WHERE user_id = p_user_id;
END;
$$;

-- Çıkış: oturumu sil
CREATE OR REPLACE PROCEDURE sp_logout(p_token TEXT)
LANGUAGE sql
AS $$
    DELETE FROM sessions WHERE token = p_token;
$$;


-- =====================================================================
-- KOLEKSİYON
-- =====================================================================

CREATE OR REPLACE PROCEDURE sp_create_collection(
    p_user_id      BIGINT,
    p_name         TEXT,
    p_description  TEXT,
    p_color        TEXT,
    INOUT p_collection_id BIGINT DEFAULT NULL
)
LANGUAGE plpgsql
AS $$
BEGIN
    PERFORM fn_set_actor(p_user_id);

    IF fn_user_role(p_user_id) = 'viewer' THEN
        RAISE EXCEPTION 'Viewer rolü koleksiyon oluşturamaz'
            USING ERRCODE = 'insufficient_privilege';
    END IF;

    INSERT INTO collections (owner_id, name, description, color)
    VALUES (p_user_id, btrim(p_name), nullif(btrim(p_description), ''),
            coalesce(nullif(p_color, ''), '#3B82F6'))
    RETURNING collection_id INTO p_collection_id;
EXCEPTION
    WHEN unique_violation THEN
        RAISE EXCEPTION 'Bu isimde bir koleksiyonunuz zaten var';
END;
$$;

-- Koleksiyonu sadece sahibi düzenleyebilir / silebilir
CREATE OR REPLACE PROCEDURE sp_update_collection(
    p_user_id        BIGINT,
    p_collection_id  BIGINT,
    p_name           TEXT,
    p_description    TEXT,
    p_color          TEXT
)
LANGUAGE plpgsql
AS $$
BEGIN
    PERFORM fn_set_actor(p_user_id);
    PERFORM fn_assert_not_viewer(p_user_id);

    IF NOT fn_is_collection_owner(p_user_id, p_collection_id) THEN
        RAISE EXCEPTION 'Koleksiyonu sadece sahibi düzenleyebilir'
            USING ERRCODE = 'insufficient_privilege';
    END IF;

    UPDATE collections
    SET name        = btrim(p_name),
        description = nullif(btrim(p_description), ''),
        color       = coalesce(nullif(p_color, ''), color)
    WHERE collection_id = p_collection_id;
EXCEPTION
    WHEN unique_violation THEN
        RAISE EXCEPTION 'Bu isimde bir koleksiyonunuz zaten var';
END;
$$;

-- Silme: alanlar, kayıtlar, değerler, alt adımlar, paylaşımlar CASCADE ile gider
CREATE OR REPLACE PROCEDURE sp_delete_collection(
    p_user_id        BIGINT,
    p_collection_id  BIGINT
)
LANGUAGE plpgsql
AS $$
BEGIN
    PERFORM fn_set_actor(p_user_id);
    PERFORM fn_assert_not_viewer(p_user_id);

    IF NOT fn_is_collection_owner(p_user_id, p_collection_id) THEN
        RAISE EXCEPTION 'Koleksiyonu sadece sahibi silebilir'
            USING ERRCODE = 'insufficient_privilege';
    END IF;

    DELETE FROM collections WHERE collection_id = p_collection_id;
END;
$$;


-- =====================================================================
-- ÖZEL ALAN (field_definitions + select_options)
-- Alan tanımlamak koleksiyonun yapısını değiştirir → sadece sahip.
-- =====================================================================

-- Alan ekle; seçim tipindeyse p_options dizisinden seçenekleri de oluşturur
CREATE OR REPLACE PROCEDURE sp_add_field(
    p_user_id        BIGINT,
    p_collection_id  BIGINT,
    p_name           TEXT,
    p_field_type     TEXT,
    p_is_required    BOOLEAN,
    p_options        TEXT[],
    INOUT p_field_id BIGINT DEFAULT NULL
)
LANGUAGE plpgsql
AS $$
BEGIN
    PERFORM fn_set_actor(p_user_id);

    IF NOT fn_is_collection_owner(p_user_id, p_collection_id)
       OR fn_user_role(p_user_id) = 'viewer' THEN
        RAISE EXCEPTION 'Alanları sadece koleksiyon sahibi düzenleyebilir'
            USING ERRCODE = 'insufficient_privilege';
    END IF;

    IF p_field_type = 'select' AND coalesce(cardinality(p_options), 0) = 0 THEN
        RAISE EXCEPTION 'Seçim tipindeki alan için en az bir seçenek girin';
    END IF;

    INSERT INTO field_definitions (collection_id, name, field_type, is_required, position)
    VALUES (p_collection_id, btrim(p_name), p_field_type, coalesce(p_is_required, false),
            (SELECT coalesce(max(position) + 1, 0)
             FROM field_definitions WHERE collection_id = p_collection_id))
    RETURNING field_id INTO p_field_id;

    IF p_field_type = 'select' THEN
        INSERT INTO select_options (field_id, option_no, label)
        SELECT p_field_id, o.n, btrim(o.label)
        FROM unnest(p_options) WITH ORDINALITY AS o(label, n)
        WHERE btrim(o.label) <> '';
    END IF;
EXCEPTION
    WHEN unique_violation THEN
        RAISE EXCEPTION 'Bu koleksiyonda aynı isimde alan veya aynı seçenek iki kez var';
    WHEN check_violation THEN
        RAISE EXCEPTION 'Geçersiz alan tipi: % (text, number, date, checkbox, select)', p_field_type;
END;
$$;

-- Alanın adını / zorunluluğunu / sırasını değiştir (tip değiştirilemez:
-- mevcut değerler yeni tiple uyuşmayabilir)
CREATE OR REPLACE PROCEDURE sp_update_field(
    p_user_id      BIGINT,
    p_field_id     BIGINT,
    p_name         TEXT,
    p_is_required  BOOLEAN,
    p_position     SMALLINT
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_collection_id BIGINT;
BEGIN
    PERFORM fn_set_actor(p_user_id);
    PERFORM fn_assert_not_viewer(p_user_id);

    SELECT collection_id INTO v_collection_id FROM field_definitions WHERE field_id = p_field_id;
    IF NOT fn_is_collection_owner(p_user_id, v_collection_id) THEN
        RAISE EXCEPTION 'Alanları sadece koleksiyon sahibi düzenleyebilir'
            USING ERRCODE = 'insufficient_privilege';
    END IF;

    UPDATE field_definitions
    SET name        = btrim(p_name),
        is_required = coalesce(p_is_required, is_required),
        position    = coalesce(p_position, position)
    WHERE field_id = p_field_id;
EXCEPTION
    WHEN unique_violation THEN
        RAISE EXCEPTION 'Bu koleksiyonda aynı isimde bir alan zaten var';
END;
$$;

-- Alanı sil: tüm kayıtlardaki değerleri ve seçenekleri CASCADE ile gider
CREATE OR REPLACE PROCEDURE sp_delete_field(
    p_user_id   BIGINT,
    p_field_id  BIGINT
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_collection_id BIGINT;
BEGIN
    PERFORM fn_set_actor(p_user_id);
    PERFORM fn_assert_not_viewer(p_user_id);

    SELECT collection_id INTO v_collection_id FROM field_definitions WHERE field_id = p_field_id;
    IF NOT fn_is_collection_owner(p_user_id, v_collection_id) THEN
        RAISE EXCEPTION 'Alanları sadece koleksiyon sahibi silebilir'
            USING ERRCODE = 'insufficient_privilege';
    END IF;

    DELETE FROM field_definitions WHERE field_id = p_field_id;
END;
$$;

-- Seçim alanına yeni seçenek ekle (zayıf varlık: option_no alan içinde sıradaki numara)
CREATE OR REPLACE PROCEDURE sp_add_select_option(
    p_user_id   BIGINT,
    p_field_id  BIGINT,
    p_label     TEXT,
    INOUT p_option_no SMALLINT DEFAULT NULL
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_collection_id BIGINT;
BEGIN
    PERFORM fn_set_actor(p_user_id);
    PERFORM fn_assert_not_viewer(p_user_id);

    SELECT collection_id INTO v_collection_id FROM field_definitions WHERE field_id = p_field_id;
    IF NOT fn_is_collection_owner(p_user_id, v_collection_id) THEN
        RAISE EXCEPTION 'Seçenekleri sadece koleksiyon sahibi düzenleyebilir'
            USING ERRCODE = 'insufficient_privilege';
    END IF;

    INSERT INTO select_options (field_id, option_no, label)
    VALUES (p_field_id,
            (SELECT coalesce(max(option_no), 0) + 1 FROM select_options WHERE field_id = p_field_id),
            btrim(p_label))
    RETURNING option_no INTO p_option_no;
EXCEPTION
    WHEN unique_violation THEN
        RAISE EXCEPTION 'Bu seçenek zaten var';
END;
$$;


-- =====================================================================
-- KAYIT (items)
-- =====================================================================

-- Kayıt oluştur; etiketler (isimle) ve alt adımlar aynı işlemde eklenir
CREATE OR REPLACE PROCEDURE sp_create_item(
    p_user_id        BIGINT,
    p_collection_id  BIGINT,
    p_title          TEXT,
    p_description    TEXT,
    p_priority       TEXT,
    p_due_at         TIMESTAMPTZ,
    p_tags           TEXT[],
    p_checklist      TEXT[],
    INOUT p_item_id  BIGINT DEFAULT NULL
)
LANGUAGE plpgsql
AS $$
BEGIN
    PERFORM fn_set_actor(p_user_id);
    PERFORM fn_assert_can_write(p_user_id, p_collection_id);

    INSERT INTO items (collection_id, created_by, title, description, priority, due_at)
    VALUES (p_collection_id, p_user_id, btrim(p_title), nullif(btrim(p_description), ''),
            coalesce(nullif(p_priority, ''), 'medium'), p_due_at)
    RETURNING item_id INTO p_item_id;

    IF coalesce(cardinality(p_checklist), 0) > 0 THEN
        INSERT INTO checklist_items (item_id, line_no, content)
        SELECT p_item_id, c.n, btrim(c.content)
        FROM unnest(p_checklist) WITH ORDINALITY AS c(content, n)
        WHERE btrim(c.content) <> '';
    END IF;

    IF coalesce(cardinality(p_tags), 0) > 0 THEN
        CALL sp_set_item_tags(p_user_id, p_item_id, p_tags);
    END IF;
END;
$$;

-- Kaydı güncelle (completed_at ve updated_at trigger'lar tarafından ayarlanır)
CREATE OR REPLACE PROCEDURE sp_update_item(
    p_user_id      BIGINT,
    p_item_id      BIGINT,
    p_title        TEXT,
    p_description  TEXT,
    p_status       TEXT,
    p_priority     TEXT,
    p_due_at       TIMESTAMPTZ
)
LANGUAGE plpgsql
AS $$
BEGIN
    PERFORM fn_set_actor(p_user_id);
    PERFORM fn_assert_can_write(p_user_id, (SELECT collection_id FROM items WHERE item_id = p_item_id));

    UPDATE items
    SET title       = btrim(p_title),
        description = nullif(btrim(p_description), ''),
        status      = p_status,
        priority    = p_priority,
        due_at      = p_due_at
    WHERE item_id = p_item_id;
END;
$$;

-- Tamamla: tüm alt adımları işaretler ve kaydı 'done' yapar
CREATE OR REPLACE PROCEDURE sp_complete_item(
    p_user_id  BIGINT,
    p_item_id  BIGINT
)
LANGUAGE plpgsql
AS $$
BEGIN
    PERFORM fn_set_actor(p_user_id);
    PERFORM fn_assert_can_write(p_user_id, (SELECT collection_id FROM items WHERE item_id = p_item_id));

    UPDATE checklist_items SET is_done = true WHERE item_id = p_item_id AND NOT is_done;
    UPDATE items SET status = 'done' WHERE item_id = p_item_id AND status <> 'done';
END;
$$;

CREATE OR REPLACE PROCEDURE sp_delete_item(
    p_user_id  BIGINT,
    p_item_id  BIGINT
)
LANGUAGE plpgsql
AS $$
BEGIN
    PERFORM fn_set_actor(p_user_id);
    PERFORM fn_assert_can_write(p_user_id, (SELECT collection_id FROM items WHERE item_id = p_item_id));

    DELETE FROM items WHERE item_id = p_item_id;
END;
$$;


-- =====================================================================
-- ALAN DEĞERİ (item_field_values)
-- =====================================================================

-- Bir kaydın özel alanına değer yaz. Değer metin olarak gelir, alanın tipine
-- göre doğru kolona çevrilir. Boş değer = satırı sil.
--   number   → value_number  ("16,5" de kabul edilir)
--   date     → value_date    ("2026-12-06")
--   checkbox → value_bool    (true/false/1/0/evet/hayır/on)
--   select   → option_no     (seçenek numarası)
CREATE OR REPLACE PROCEDURE sp_set_field_value(
    p_user_id   BIGINT,
    p_item_id   BIGINT,
    p_field_id  BIGINT,
    p_value     TEXT
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_type   VARCHAR;
    v_value  TEXT := nullif(btrim(p_value), '');
BEGIN
    PERFORM fn_set_actor(p_user_id);
    PERFORM fn_assert_can_write(p_user_id, (SELECT collection_id FROM items WHERE item_id = p_item_id));

    SELECT field_type INTO v_type FROM field_definitions WHERE field_id = p_field_id;
    IF v_type IS NULL THEN
        RAISE EXCEPTION 'Alan bulunamadı';
    END IF;

    IF v_value IS NULL THEN
        DELETE FROM item_field_values WHERE item_id = p_item_id AND field_id = p_field_id;
        RETURN;
    END IF;

    INSERT INTO item_field_values (item_id, field_id, value_text, value_number, value_date, value_bool, option_no)
    VALUES (
        p_item_id, p_field_id,
        CASE WHEN v_type = 'text'     THEN v_value END,
        CASE WHEN v_type = 'number'   THEN replace(v_value, ',', '.')::NUMERIC(12,2) END,
        CASE WHEN v_type = 'date'     THEN v_value::DATE END,
        CASE WHEN v_type = 'checkbox' THEN lower(v_value) IN ('true', '1', 'evet', 'on', 't') END,
        CASE WHEN v_type = 'select'   THEN v_value::SMALLINT END
    )
    ON CONFLICT (item_id, field_id) DO UPDATE
    SET value_text   = EXCLUDED.value_text,
        value_number = EXCLUDED.value_number,
        value_date   = EXCLUDED.value_date,
        value_bool   = EXCLUDED.value_bool,
        option_no    = EXCLUDED.option_no;
EXCEPTION
    WHEN invalid_text_representation OR invalid_datetime_format
         OR datetime_field_overflow OR numeric_value_out_of_range THEN
        RAISE EXCEPTION 'Değer alan tipine uymuyor (%): %', v_type, p_value;
    WHEN foreign_key_violation THEN
        RAISE EXCEPTION 'Geçersiz seçenek: %', p_value;
END;
$$;


-- =====================================================================
-- ETİKET (tags + item_tags)
-- =====================================================================

-- Kaydın etiketlerini verilen isim listesine eşitler.
-- Olmayan etiketler kullanıcının adına oluşturulur. Paylaşılan koleksiyonda
-- sadece bu kullanıcının kendi etiketleri değişir, diğerlerininkine dokunulmaz.
CREATE OR REPLACE PROCEDURE sp_set_item_tags(
    p_user_id  BIGINT,
    p_item_id  BIGINT,
    p_tags     TEXT[]
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_names TEXT[];
BEGIN
    PERFORM fn_set_actor(p_user_id);
    PERFORM fn_assert_can_write(p_user_id, (SELECT collection_id FROM items WHERE item_id = p_item_id));

    -- temizle: baştaki #, boşluk, Türkçe küçük harf, tekrarlar
    SELECT coalesce(array_agg(DISTINCT n), '{}') INTO v_names
    FROM (SELECT fn_normalize_tag(t) AS n FROM unnest(p_tags) AS t) x
    WHERE n <> '';

    INSERT INTO tags (owner_id, name)
    SELECT p_user_id, n FROM unnest(v_names) AS n
    ON CONFLICT (owner_id, name) DO NOTHING;

    DELETE FROM item_tags it
    USING tags t
    WHERE it.tag_id = t.tag_id
      AND it.item_id = p_item_id
      AND t.owner_id = p_user_id
      AND t.name <> ALL (v_names);

    INSERT INTO item_tags (item_id, tag_id)
    SELECT p_item_id, t.tag_id
    FROM tags t
    WHERE t.owner_id = p_user_id AND t.name = ANY (v_names)
    ON CONFLICT DO NOTHING;
END;
$$;

CREATE OR REPLACE PROCEDURE sp_rename_tag(
    p_user_id  BIGINT,
    p_tag_id   BIGINT,
    p_name     TEXT
)
LANGUAGE plpgsql
AS $$
BEGIN
    PERFORM fn_set_actor(p_user_id);
    PERFORM fn_assert_not_viewer(p_user_id);

    IF p_name LIKE '%,%' THEN
        RAISE EXCEPTION 'Etiket adında virgül olamaz (virgül etiketleri ayırır)';
    END IF;

    UPDATE tags SET name = fn_normalize_tag(p_name)
    WHERE tag_id = p_tag_id AND owner_id = p_user_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Etiket bulunamadı' USING ERRCODE = 'insufficient_privilege';
    END IF;
EXCEPTION
    WHEN unique_violation THEN
        RAISE EXCEPTION 'Bu isimde bir etiketiniz zaten var';
END;
$$;

CREATE OR REPLACE PROCEDURE sp_delete_tag(
    p_user_id  BIGINT,
    p_tag_id   BIGINT
)
LANGUAGE plpgsql
AS $$
BEGIN
    PERFORM fn_set_actor(p_user_id);
    PERFORM fn_assert_not_viewer(p_user_id);

    DELETE FROM tags WHERE tag_id = p_tag_id AND owner_id = p_user_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Etiket bulunamadı' USING ERRCODE = 'insufficient_privilege';
    END IF;
END;
$$;


-- =====================================================================
-- ALT ADIM (checklist_items — zayıf varlık)
-- Bütün alt adımlar işaretlenince kayıt trigger ile otomatik 'done' olur.
-- =====================================================================

CREATE OR REPLACE PROCEDURE sp_add_checklist_line(
    p_user_id  BIGINT,
    p_item_id  BIGINT,
    p_content  TEXT,
    INOUT p_line_no SMALLINT DEFAULT NULL
)
LANGUAGE plpgsql
AS $$
BEGIN
    PERFORM fn_set_actor(p_user_id);
    PERFORM fn_assert_can_write(p_user_id, (SELECT collection_id FROM items WHERE item_id = p_item_id));

    INSERT INTO checklist_items (item_id, line_no, content)
    VALUES (p_item_id,
            (SELECT coalesce(max(line_no), 0) + 1 FROM checklist_items WHERE item_id = p_item_id),
            btrim(p_content))
    RETURNING line_no INTO p_line_no;
END;
$$;

CREATE OR REPLACE PROCEDURE sp_set_checklist_line(
    p_user_id  BIGINT,
    p_item_id  BIGINT,
    p_line_no  SMALLINT,
    p_is_done  BOOLEAN
)
LANGUAGE plpgsql
AS $$
BEGIN
    PERFORM fn_set_actor(p_user_id);
    PERFORM fn_assert_can_write(p_user_id, (SELECT collection_id FROM items WHERE item_id = p_item_id));

    UPDATE checklist_items SET is_done = p_is_done
    WHERE item_id = p_item_id AND line_no = p_line_no;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Alt adım bulunamadı (silinmiş olabilir)';
    END IF;
END;
$$;

CREATE OR REPLACE PROCEDURE sp_delete_checklist_line(
    p_user_id  BIGINT,
    p_item_id  BIGINT,
    p_line_no  SMALLINT
)
LANGUAGE plpgsql
AS $$
BEGIN
    PERFORM fn_set_actor(p_user_id);
    PERFORM fn_assert_can_write(p_user_id, (SELECT collection_id FROM items WHERE item_id = p_item_id));

    DELETE FROM checklist_items WHERE item_id = p_item_id AND line_no = p_line_no;
END;
$$;


-- =====================================================================
-- HATIRLATICI (reminders — zayıf varlık)
-- =====================================================================

CREATE OR REPLACE PROCEDURE sp_add_reminder(
    p_user_id    BIGINT,
    p_item_id    BIGINT,
    p_remind_at  TIMESTAMPTZ,
    INOUT p_reminder_no SMALLINT DEFAULT NULL
)
LANGUAGE plpgsql
AS $$
BEGIN
    PERFORM fn_set_actor(p_user_id);
    PERFORM fn_assert_can_write(p_user_id, (SELECT collection_id FROM items WHERE item_id = p_item_id));

    INSERT INTO reminders (item_id, reminder_no, remind_at)
    VALUES (p_item_id,
            (SELECT coalesce(max(reminder_no), 0) + 1 FROM reminders WHERE item_id = p_item_id),
            p_remind_at)
    RETURNING reminder_no INTO p_reminder_no;
END;
$$;

CREATE OR REPLACE PROCEDURE sp_delete_reminder(
    p_user_id      BIGINT,
    p_item_id      BIGINT,
    p_reminder_no  SMALLINT
)
LANGUAGE plpgsql
AS $$
BEGIN
    PERFORM fn_set_actor(p_user_id);
    PERFORM fn_assert_can_write(p_user_id, (SELECT collection_id FROM items WHERE item_id = p_item_id));

    DELETE FROM reminders WHERE item_id = p_item_id AND reminder_no = p_reminder_no;
END;
$$;

-- Hatırlatıcı görüldü. is_sent herkes için ortak olduğundan yazma yetkisi ister:
-- sadece okuyan biri, sahibinin hatırlatıcısını kapatamaz.
CREATE OR REPLACE PROCEDURE sp_mark_reminder_sent(
    p_user_id      BIGINT,
    p_item_id      BIGINT,
    p_reminder_no  SMALLINT
)
LANGUAGE plpgsql
AS $$
BEGIN
    PERFORM fn_set_actor(p_user_id);
    PERFORM fn_assert_can_write(p_user_id, (SELECT collection_id FROM items WHERE item_id = p_item_id));

    UPDATE reminders SET is_sent = true
    WHERE item_id = p_item_id AND reminder_no = p_reminder_no;
END;
$$;


-- =====================================================================
-- PAYLAŞIM (collection_shares)
-- =====================================================================

-- Koleksiyonu e-posta ile başka bir kullanıcıyla paylaş (varsa izni günceller)
CREATE OR REPLACE PROCEDURE sp_share_collection(
    p_user_id        BIGINT,
    p_collection_id  BIGINT,
    p_email          TEXT,
    p_permission     TEXT
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_target BIGINT;
BEGIN
    PERFORM fn_set_actor(p_user_id);
    PERFORM fn_assert_not_viewer(p_user_id);

    IF NOT fn_is_collection_owner(p_user_id, p_collection_id) THEN
        RAISE EXCEPTION 'Koleksiyonu sadece sahibi paylaşabilir'
            USING ERRCODE = 'insufficient_privilege';
    END IF;

    SELECT user_id INTO v_target FROM users WHERE email = lower(btrim(p_email));
    IF v_target IS NULL THEN
        RAISE EXCEPTION 'Bu e-postayla kayıtlı kullanıcı yok: %', p_email;
    END IF;

    INSERT INTO collection_shares (collection_id, user_id, permission)
    VALUES (p_collection_id, v_target, coalesce(nullif(p_permission, ''), 'read'))
    ON CONFLICT (collection_id, user_id) DO UPDATE
    SET permission = EXCLUDED.permission;
END;
$$;

CREATE OR REPLACE PROCEDURE sp_unshare_collection(
    p_user_id         BIGINT,
    p_collection_id   BIGINT,
    p_target_user_id  BIGINT
)
LANGUAGE plpgsql
AS $$
BEGIN
    PERFORM fn_set_actor(p_user_id);

    -- sahibi herkesi çıkarabilir; paylaşılan kişi kendini çıkarabilir
    IF NOT (fn_is_collection_owner(p_user_id, p_collection_id) OR p_user_id = p_target_user_id) THEN
        RAISE EXCEPTION 'Paylaşımı sadece koleksiyon sahibi kaldırabilir'
            USING ERRCODE = 'insufficient_privilege';
    END IF;

    -- kendini çıkarmak viewer'a da açık, başkasını çıkarmak değil
    IF p_user_id <> p_target_user_id THEN
        PERFORM fn_assert_not_viewer(p_user_id);
    END IF;

    DELETE FROM collection_shares
    WHERE collection_id = p_collection_id AND user_id = p_target_user_id;
END;
$$;


-- =====================================================================
-- ADMIN
-- =====================================================================

CREATE OR REPLACE PROCEDURE sp_set_user_role(
    p_admin_id        BIGINT,
    p_target_user_id  BIGINT,
    p_role_name       TEXT
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_role_id SMALLINT;
BEGIN
    PERFORM fn_set_actor(p_admin_id);

    IF NOT fn_is_admin(p_admin_id) THEN
        RAISE EXCEPTION 'Bu işlem için admin yetkisi gerekir'
            USING ERRCODE = 'insufficient_privilege';
    END IF;
    IF p_admin_id = p_target_user_id THEN
        RAISE EXCEPTION 'Kendi rolünüzü değiştiremezsiniz (sistemde admin kalmalı)';
    END IF;

    SELECT role_id INTO v_role_id FROM roles WHERE name = p_role_name;
    IF v_role_id IS NULL THEN
        RAISE EXCEPTION 'Geçersiz rol: % (admin, editor, viewer)', p_role_name;
    END IF;

    UPDATE users SET role_id = v_role_id WHERE user_id = p_target_user_id;
END;
$$;

-- Kullanıcıyı sil: koleksiyonları, etiketleri, oturumları CASCADE ile gider;
-- başkalarının koleksiyonuna eklediği kayıtlar kalır (created_by → NULL)
CREATE OR REPLACE PROCEDURE sp_delete_user(
    p_admin_id        BIGINT,
    p_target_user_id  BIGINT
)
LANGUAGE plpgsql
AS $$
BEGIN
    PERFORM fn_set_actor(p_admin_id);

    IF NOT fn_is_admin(p_admin_id) THEN
        RAISE EXCEPTION 'Bu işlem için admin yetkisi gerekir'
            USING ERRCODE = 'insufficient_privilege';
    END IF;
    IF p_admin_id = p_target_user_id THEN
        RAISE EXCEPTION 'Kendi hesabınızı buradan silemezsiniz';
    END IF;

    DELETE FROM users WHERE user_id = p_target_user_id;
END;
$$;


-- =====================================================================
-- BAKIM
-- =====================================================================

-- Süresi dolmuş oturumları temizler
CREATE OR REPLACE PROCEDURE sp_cleanup_sessions()
LANGUAGE sql
AS $$
    DELETE FROM sessions WHERE expires_at <= now();
$$;
