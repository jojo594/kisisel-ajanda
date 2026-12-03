-- =====================================================================
-- 07_dml_seed.sql — İlk veri yükleme (DML: INSERT)
--
-- 00_reset.sql ile şema sıfırdan kurulduğu için IDENTITY sayaçları 1'den
-- başlar; aşağıdaki FK değerleri bu sıraya göre yazılmıştır.
-- Tarihler now()'a göre görelidir: demo hangi gün yapılırsa yapılsın
-- yaklaşan / geciken işler dolu görünür.
--
-- Demo hesapları (hepsinin şifresi: Ajanda123!)
--   1  admin@ajanda.local    admin
--   2  gorkem@ajanda.local   editor   ← ana demo hesabı
--   3  ali@ajanda.local      editor
--   4  zeynep@ajanda.local   viewer
-- =====================================================================

-- ---------------------------------------------------------------------
-- Roller
-- ---------------------------------------------------------------------
INSERT INTO roles (name) VALUES
    ('admin'),      -- 1
    ('editor'),     -- 2
    ('viewer');     -- 3

-- ---------------------------------------------------------------------
-- Kullanıcılar — şifre pgcrypto ile bcrypt hash'lenir
-- ---------------------------------------------------------------------
INSERT INTO users (role_id, email, password_hash, full_name) VALUES
    (1, 'admin@ajanda.local',  crypt('Ajanda123!', gen_salt('bf')), 'Sistem Yöneticisi'),  -- 1
    (2, 'gorkem@ajanda.local', crypt('Ajanda123!', gen_salt('bf')), 'Görkem B.'),          -- 2
    (2, 'ali@ajanda.local',    crypt('Ajanda123!', gen_salt('bf')), 'Ali Yılmaz'),         -- 3
    (3, 'zeynep@ajanda.local', crypt('Ajanda123!', gen_salt('bf')), 'Zeynep Kaya');        -- 4


-- =====================================================================
-- Görkem'in verileri (activity_log'da işlemi yapan: kullanıcı 2)
-- =====================================================================
SELECT set_config('app.user_id', '2', false);

INSERT INTO collections (owner_id, name, description, color) VALUES
    (2, 'Okul', 'Dersler, ödevler, sınavlar ve bitirme projesi', '#3B82F6'),   -- 1
    (2, 'Spor', 'Koşu ve ağırlık antrenmanları',                 '#22C55E'),   -- 2
    (2, 'İş',   'Müşteri görüşmeleri ve teklifler',              '#8B5CF6');   -- 3

-- Özel alanlar
INSERT INTO field_definitions (collection_id, name, field_type, is_required, position) VALUES
    (1, 'Ders',           'select',   true,  0),   -- 1
    (1, 'Teslim türü',    'select',   false, 1),   -- 2
    (1, 'Not',            'number',   false, 2),   -- 3
    (1, 'Teslim edildi',  'checkbox', false, 3),   -- 4
    (2, 'Tür',            'select',   true,  0),   -- 5
    (2, 'Mesafe (km)',    'number',   false, 1),   -- 6
    (2, 'Süre (dk)',      'number',   false, 2),   -- 7
    (2, 'Notlar',         'text',     false, 3),   -- 8
    (3, 'Müşteri',        'text',     true,  0),   -- 9
    (3, 'Tutar (TL)',     'number',   false, 1),   -- 10
    (3, 'Görüşme tarihi', 'date',     false, 2),   -- 11
    (3, 'Arandı',         'checkbox', false, 3);   -- 12

-- Seçim alanlarının seçenekleri (zayıf varlık: field_id + option_no)
INSERT INTO select_options (field_id, option_no, label) VALUES
    (1, 1, 'Veritabanı'), (1, 2, 'Derin Öğrenme'), (1, 3, 'Bulanık Mantık'), (1, 4, 'Ses İşleme'),
    (2, 1, 'Ödev'),       (2, 2, 'Proje'),         (2, 3, 'Sınav'),          (2, 4, 'Lab'),
    (5, 1, 'Kolay koşu'), (5, 2, 'Tempo'),         (5, 3, 'Uzun koşu'),      (5, 4, 'Ağırlık');

