-- =====================================================================
-- 03_functions.sql — Fonksiyonlar (değer / tablo döndüren)
--
-- Yetki modeli (uygulama rolleri):
--   admin  : kullanıcı yönetimi, rol atama, aktivite günlüğü, genel istatistik.
--            Başkalarının ajandasını OKUYAMAZ (gizlilik).
--   editor : kendi koleksiyonlarında her şey; kendisiyle 'write' izniyle
--            paylaşılan koleksiyonlara kayıt ekleyip düzenleyebilir.
--   viewer : salt okunur; sadece kendisiyle paylaşılan koleksiyonları görür.
-- Koleksiyon paylaşım izinleri: read / write (collection_shares.permission)
--
-- İçerik:
--   Yardımcı : fn_user_role, fn_is_admin, fn_can_read, fn_can_write,
--              fn_is_collection_owner, fn_assert_can_write, fn_assert_not_viewer,
--              fn_normalize_tag, fn_set_actor
--   Oturum   : fn_login, fn_session_user
--   Ekranlar : fn_search_items, fn_dashboard_stats, fn_collection_summary,
--              fn_pending_reminders, fn_admin_user_list
-- =====================================================================


-- ---------------------------------------------------------------------
-- YARDIMCI FONKSİYONLAR
-- ---------------------------------------------------------------------

-- Kullanıcının rol adı ('admin' | 'editor' | 'viewer'), kullanıcı yoksa NULL
CREATE OR REPLACE FUNCTION fn_user_role(p_user_id BIGINT)
RETURNS VARCHAR
LANGUAGE sql STABLE
AS $$
    SELECT r.name
    FROM users u
    JOIN roles r ON r.role_id = u.role_id
    WHERE u.user_id = p_user_id;
$$;

CREATE OR REPLACE FUNCTION fn_is_admin(p_user_id BIGINT)
RETURNS BOOLEAN
LANGUAGE sql STABLE
AS $$
    SELECT coalesce(fn_user_role(p_user_id) = 'admin', false);
$$;

-- Koleksiyonun sahibi mi?
CREATE OR REPLACE FUNCTION fn_is_collection_owner(p_user_id BIGINT, p_collection_id BIGINT)
RETURNS BOOLEAN
LANGUAGE sql STABLE
AS $$
    SELECT EXISTS (
        SELECT 1 FROM collections
        WHERE collection_id = p_collection_id AND owner_id = p_user_id
    );
$$;

-- Okuma yetkisi: sahibi veya kendisiyle paylaşılmış (read ya da write)
CREATE OR REPLACE FUNCTION fn_can_read(p_user_id BIGINT, p_collection_id BIGINT)
RETURNS BOOLEAN
LANGUAGE sql STABLE
AS $$
    SELECT fn_is_collection_owner(p_user_id, p_collection_id)
        OR EXISTS (
            SELECT 1 FROM collection_shares
            WHERE collection_id = p_collection_id AND user_id = p_user_id
        );
$$;

-- Yazma yetkisi: viewer rolü hiçbir yere yazamaz;
-- diğerleri kendi koleksiyonuna veya 'write' izniyle paylaşılana yazabilir.
CREATE OR REPLACE FUNCTION fn_can_write(p_user_id BIGINT, p_collection_id BIGINT)
RETURNS BOOLEAN
LANGUAGE sql STABLE
AS $$
    SELECT coalesce(fn_user_role(p_user_id) <> 'viewer', false)
       AND (
            fn_is_collection_owner(p_user_id, p_collection_id)
         OR EXISTS (
                SELECT 1 FROM collection_shares
                WHERE collection_id = p_collection_id
                  AND user_id = p_user_id
                  AND permission = 'write'
            )
       );
$$;

