-- =====================================================================
-- 06_roles_grants.sql — Veritabanı rolleri ve yetkiler (DCL)
--
-- İki katmanlı yetki:
--   (A) Uygulama rolleri  — roles tablosu (admin / editor / viewer) +
--       paylaşım izinleri (read / write). Procedure'lar kontrol eder.
--   (B) Veritabanı rolleri — PostgreSQL CREATE ROLE + GRANT (bu dosya).
--       Uygulama bile kendi tablolarında her şeyi yapamaz.
--
--   Rol              Giriş  Kim kullanır             Yetki
--   ajanda_app       ✓      Next.js uygulaması       CRUD (activity_log hariç), EXECUTE
--   ajanda_readonly  ✓      rapor / analiz (DBeaver) sadece SELECT, şifre ve oturum yok
--
-- NOT: Roller veritabanına değil sunucuya (cluster) aittir; 00_reset.sql
-- rolleri silmez. Bu yüzden CREATE ROLE tekrar çalıştırılabilir yazıldı.
-- Şifreler geliştirme içindir; gerçek ortamda ALTER ROLE ile değiştirin.
-- =====================================================================

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'ajanda_app') THEN
        CREATE ROLE ajanda_app LOGIN PASSWORD 'ajanda_app_dev';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'ajanda_readonly') THEN
        CREATE ROLE ajanda_readonly LOGIN PASSWORD 'ajanda_readonly_dev';
    END IF;
END;
$$;

COMMENT ON ROLE ajanda_app      IS 'Kişisel Ajanda web uygulamasının bağlandığı rol';
COMMENT ON ROLE ajanda_readonly IS 'Rapor/analiz için salt okunur rol';

-- Veritabanına bağlanma ve şemayı kullanma
DO $$
BEGIN
    EXECUTE format('GRANT CONNECT ON DATABASE %I TO ajanda_app, ajanda_readonly', current_database());
END;
$$;
GRANT USAGE ON SCHEMA public TO ajanda_app, ajanda_readonly;

-- PostgreSQL varsayılan olarak her fonksiyonu herkese (PUBLIC) açar.
-- Bunu kapatıp aşağıda sadece gereken rollere açıyoruz.
REVOKE EXECUTE ON ALL FUNCTIONS  IN SCHEMA public FROM PUBLIC;
REVOKE EXECUTE ON ALL PROCEDURES IN SCHEMA public FROM PUBLIC;

-- ---------------------------------------------------------------------
-- ajanda_app
-- ---------------------------------------------------------------------
-- Uygulama tablolarında tam CRUD
GRANT SELECT, INSERT, UPDATE, DELETE ON
    users, collections, field_definitions, select_options, items,
    item_field_values, checklist_items, reminders, tags, item_tags,
    collection_shares, sessions
TO ajanda_app;

-- roles: sadece okuma (rol listesi sabit, uygulama rol ekleyemez/silemez)
GRANT SELECT ON roles TO ajanda_app;

-- activity_log: sadece okuma. Yazma yetkisi YOK → günlüğe yalnızca
-- SECURITY DEFINER olan tf_activity_log() trigger'ı yazabilir; uygulama
-- günlüğü değiştiremez, silemez, sahte kayıt ekleyemez.
GRANT SELECT ON activity_log TO ajanda_app;

-- IDENTITY kolonlarının sayaçları
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO ajanda_app;

-- Fonksiyon ve procedure'ları çağırma
GRANT EXECUTE ON ALL FUNCTIONS  IN SCHEMA public TO ajanda_app;
GRANT EXECUTE ON ALL PROCEDURES IN SCHEMA public TO ajanda_app;

-- ---------------------------------------------------------------------
-- ajanda_readonly
-- ---------------------------------------------------------------------
GRANT SELECT ON
    roles, collections, field_definitions, select_options, items,
    item_field_values, checklist_items, reminders, tags, item_tags,
    collection_shares, activity_log
TO ajanda_readonly;

-- users: kolon bazında yetki → password_hash okunamaz
GRANT SELECT (user_id, role_id, email, full_name, created_at, theme) ON users TO ajanda_readonly;

-- sessions: hiç yetki yok (token'lar giriş anahtarıdır)

-- Arama ve istatistik fonksiyonları (salt okunur olanlar)
GRANT EXECUTE ON FUNCTION
    fn_search_items(BIGINT, TEXT, BIGINT, VARCHAR, VARCHAR, BIGINT, TIMESTAMPTZ, TIMESTAMPTZ),
    fn_dashboard_stats(BIGINT),
    fn_collection_summary(BIGINT)
TO ajanda_readonly;