-- Kayıtlar
INSERT INTO items (collection_id, created_by, title, description, status, priority, due_at, completed_at) VALUES
    -- Okul
    (1, 2, 'Veritabanı projesi teslimi', 'Kişisel Ajanda: SQL dosyaları, uygulama ve rapor',
           'in_progress', 'high',   now() + INTERVAL '3 days',  NULL),                              -- 1
    (1, 2, 'Derin Öğrenme lab 6',        'CNN ile görüntü sınıflandırma',
           'todo',        'medium', now() + INTERVAL '5 days',  NULL),                              -- 2
    (1, 2, 'Bulanık Mantık vize',        NULL,
           'done',        'high',   now() - INTERVAL '25 days', now() - INTERVAL '25 days'),        -- 3
    (1, 2, 'Ses İşleme fine-tune',       'Baseline hazır, fine-tune ve karşılaştırma kaldı',
           'todo',        'high',   now() + INTERVAL '20 days', NULL),                              -- 4
    (1, 2, 'Bitirme tezi taslağı',       'Danışmana tam taslak',
           'in_progress', 'high',   now() + INTERVAL '18 days', NULL),                              -- 5
    (1, 2, 'Kütüphane kitabını iade et', NULL,
           'todo',        'low',    now() - INTERVAL '1 day',   NULL),                              -- 6 (gecikmiş)
    -- Spor
    (2, 2, 'Uzun koşu 16 km',            'Kolay tempo, yarı maraton hazırlığı',
           'todo',        'medium', now() + INTERVAL '4 days',  NULL),                              -- 7
    (2, 2, 'Tempo koşusu',               NULL,
           'todo',        'medium', now() - INTERVAL '2 days',  NULL),                              -- 8 (alt adımları bitince trigger 'done' yapar)
    (2, 2, 'Squat 3x5',                  NULL,
           'done',        'medium', now() - INTERVAL '1 day',   now() - INTERVAL '1 day'),          -- 9
    (2, 2, 'Adana Yarı Maratonu',        '21.1 km',
           'todo',        'high',   TIMESTAMPTZ '2027-01-10 08:00+03', NULL),                       -- 10
    -- İş
    (3, 2, 'Klinik demo görüşmesi',      'Demo bot ile 20 dakikalık sunum',
           'todo',        'high',   now() + INTERVAL '1 day',   NULL),                              -- 11
    (3, 2, 'Teklif hazırla',             NULL,
           'todo',        'medium', now() + INTERVAL '2 days',  NULL),                              -- 12
    (3, 2, 'Eski fatura taslağı',        'Gerek kalmadı',
           'cancelled',   'low',    NULL,                       NULL);                              -- 13

-- Özel alan değerleri (her satırda alanın tipine uygun tek kolon dolu)
INSERT INTO item_field_values (item_id, field_id, value_text, value_number, value_date, value_bool, option_no) VALUES
    (1,  1, NULL, NULL, NULL, NULL, 1),          -- Ders = Veritabanı
    (1,  2, NULL, NULL, NULL, NULL, 2),          -- Teslim türü = Proje
    (2,  1, NULL, NULL, NULL, NULL, 2),          -- Ders = Derin Öğrenme
    (2,  2, NULL, NULL, NULL, NULL, 4),          -- Teslim türü = Lab
    (3,  1, NULL, NULL, NULL, NULL, 3),          -- Ders = Bulanık Mantık
    (3,  2, NULL, NULL, NULL, NULL, 3),          -- Teslim türü = Sınav
    (3,  3, NULL, 85,   NULL, NULL, NULL),       -- Not = 85
    (3,  4, NULL, NULL, NULL, true, NULL),       -- Teslim edildi
    (4,  1, NULL, NULL, NULL, NULL, 4),          -- Ders = Ses İşleme
    (4,  2, NULL, NULL, NULL, NULL, 2),
    (7,  5, NULL, NULL, NULL, NULL, 3),          -- Tür = Uzun koşu
    (7,  6, NULL, 16,   NULL, NULL, NULL),       -- Mesafe = 16
    (8,  5, NULL, NULL, NULL, NULL, 2),          -- Tür = Tempo
    (8,  6, NULL, 8,    NULL, NULL, NULL),
    (8,  7, NULL, 44,   NULL, NULL, NULL),       -- Süre = 44 dk
    (9,  5, NULL, NULL, NULL, NULL, 4),          -- Tür = Ağırlık
    (9,  8, '95 kg, form iyi', NULL, NULL, NULL, NULL),
    (10, 5, NULL, NULL, NULL, NULL, 3),
    (10, 6, NULL, 21.1, NULL, NULL, NULL),
    (11, 9,  'Örnek Diş Kliniği', NULL, NULL, NULL, NULL),
    (11, 10, NULL, 30000, NULL, NULL, NULL),
    (11, 11, NULL, NULL, (now() + INTERVAL '1 day')::date, NULL, NULL),
    (11, 12, NULL, NULL, NULL, true, NULL),
    (12, 9,  'Örnek Estetik Kliniği', NULL, NULL, NULL, NULL),
    (12, 10, NULL, 45000, NULL, NULL, NULL),
    (12, 12, NULL, NULL, NULL, false, NULL);