-- Yazma yetkisi yoksa hata fırlatır (procedure'ların ilk satırı).
-- Koleksiyon NULL ise kayıt silinmiş demektir (başka sekmede / başka kullanıcı tarafından).
CREATE OR REPLACE FUNCTION fn_assert_can_write(p_user_id BIGINT, p_collection_id BIGINT)
RETURNS VOID
LANGUAGE plpgsql STABLE
AS $$
BEGIN
    IF p_collection_id IS NULL THEN
        RAISE EXCEPTION 'Kayıt bulunamadı (silinmiş olabilir)';
    END IF;
    IF NOT fn_can_write(p_user_id, p_collection_id) THEN
        RAISE EXCEPTION 'Bu koleksiyonda değişiklik yapma yetkiniz yok'
            USING ERRCODE = 'insufficient_privilege';
    END IF;
END;
$$;

-- Viewer rolü hiçbir şeyi değiştiremez, sahibi olduğu koleksiyonu bile
-- (ör. koleksiyonları olan bir editör sonradan viewer yapılırsa).
-- Sahiplik kontrolü yapan procedure'lar bunu da çağırır.
CREATE OR REPLACE FUNCTION fn_assert_not_viewer(p_user_id BIGINT)
RETURNS VOID
LANGUAGE plpgsql STABLE
AS $$
BEGIN
    IF coalesce(fn_user_role(p_user_id), 'viewer') = 'viewer' THEN
        RAISE EXCEPTION 'İzleyici rolü değişiklik yapamaz'
            USING ERRCODE = 'insufficient_privilege';
    END IF;
END;
$$;

-- Etiket adını temizler: baştaki #, boşluklar, küçük harf.
-- Türkçe harmanlama şart: SINAV → sınav (varsayılan lower() 'sinav' üretir).
CREATE OR REPLACE FUNCTION fn_normalize_tag(p_name TEXT)
RETURNS TEXT
LANGUAGE sql IMMUTABLE
AS $$
    SELECT lower(btrim(ltrim(btrim(p_name), '#')) COLLATE "tr-TR-x-icu") COLLATE "default";
$$;

-- İşlemi yapan kullanıcıyı transaction boyunca hatırlar.
-- activity_log trigger'ı kimin yaptığını buradan okur.
-- (set_config(..., true) = sadece bu transaction için; havuzdaki bağlantıya sızmaz)
CREATE OR REPLACE FUNCTION fn_set_actor(p_user_id BIGINT)
RETURNS VOID
LANGUAGE sql VOLATILE
AS $$
    SELECT set_config('app.user_id', coalesce(p_user_id::text, ''), true);
$$;


-- ---------------------------------------------------------------------
-- OTURUM
-- ---------------------------------------------------------------------

-- Giriş: e-posta + şifreyi veritabanında doğrular (pgcrypto crypt).
-- Doğruysa yeni bir oturum açar ve token'ı döndürür; yanlışsa 0 satır döner.
CREATE OR REPLACE FUNCTION fn_login(p_email TEXT, p_password TEXT)
RETURNS TABLE (
    token       CHAR(64),
    user_id     BIGINT,
    full_name   VARCHAR,
    role_name   VARCHAR,
    expires_at  TIMESTAMPTZ
)
LANGUAGE plpgsql VOLATILE
AS $$
#variable_conflict use_column
DECLARE
    v_user_id BIGINT;
BEGIN
    SELECT u.user_id INTO v_user_id
    FROM users u
    WHERE u.email = lower(btrim(p_email))
      AND u.password_hash = crypt(p_password, u.password_hash);

    IF v_user_id IS NULL THEN
        RETURN;                         -- hatalı e-posta veya şifre
    END IF;

    RETURN QUERY
    WITH new_session AS (
        INSERT INTO sessions (user_id) VALUES (v_user_id)
        RETURNING token, user_id, expires_at
    )
    SELECT s.token, s.user_id, u.full_name, r.name, s.expires_at
    FROM new_session s
    JOIN users u ON u.user_id = s.user_id
    JOIN roles r ON r.role_id = u.role_id;
END;
$$;

-- Cookie'deki token'dan oturum sahibini bulur; süresi dolmuşsa 0 satır.
CREATE OR REPLACE FUNCTION fn_session_user(p_token TEXT)
RETURNS TABLE (
    user_id    BIGINT,
    email      VARCHAR,
    full_name  VARCHAR,
    role_name  VARCHAR,
    theme      VARCHAR
)
LANGUAGE sql STABLE
AS $$
    SELECT u.user_id, u.email, u.full_name, r.name, u.theme
    FROM sessions s
    JOIN users u ON u.user_id = s.user_id
    JOIN roles r ON r.role_id = u.role_id
    WHERE s.token = p_token
      AND s.expires_at > now();
$$;


-- ---------------------------------------------------------------------
-- ARAMA
-- ---------------------------------------------------------------------

-- Kullanıcının görebildiği kayıtlarda arama.
-- p_query: başlık, açıklama, etiket, alt adım ve özel alan değerlerinde (ILIKE) aranır.
-- Türkçe harf kuralı (I↔ı, İ↔i) için karşılaştırma "tr-TR-x-icu" harmanlamasıyla yapılır.
-- Diğer parametreler isteğe bağlı filtrelerdir (NULL = filtre yok).
-- matched_in: kelimenin nerede bulunduğu (arayüzde gösterilir).
CREATE OR REPLACE FUNCTION fn_search_items(
    p_user_id        BIGINT,
    p_query          TEXT        DEFAULT NULL,
    p_collection_id  BIGINT      DEFAULT NULL,
    p_status         VARCHAR     DEFAULT NULL,
    p_priority       VARCHAR     DEFAULT NULL,
    p_tag_id         BIGINT      DEFAULT NULL,
    p_due_from       TIMESTAMPTZ DEFAULT NULL,
    p_due_to         TIMESTAMPTZ DEFAULT NULL
)
RETURNS TABLE (
    item_id           BIGINT,
    collection_id     BIGINT,
    collection_name   VARCHAR,
    collection_color  CHAR(7),
    title             VARCHAR,
    description       TEXT,
    status            VARCHAR,
    priority          VARCHAR,
    due_at            TIMESTAMPTZ,
    completed_at      TIMESTAMPTZ,
    updated_at        TIMESTAMPTZ,
    tags              TEXT[],
    checklist_total   INT,
    checklist_done    INT,
    matched_in        TEXT
)
LANGUAGE sql STABLE
AS $$
    WITH params AS (
        -- % ve _ kullanıcı metninde joker sayılmasın diye kaçırılır
        SELECT CASE
                 WHEN nullif(btrim(p_query), '') IS NULL THEN NULL
                 ELSE '%' || replace(replace(replace(btrim(p_query), '\', '\\'), '%', '\%'), '_', '\_') || '%'
               END AS pat
    ),
    visible AS (
        SELECT c.collection_id, c.name, c.color
        FROM collections c
        WHERE c.owner_id = p_user_id
           OR EXISTS (SELECT 1 FROM collection_shares s
                      WHERE s.collection_id = c.collection_id AND s.user_id = p_user_id)
    ),
    matched AS (
        SELECT i.*,
               v.name  AS c_name,
               v.color AS c_color,
               CASE
                 WHEN p.pat IS NULL                 THEN NULL
                 WHEN i.title ILIKE (p.pat COLLATE "tr-TR-x-icu")           THEN 'başlık'
                 WHEN i.description ILIKE (p.pat COLLATE "tr-TR-x-icu")     THEN 'açıklama'
                 WHEN EXISTS (SELECT 1 FROM item_tags it JOIN tags t ON t.tag_id = it.tag_id
                              WHERE it.item_id = i.item_id AND t.name ILIKE (p.pat COLLATE "tr-TR-x-icu"))
                                                    THEN 'etiket'
                 WHEN EXISTS (SELECT 1 FROM checklist_items ci
                              WHERE ci.item_id = i.item_id AND ci.content ILIKE (p.pat COLLATE "tr-TR-x-icu"))
                                                    THEN 'alt adım'
                 WHEN EXISTS (SELECT 1 FROM item_field_values fv
                              LEFT JOIN select_options so
                                     ON so.field_id = fv.field_id AND so.option_no = fv.option_no
                              WHERE fv.item_id = i.item_id
                                AND (   fv.value_text ILIKE (p.pat COLLATE "tr-TR-x-icu")
                                     OR fv.value_number::text ILIKE (p.pat COLLATE "tr-TR-x-icu")
                                     -- ekranda görünen biçimler: 87,5 · 1.234,50 · 21 Aralık 2026
                                     OR replace(fv.value_number::text, '.', ',') ILIKE (p.pat COLLATE "tr-TR-x-icu")
                                     OR translate(to_char(fv.value_number, 'FM9,999,999,990.00'), ',.', '.,')
                                        ILIKE (p.pat COLLATE "tr-TR-x-icu")
                                     OR to_char(fv.value_date, 'DD.MM.YYYY') ILIKE (p.pat COLLATE "tr-TR-x-icu")
                                     OR (to_char(fv.value_date, 'DD ')
                                         || (ARRAY['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz',
                                                   'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık']
                                            )[extract(month FROM fv.value_date)::int]
                                         || to_char(fv.value_date, ' YYYY')) ILIKE (p.pat COLLATE "tr-TR-x-icu")
                                     OR so.label ILIKE (p.pat COLLATE "tr-TR-x-icu")))
                                                    THEN 'özel alan'
               END AS matched_in
        FROM items i
        JOIN visible v ON v.collection_id = i.collection_id
        CROSS JOIN params p
        WHERE (p_collection_id IS NULL OR i.collection_id = p_collection_id)
          AND (p_status        IS NULL OR i.status        = p_status)
          AND (p_priority      IS NULL OR i.priority      = p_priority)
          AND (p_due_from      IS NULL OR i.due_at       >= p_due_from)
          AND (p_due_to        IS NULL OR i.due_at       <  p_due_to)
          -- aynı isimli etiketi başka bir kullanıcı eklemişse o da sayılır (ekranda tek etiket görünür)
          AND (p_tag_id        IS NULL OR EXISTS (SELECT 1 FROM item_tags it JOIN tags t ON t.tag_id = it.tag_id
                                                  WHERE it.item_id = i.item_id
                                                    AND t.name = (SELECT x.name FROM tags x WHERE x.tag_id = p_tag_id)))
    )
    SELECT m.item_id, m.collection_id, m.c_name, m.c_color,
           m.title, m.description, m.status, m.priority,
           m.due_at, m.completed_at, m.updated_at,
           coalesce((SELECT array_agg(DISTINCT t.name ORDER BY t.name)
                     FROM item_tags it JOIN tags t ON t.tag_id = it.tag_id
                     WHERE it.item_id = m.item_id), '{}'),
           (SELECT count(*)::int FROM checklist_items ci WHERE ci.item_id = m.item_id),
           (SELECT count(*)::int FROM checklist_items ci WHERE ci.item_id = m.item_id AND ci.is_done),
           m.matched_in
    FROM matched m
    CROSS JOIN params p
    WHERE p.pat IS NULL OR m.matched_in IS NOT NULL
    ORDER BY (m.status IN ('done', 'cancelled')),            -- açık işler önce
             m.due_at NULLS LAST,
             CASE m.priority WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END,
             m.updated_at DESC;
$$;


-- ---------------------------------------------------------------------
-- EKRAN FONKSİYONLARI
-- ---------------------------------------------------------------------

-- Ana sayfa (pano) sayaçları: kullanıcının görebildiği tüm kayıtlar üzerinden
CREATE OR REPLACE FUNCTION fn_dashboard_stats(p_user_id BIGINT)
RETURNS TABLE (
    total_items      INT,
    open_items       INT,
    done_items       INT,
    overdue_items    INT,
    due_today        INT,
    due_this_week    INT,
    completion_rate  NUMERIC(5,1)     -- yüzde
)
LANGUAGE sql STABLE
AS $$
    SELECT count(*)::int,
           count(*) FILTER (WHERE i.status IN ('todo', 'in_progress'))::int,
           count(*) FILTER (WHERE i.status = 'done')::int,
           count(*) FILTER (WHERE i.status IN ('todo', 'in_progress') AND i.due_at < now())::int,
           count(*) FILTER (WHERE i.status IN ('todo', 'in_progress')
                              AND i.due_at >= date_trunc('day', now(), 'Europe/Istanbul')
                              AND i.due_at <  date_trunc('day', now(), 'Europe/Istanbul') + INTERVAL '1 day')::int,
           count(*) FILTER (WHERE i.status IN ('todo', 'in_progress')
                              AND i.due_at >= now()
                              AND i.due_at <  now() + INTERVAL '7 days')::int,
           coalesce(round(100.0 * count(*) FILTER (WHERE i.status = 'done')
                          / nullif(count(*) FILTER (WHERE i.status <> 'cancelled'), 0), 1), 0)
    FROM items i
    JOIN collections c ON c.collection_id = i.collection_id
    WHERE c.owner_id = p_user_id
       OR EXISTS (SELECT 1 FROM collection_shares s
                  WHERE s.collection_id = c.collection_id AND s.user_id = p_user_id);
$$;

-- Kenar çubuğu: kullanıcının koleksiyonları + kendisiyle paylaşılanlar, izin ve sayaçlarla
CREATE OR REPLACE FUNCTION fn_collection_summary(p_user_id BIGINT)
RETURNS TABLE (
    collection_id  BIGINT,
    name           VARCHAR,
    description    TEXT,
    color          CHAR(7),
    owner_name     VARCHAR,
    my_permission  VARCHAR,     -- owner | write | read
    item_count     INT,
    open_count     INT,
    done_count     INT
)
LANGUAGE sql STABLE
AS $$
    SELECT c.collection_id, c.name, c.description, c.color,
           o.full_name,
           CASE WHEN c.owner_id = p_user_id THEN 'owner' ELSE s.permission END,
           count(i.item_id)::int,
           count(i.item_id) FILTER (WHERE i.status IN ('todo', 'in_progress'))::int,
           count(i.item_id) FILTER (WHERE i.status = 'done')::int
    FROM collections c
    JOIN users o ON o.user_id = c.owner_id
    LEFT JOIN collection_shares s ON s.collection_id = c.collection_id AND s.user_id = p_user_id
    LEFT JOIN items i ON i.collection_id = c.collection_id
    WHERE c.owner_id = p_user_id OR s.user_id IS NOT NULL
    GROUP BY c.collection_id, c.name, c.description, c.color, o.full_name, c.owner_id, s.permission
    ORDER BY (c.owner_id <> p_user_id), c.name;
$$;

-- Zamanı gelmiş, henüz gösterilmemiş hatırlatıcılar
CREATE OR REPLACE FUNCTION fn_pending_reminders(p_user_id BIGINT)
RETURNS TABLE (
    item_id      BIGINT,
    reminder_no  SMALLINT,
    remind_at    TIMESTAMPTZ,
    title        VARCHAR,
    due_at       TIMESTAMPTZ
)
LANGUAGE sql STABLE
AS $$
    SELECT r.item_id, r.reminder_no, r.remind_at, i.title, i.due_at
    FROM reminders r
    JOIN items i ON i.item_id = r.item_id
    WHERE r.is_sent = false
      AND r.remind_at <= now()
      AND fn_can_read(p_user_id, i.collection_id)
    ORDER BY r.remind_at;
$$;

-- Admin paneli: tüm kullanıcılar ve kullanım sayaçları (sadece admin çağırabilir)
CREATE OR REPLACE FUNCTION fn_admin_user_list(p_admin_id BIGINT)
RETURNS TABLE (
    user_id           BIGINT,
    email             VARCHAR,
    full_name         VARCHAR,
    role_name         VARCHAR,
    created_at        TIMESTAMPTZ,
    collection_count  INT,
    item_count        INT,
    last_login        TIMESTAMPTZ
)
LANGUAGE plpgsql STABLE
AS $$
BEGIN
    IF NOT fn_is_admin(p_admin_id) THEN
        RAISE EXCEPTION 'Bu işlem için admin yetkisi gerekir'
            USING ERRCODE = 'insufficient_privilege';
    END IF;

    RETURN QUERY
    SELECT u.user_id, u.email, u.full_name, r.name, u.created_at,
           (SELECT count(*)::int FROM collections c WHERE c.owner_id = u.user_id),
           (SELECT count(*)::int FROM items i WHERE i.created_by = u.user_id),
           (SELECT max(s.created_at) FROM sessions s WHERE s.user_id = u.user_id)
    FROM users u
    JOIN roles r ON r.role_id = u.role_id
    ORDER BY u.user_id;
END;
$$;
