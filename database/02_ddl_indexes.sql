-- =====================================================================
-- 02_ddl_indexes.sql — İndeksler
--
-- PostgreSQL PK ve UNIQUE kısıtları için indeksi kendisi açar, ama
-- FK kolonları için AÇMAZ. Aşağıdakiler:
--   (1) JOIN ve ON DELETE CASCADE'in hızlı çalışması için FK indeksleri
--   (2) Ajanda ekranlarının sık sorguları (duruma / tarihe göre listeleme)
--   (3) Arama (fn_search_items) için trigram (pg_trgm) GIN indeksleri:
--       ILIKE '%kelime%' normal B-tree indeksi kullanamaz, trigram kullanabilir.
--
-- Zaten indeksi olanlar (tekrar açılmadı):
--   collections(owner_id, …)        ← uq_collections_owner_name
--   field_definitions(collection_id, …) ← uq_field_definitions_name
--   tags(owner_id, …)               ← uq_tags_owner_name
--   item_tags(item_id, …), checklist_items(item_id, …), reminders(item_id, …),
--   item_field_values(item_id, …), collection_shares(collection_id, …) ← PK'ler
-- =====================================================================

CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- (1) FK indeksleri ----------------------------------------------------
CREATE INDEX ix_users_role_id               ON users (role_id);
CREATE INDEX ix_items_created_by            ON items (created_by);
CREATE INDEX ix_item_field_values_field_id  ON item_field_values (field_id);
CREATE INDEX ix_item_tags_tag_id            ON item_tags (tag_id);
CREATE INDEX ix_collection_shares_user_id   ON collection_shares (user_id);
CREATE INDEX ix_sessions_user_id            ON sessions (user_id);
CREATE INDEX ix_activity_log_user_id        ON activity_log (user_id, changed_at DESC);

-- (2) Liste / takvim / pano ekranları --------------------------------
-- Koleksiyon sayfası: "bu koleksiyondaki yapılacaklar"
CREATE INDEX ix_items_collection_status     ON items (collection_id, status);
-- Takvim görünümü ve "yaklaşan işler": tarihi olan kayıtlar
CREATE INDEX ix_items_due_at                ON items (due_at) WHERE due_at IS NOT NULL;
-- Henüz gösterilmemiş hatırlatıcılar (kısmi indeks)
CREATE INDEX ix_reminders_pending           ON reminders (remind_at) WHERE is_sent = false;
-- Süresi dolan oturumların temizlenmesi
CREATE INDEX ix_sessions_expires_at         ON sessions (expires_at);
-- Bir kaydın geçmişi
CREATE INDEX ix_activity_log_record         ON activity_log (table_name, record_id);

-- (3) Arama (trigram) -------------------------------------------------
CREATE INDEX ix_items_title_trgm            ON items USING gin (title gin_trgm_ops);
CREATE INDEX ix_items_description_trgm      ON items USING gin (description gin_trgm_ops);
CREATE INDEX ix_item_field_values_text_trgm ON item_field_values USING gin (value_text gin_trgm_ops);
