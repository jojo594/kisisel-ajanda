-- =====================================================================
-- 08_dml_examples.sql — Raporda gösterilecek örnek sorgular
--
-- Kurulumun parçası DEĞİLDİR (run_all.sh çalıştırmaz). Seed yüklendikten
-- sonra pgAdmin / DBeaver'da tek tek çalıştırılıp sonuçlarının ekran
-- görüntüsü rapora konur. Veri değiştiren örnekler BEGIN … ROLLBACK
-- içindedir: çalıştırınca seed verisi bozulmaz.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1) SELECT + JOIN: kayıtlar, koleksiyonu ve oluşturanıyla
-- ---------------------------------------------------------------------
SELECT i.item_id, c.name AS koleksiyon, i.title AS baslik, i.status AS durum,
       i.priority AS oncelik, to_char(i.due_at, 'DD.MM.YYYY HH24:MI') AS son_tarih,
       u.full_name AS olusturan
FROM items i
JOIN collections c ON c.collection_id = i.collection_id
LEFT JOIN users u  ON u.user_id = i.created_by
ORDER BY c.name, i.due_at NULLS LAST;


-- ---------------------------------------------------------------------
-- 2) GROUP BY + FILTER: koleksiyon başına durum dağılımı
-- ---------------------------------------------------------------------
SELECT c.name AS koleksiyon,
       count(i.item_id)                                         AS toplam,
       count(*) FILTER (WHERE i.status = 'todo')                AS yapilacak,
       count(*) FILTER (WHERE i.status = 'in_progress')         AS devam_eden,
       count(*) FILTER (WHERE i.status = 'done')                AS biten,
       round(100.0 * count(*) FILTER (WHERE i.status = 'done')
             / nullif(count(i.item_id), 0), 1)                  AS tamamlanma_yuzdesi
FROM collections c
LEFT JOIN items i ON i.collection_id = c.collection_id
GROUP BY c.collection_id, c.name
ORDER BY c.name;


-- ---------------------------------------------------------------------
-- 3) Esnek alanlar: Spor koleksiyonunu özel alanlarıyla birlikte tablo
--    gibi göster (satırdaki değerleri kolonlara çevirme / pivot)
-- ---------------------------------------------------------------------
SELECT i.title AS antrenman,
       max(so.label)        FILTER (WHERE f.name = 'Tür')         AS tur,
       max(v.value_number)  FILTER (WHERE f.name = 'Mesafe (km)') AS mesafe_km,
       max(v.value_number)  FILTER (WHERE f.name = 'Süre (dk)')   AS sure_dk,
       max(v.value_text)    FILTER (WHERE f.name = 'Notlar')      AS notlar,
       i.status AS durum
FROM items i
JOIN collections c            ON c.collection_id = i.collection_id AND c.name = 'Spor'
LEFT JOIN item_field_values v ON v.item_id = i.item_id
LEFT JOIN field_definitions f ON f.field_id = v.field_id
LEFT JOIN select_options so   ON so.field_id = v.field_id AND so.option_no = v.option_no
GROUP BY i.item_id, i.title, i.status, i.due_at
ORDER BY i.due_at;


-- ---------------------------------------------------------------------
-- 4) Alt sorgu: hiç etiketi olmayan açık kayıtlar
-- ---------------------------------------------------------------------
SELECT i.item_id, i.title
FROM items i
WHERE i.status IN ('todo', 'in_progress')
  AND NOT EXISTS (SELECT 1 FROM item_tags it WHERE it.item_id = i.item_id);


-- ---------------------------------------------------------------------
-- 5) En çok kullanılan etiketler
-- ---------------------------------------------------------------------
SELECT t.name AS etiket, u.full_name AS sahibi, count(it.item_id) AS kayit_sayisi
FROM tags t
JOIN users u ON u.user_id = t.owner_id
LEFT JOIN item_tags it ON it.tag_id = t.tag_id
GROUP BY t.tag_id, t.name, u.full_name
ORDER BY kayit_sayisi DESC, t.name;


-- ---------------------------------------------------------------------
-- 6) Paylaşımlar: kim, kimin hangi koleksiyonunu, hangi izinle görüyor
-- ---------------------------------------------------------------------
SELECT c.name AS koleksiyon, o.full_name AS sahibi,
       u.full_name AS paylasilan, s.permission AS izin,
       to_char(s.shared_at, 'DD.MM.YYYY') AS tarih
FROM collection_shares s
JOIN collections c ON c.collection_id = s.collection_id
JOIN users o ON o.user_id = c.owner_id
JOIN users u ON u.user_id = s.user_id;


-- ---------------------------------------------------------------------
-- 7) Fonksiyonlar
-- ---------------------------------------------------------------------
-- Giriş (şifre veritabanında doğrulanır, doğruysa oturum açılır)
SELECT * FROM fn_login('gorkem@ajanda.local', 'Ajanda123!');
SELECT * FROM fn_login('gorkem@ajanda.local', 'yanlis');           -- 0 satır