-- Alt adımlar (zayıf varlık: item_id + line_no)
INSERT INTO checklist_items (item_id, line_no, content, is_done) VALUES
    (1, 1, 'Kavramsal ve mantıksal tasarım', true),
    (1, 2, 'Fiziksel tasarım (SQL dosyaları)', true),
    (1, 3, 'CRUD ekranları ve arama', false),
    (1, 4, 'Rapor ve GitHub', false),
    (4, 1, 'Veri setini hazırla', false),
    (4, 2, 'Fine-tune', false),
    (4, 3, 'Baseline ile karşılaştır', false),
    (7, 1, 'Isın', false),
    (7, 2, '16 km koş', false),
    (7, 3, 'Esneme', false),
    -- Tempo koşusunun bütün adımları işaretli → trg_checklist_autocomplete kaydı 'done' yapar
    (8, 1, 'Isınma 2 km', true),
    (8, 2, '4 km tempo', true),
    (8, 3, 'Soğuma 2 km', true);

-- Hatırlatıcılar (zayıf varlık: item_id + reminder_no)
INSERT INTO reminders (item_id, reminder_no, remind_at, is_sent) VALUES
    (1,  1, now() + INTERVAL '2 days',  false),
    (1,  2, now() + INTERVAL '3 days' - INTERVAL '3 hours', false),
    (6,  1, now() - INTERVAL '2 days',  false),     -- zamanı geçmiş, henüz gösterilmemiş
    (7,  1, now() + INTERVAL '4 days' - INTERVAL '1 hour', false),
    (11, 1, now() + INTERVAL '1 day' - INTERVAL '1 hour',  false);

-- Etiketler
INSERT INTO tags (owner_id, name) VALUES
    (2, 'okul'),     -- 1
    (2, 'acil'),     -- 2
    (2, 'tez'),      -- 3
    (2, 'koşu'),     -- 4
    (2, 'adana'),    -- 5
    (2, 'yarış'),    -- 6
    (2, 'müşteri');  -- 7

INSERT INTO item_tags (item_id, tag_id) VALUES
    (1, 1), (1, 2),
    (2, 1),
    (4, 1),
    (5, 1), (5, 3),
    (6, 2),
    (7, 4), (7, 5),
    (8, 4),
    (10, 4), (10, 5), (10, 6),
    (11, 7), (11, 2),
    (12, 7);


-- =====================================================================
-- Ali'nin verileri (işlemi yapan: kullanıcı 3)
-- =====================================================================
SELECT set_config('app.user_id', '3', false);

INSERT INTO collections (owner_id, name, description, color) VALUES
    (3, 'Ev İşleri', 'Ev arkadaşlarıyla ortak liste', '#F59E0B');   -- 4

INSERT INTO field_definitions (collection_id, name, field_type, is_required, position) VALUES
    (4, 'Oda', 'select', false, 0);    -- 13

INSERT INTO select_options (field_id, option_no, label) VALUES
    (13, 1, 'Mutfak'), (13, 2, 'Banyo'), (13, 3, 'Salon');

INSERT INTO tags (owner_id, name) VALUES
    (3, 'ev');       -- 8

INSERT INTO items (collection_id, created_by, title, status, priority, due_at) VALUES
    (4, 3, 'Mutfak temizliği', 'todo', 'medium', now() + INTERVAL '2 days');   -- 14

INSERT INTO item_field_values (item_id, field_id, option_no) VALUES
    (14, 13, 1);

INSERT INTO item_tags (item_id, tag_id) VALUES
    (14, 8);


-- =====================================================================
-- Paylaşımlar (koleksiyon sahipleri yapar)
-- =====================================================================
SELECT set_config('app.user_id', '2', false);
INSERT INTO collection_shares (collection_id, user_id, permission) VALUES
    (1, 3, 'read'),     -- Görkem → Ali:    Okul (okuma)
    (2, 4, 'read');     -- Görkem → Zeynep: Spor (okuma)

SELECT set_config('app.user_id', '3', false);
INSERT INTO collection_shares (collection_id, user_id, permission) VALUES
    (4, 2, 'write');    -- Ali → Görkem:    Ev İşleri (yazma)

-- Görkem, Ali'nin paylaştığı koleksiyona kayıt ekler (write izni)
SELECT set_config('app.user_id', '2', false);
INSERT INTO items (collection_id, created_by, title, status, priority, due_at) VALUES
    (4, 2, 'Market alışverişi', 'todo', 'low', now() + INTERVAL '1 day');      -- 15

INSERT INTO checklist_items (item_id, line_no, content, is_done) VALUES
    (15, 1, 'Süt', false),
    (15, 2, 'Ekmek', false),
    (15, 3, 'Deterjan', false);

SELECT set_config('app.user_id', '', false);