-- Arama: "adana" kelimesi Görkem'in görebildiği kayıtlarda
SELECT item_id, collection_name, title, tags, matched_in
FROM fn_search_items(2, 'adana');

-- Arama + filtre: Okul koleksiyonunda, yüksek öncelikli, açık işler
SELECT item_id, title, status, due_at
FROM fn_search_items(2, NULL, p_collection_id => 1, p_priority => 'high')
WHERE status <> 'done';

SELECT * FROM fn_dashboard_stats(2);
SELECT * FROM fn_collection_summary(2);
SELECT * FROM fn_admin_user_list(1);


-- ---------------------------------------------------------------------
-- 8) INSERT / UPDATE / DELETE ve trigger'ların etkisi (geri alınır)
-- ---------------------------------------------------------------------
BEGIN;
SELECT set_config('app.user_id', '2', true);          -- işlemi yapan: Görkem

-- INSERT
INSERT INTO items (collection_id, created_by, title, priority, due_at)
VALUES (2, 2, 'Kolay koşu 6 km', 'low', now() + INTERVAL '1 day')
RETURNING item_id, title, status, created_at;

-- UPDATE: durum 'done' → trg_items_set_completed_at completed_at'i doldurur,
--         trg_items_set_updated_at updated_at'i yeniler
UPDATE items SET status = 'done'
WHERE item_id = 7
RETURNING item_id, status, completed_at, updated_at;

-- Alt adımlar: "Uzun koşu" (7) adımlarından birinin işaretini kaldır →
-- trg_checklist_autocomplete kaydı 'in_progress'e geri alır
UPDATE checklist_items SET is_done = true  WHERE item_id = 7;
UPDATE checklist_items SET is_done = false WHERE item_id = 7 AND line_no = 3;
SELECT item_id, status, completed_at FROM items WHERE item_id = 7;

-- DELETE: kayıt silinince alt adımlar, değerler, etiket bağları CASCADE ile gider
DELETE FROM items WHERE item_id = 10 RETURNING item_id, title;
SELECT (SELECT count(*) FROM item_field_values WHERE item_id = 10) AS kalan_deger,
       (SELECT count(*) FROM item_tags WHERE item_id = 10)         AS kalan_etiket;

-- Bu işlemlerin aktivite günlüğü (trigger yazdı)
SELECT log_id, u.full_name, table_name, record_id, action, details
FROM activity_log a LEFT JOIN users u USING (user_id)
ORDER BY log_id DESC
LIMIT 10;

ROLLBACK;


-- ---------------------------------------------------------------------
-- 9) Procedure çağrıları (geri alınır)
-- ---------------------------------------------------------------------
BEGIN;
-- CALL argümanında alt sorgu kullanılamadığı için yeni id'ler değişkende tutulur
DO $$
DECLARE
    v_cid  BIGINT;
    v_iid  BIGINT;
    v_fid  BIGINT;
BEGIN
    CALL sp_create_collection(2, 'Kitaplar', 'Okuma listesi', '#EF4444', v_cid);
    CALL sp_add_field(2, v_cid, 'Durum', 'select', false, ARRAY['Okunacak', 'Okunuyor', 'Bitti'], v_fid);
    CALL sp_create_item(2, v_cid, 'Suç ve Ceza', NULL, 'medium', NULL,
                        ARRAY['roman', 'klasik'], ARRAY['1. bölüm', '2. bölüm'], v_iid);
    RAISE NOTICE 'Yeni koleksiyon: %, yeni kayıt: %', v_cid, v_iid;
END;
$$;
SELECT * FROM fn_collection_summary(2) WHERE name = 'Kitaplar';
ROLLBACK;


-- ---------------------------------------------------------------------
-- 10) Kısıtlar çalışıyor mu? (her biri HATA vermeli)
-- ---------------------------------------------------------------------
-- INSERT INTO items (collection_id, title, status) VALUES (1, 'x', 'bitti');          -- ck_items_status
-- INSERT INTO items (collection_id, title) VALUES (999, 'x');                          -- fk_items_collection
-- INSERT INTO users (role_id, email, password_hash, full_name)
--        VALUES (2, 'gecersiz-eposta', 'x', 'X');                                     -- ck_users_email
-- INSERT INTO collections (owner_id, name, color) VALUES (2, 'Okul', '#000000');      -- uq_collections_owner_name
-- INSERT INTO collections (owner_id, name, color) VALUES (2, 'Yeni', 'kırmızı');      -- ck_collections_color
-- DELETE FROM roles WHERE name = 'editor';                                             -- fk_users_role (RESTRICT)
-- INSERT INTO collection_shares VALUES (1, 2, 'read');                                -- trigger: sahibiyle paylaşılamaz
