-- =====================================================================
-- tests/test_rules.sql — Veritabanı kurallarının otomatik testi
--
-- Uygulamanın bağlandığı ajanda_app rolüyle çalışır (yetkiler de test edilir).
-- Her test ASSERT ile kontrol eder; ilk başarısız testte durur.
-- Sonunda ROLLBACK: seed verisi değişmez.
--
-- Çalıştırma:  ./run_all.sh && psql -d ajanda -f tests/test_rules.sql
-- =====================================================================
\set ON_ERROR_STOP 1
SET client_min_messages = notice;

BEGIN;
SET LOCAL ROLE ajanda_app;

-- Beklenen bir hatayı yakalayan yardımcı: komut hata vermezse test başarısız
CREATE FUNCTION pg_temp.expect_error(p_sql TEXT, p_like TEXT)
RETURNS VOID LANGUAGE plpgsql AS $$
BEGIN
    EXECUTE p_sql;
    RAISE EXCEPTION 'BEKLENEN HATA GELMEDİ: %', p_sql;
EXCEPTION WHEN OTHERS THEN
    IF SQLERRM LIKE 'BEKLENEN HATA GELMEDİ%' OR SQLERRM NOT ILIKE p_like THEN
        RAISE EXCEPTION 'Yanlış hata. Komut: % | Gelen: % | Beklenen: %', p_sql, SQLERRM, p_like;
    END IF;
END;
$$;

DO $$
DECLARE
    v_token  CHAR(64);
    v_uid    BIGINT;
    v_cid    BIGINT;
    v_fid    BIGINT;
    v_iid    BIGINT;
    v_n      INT;
    r        RECORD;
    v_tmp    BIGINT;
    v_tmp_s  SMALLINT;
BEGIN
    ---------------------------------------------------------------- giriş
    SELECT token INTO v_token FROM fn_login('GORKEM@ajanda.local ', 'Ajanda123!');
    ASSERT v_token IS NOT NULL, 'fn_login doğru şifreyle token döndürmeli';
    ASSERT (SELECT user_id FROM fn_session_user(v_token)) = 2, 'fn_session_user oturum sahibini bulmalı';
    ASSERT NOT EXISTS (SELECT 1 FROM fn_login('gorkem@ajanda.local', 'yanlis-sifre')), 'yanlış şifre 0 satır döndürmeli';
    RAISE NOTICE '✓ giriş / oturum';

    ---------------------------------------------------------------- kayıt ol
    CALL sp_register_user('Yeni@Ornek.com', 'gizlisifre1', 'Yeni Kullanıcı', v_uid);
    ASSERT fn_user_role(v_uid) = 'editor', 'varsayılan rol editor olmalı';
    ASSERT (SELECT email FROM users WHERE user_id = v_uid) = 'yeni@ornek.com', 'e-posta küçük harfe çevrilmeli';
    ASSERT (SELECT password_hash LIKE '$2a$%' FROM users WHERE user_id = v_uid), 'şifre bcrypt hash olmalı';
    PERFORM pg_temp.expect_error($q$CALL sp_register_user('yeni@ornek.com', 'gizlisifre1', 'X', NULL)$q$, '%zaten kayıtlı%');
    PERFORM pg_temp.expect_error($q$CALL sp_register_user('a@b.co', 'kisa', 'X', NULL)$q$, '%en az 8%');
    PERFORM pg_temp.expect_error($q$CALL sp_register_user('a b@x.y', 'gizlisifre1', 'X', NULL)$q$, '%Geçersiz e-posta%');
    RAISE NOTICE '✓ kayıt / şifre hash';

    ---------------------------------------------------------------- tema
    ASSERT (SELECT theme FROM users WHERE user_id = v_uid) = 'ocean', 'varsayılan tema ocean olmalı';
    CALL sp_set_theme(v_uid, 'coffee');
    ASSERT (SELECT theme FROM users WHERE user_id = v_uid) = 'coffee', 'tema değişmeli';
    ASSERT (SELECT theme FROM fn_session_user(v_token)) = (SELECT theme FROM users WHERE user_id = 2), 'oturum temayı döndürmeli, başkası etkilenmemeli';
    ASSERT EXISTS (SELECT 1 FROM activity_log WHERE table_name = 'users' AND record_id = v_uid::text
                   AND user_id = v_uid AND details -> 'theme' = '["ocean", "coffee"]'), 'tema değişikliği günlüğe yazılmalı';
    PERFORM pg_temp.expect_error(format('CALL sp_set_theme(%s, %L)', v_uid, 'neon'), '%Geçersiz tema%');
    RAISE NOTICE '✓ tema seçimi';

    ---------------------------------------------------------------- koleksiyon + alanlar
    CALL sp_create_collection(v_uid, 'Kitaplar', 'Okuma listem', '#EF4444', v_cid);
    CALL sp_add_field(v_uid, v_cid, 'Sayfa', 'number', false, NULL, v_fid);
    CALL sp_add_field(v_uid, v_cid, 'Durum', 'select', false, ARRAY['Okunacak', 'Okunuyor', 'Bitti'], v_tmp);
    ASSERT (SELECT count(*) FROM select_options so JOIN field_definitions f USING (field_id)
            WHERE f.collection_id = v_cid) = 3, 'seçenekler oluşmalı';
    PERFORM pg_temp.expect_error(format('CALL sp_add_field(%s, %s, %L, %L, false, NULL, NULL)', v_uid, v_cid, 'X', 'renk'), '%Geçersiz alan tipi%');
    PERFORM pg_temp.expect_error(format('INSERT INTO select_options VALUES (%s, 1, %L)', v_fid, 'A'), '%sadece seçim%');
    RAISE NOTICE '✓ koleksiyon / özel alan / seçenek (trigger 4)';

    ---------------------------------------------------------------- kayıt + değerler
    CALL sp_create_item(v_uid, v_cid, 'Suç ve Ceza', NULL, 'high', now() + INTERVAL '10 days',
                        ARRAY['#Roman', 'roman', ' klasik '], ARRAY['1-200', '200-400'], v_iid);
    ASSERT (SELECT array_agg(t.name ORDER BY t.name) FROM item_tags it JOIN tags t USING (tag_id)
            WHERE it.item_id = v_iid) = ARRAY['klasik', 'roman']::varchar[], 'etiketler temizlenip tekilleşmeli';
    -- Türkçe küçük harf: SINAV → sınav, tek etiket
    CALL sp_set_item_tags(v_uid, v_iid, ARRAY['SINAV', 'sınav', '#IŞIK']);
    ASSERT (SELECT count(*) = 2 AND bool_and(t.name IN ('ışık', 'sınav')) FROM item_tags it JOIN tags t USING (tag_id)
            WHERE it.item_id = v_iid), 'etiketler Türkçe küçültülmeli';
    ASSERT (SELECT count(*) FROM fn_search_items(v_uid, 'SINAV')) = 1, 'büyük harfli etiket aranınca bulunmalı';
    PERFORM pg_temp.expect_error(format('CALL sp_rename_tag(%s, %s, %L)', v_uid,
        (SELECT tag_id FROM tags WHERE owner_id = v_uid AND name = 'sınav'), 'a,b'), '%virgül%');
    CALL sp_set_item_tags(v_uid, v_iid, ARRAY['roman', 'klasik']);
    CALL sp_set_field_value(v_uid, v_iid, v_fid, '671,5');
    ASSERT (SELECT matched_in FROM fn_search_items(v_uid, '671,5')) = 'özel alan', 'sayı ekrandaki biçimiyle (virgüllü) aranabilmeli';
    ASSERT (SELECT value_number FROM item_field_values WHERE item_id = v_iid AND field_id = v_fid) = 671.5, 'sayı virgüllü kabul edilmeli';
    PERFORM pg_temp.expect_error(format('CALL sp_set_field_value(%s, %s, %s, %L)', v_uid, v_iid, v_fid, 'çok'), '%alan tipine uymuyor%');
    PERFORM pg_temp.expect_error(format('INSERT INTO item_field_values (item_id, field_id, value_text) VALUES (%s, %s, %L)', v_iid, v_fid, 'x'), '%uygun kolonda değil%');
    PERFORM pg_temp.expect_error(format('INSERT INTO item_field_values (item_id, field_id, value_number) VALUES (%s, 6, 1)', v_iid), '%koleksiyonuna ait değil%');
    -- iki kolon dolu: BEFORE trigger CHECK'ten önce çalıştığı için önce trigger reddeder
    -- (ck_item_field_values_one ikinci savunma hattı olarak kalır)
    PERFORM pg_temp.expect_error(format('INSERT INTO item_field_values (item_id, field_id, value_number, value_text) VALUES (%s, %s, 1, %L)', v_iid, v_fid, 'x'), '%uygun kolonda değil%');
    CALL sp_set_field_value(v_uid, v_iid, v_fid, '');
    ASSERT NOT EXISTS (SELECT 1 FROM item_field_values WHERE item_id = v_iid AND field_id = v_fid), 'boş değer satırı silmeli';
    RAISE NOTICE '✓ kayıt / etiket / alan değeri (trigger 5, CHECK)';

    ---------------------------------------------------------------- trigger 1, 2, 3
    CALL sp_set_checklist_line(v_uid, v_iid, 1::smallint, true);
    ASSERT (SELECT status FROM items WHERE item_id = v_iid) = 'todo', 'yarım checklist kaydı tamamlamamalı';
    CALL sp_set_checklist_line(v_uid, v_iid, 2::smallint, true);
    SELECT status, completed_at INTO r FROM items WHERE item_id = v_iid;
    ASSERT r.status = 'done' AND r.completed_at IS NOT NULL, 'tüm adımlar bitince kayıt done + completed_at dolmalı';
    CALL sp_add_checklist_line(v_uid, v_iid, 'Özet yaz', v_tmp_s);
    SELECT status, completed_at INTO r FROM items WHERE item_id = v_iid;
    ASSERT r.status = 'in_progress' AND r.completed_at IS NULL, 'yeni adım eklenince kayıt geri açılmalı';
    PERFORM pg_temp.expect_error(format('UPDATE items SET completed_at = now() WHERE item_id = %s', v_iid), '%ck_items_completed%');
    CALL sp_complete_item(v_uid, v_iid);
    ASSERT (SELECT status FROM items WHERE item_id = v_iid) = 'done', 'sp_complete_item kaydı tamamlamalı';
    ASSERT NOT EXISTS (SELECT 1 FROM checklist_items WHERE item_id = v_iid AND NOT is_done), 'sp_complete_item tüm adımları işaretlemeli';
    RAISE NOTICE '✓ completed_at / checklist otomatik tamamlama (trigger 2, 3)';

    ---------------------------------------------------------------- yetkiler
    -- Zeynep (viewer) Spor'u okuyabilir ama yazamaz, koleksiyon açamaz
    ASSERT fn_can_read(4, 2) AND NOT fn_can_write(4, 2), 'viewer okur, yazamaz';
    PERFORM pg_temp.expect_error($q$CALL sp_create_item(4, 2, 'X', NULL, NULL, NULL, NULL, NULL, NULL)$q$, '%yetkiniz yok%');
    PERFORM pg_temp.expect_error($q$CALL sp_create_collection(4, 'X', NULL, NULL, NULL)$q$, '%Viewer%');
    -- Ali Okul'u (read) okur, yazamaz; Görkem Ev İşleri'ne (write) yazar ama alan ekleyemez
    ASSERT fn_can_read(3, 1) AND NOT fn_can_write(3, 1), 'read paylaşımı yazamaz';
    ASSERT fn_can_write(2, 4), 'write paylaşımı yazabilir';
    PERFORM pg_temp.expect_error($q$CALL sp_add_field(2, 4, 'X', 'text', false, NULL, NULL)$q$, '%sadece koleksiyon sahibi%');
    -- Başkasının koleksiyonunu göremez
    ASSERT NOT fn_can_read(v_uid, 1), 'paylaşılmayan koleksiyon okunamaz';
    ASSERT NOT EXISTS (SELECT 1 FROM fn_search_items(v_uid, 'Veritabanı')), 'arama başkasının kaydını döndürmemeli';
    -- Admin başkasının ajandasını okuyamaz, rol değiştirebilir
    ASSERT NOT fn_can_read(1, 1), 'admin başkasının ajandasını okuyamaz';
    CALL sp_set_user_role(1, v_uid, 'viewer');
    ASSERT fn_user_role(v_uid) = 'viewer', 'admin rol değiştirebilmeli';
    PERFORM pg_temp.expect_error($q$CALL sp_set_user_role(2, 3, 'admin')$q$, '%admin yetkisi%');
    PERFORM pg_temp.expect_error($q$SELECT * FROM fn_admin_user_list(2)$q$, '%admin yetkisi%');
    -- v_uid artık viewer: sahibi olduğu koleksiyonda bile hiçbir şeyi değiştiremez
    PERFORM pg_temp.expect_error(format('CALL sp_update_collection(%s, %s, %L, NULL, NULL)', v_uid, v_cid, 'X'), '%İzleyici rolü%');
    PERFORM pg_temp.expect_error(format('CALL sp_delete_collection(%s, %s)', v_uid, v_cid), '%İzleyici rolü%');
    PERFORM pg_temp.expect_error(format('CALL sp_update_field(%s, %s, %L, false, NULL)', v_uid, v_fid, 'X'), '%İzleyici rolü%');
    PERFORM pg_temp.expect_error(format('CALL sp_delete_field(%s, %s)', v_uid, v_fid), '%İzleyici rolü%');
    PERFORM pg_temp.expect_error(format('CALL sp_add_select_option(%s, %s, %L, NULL)', v_uid, v_fid, 'X'), '%İzleyici rolü%');
    PERFORM pg_temp.expect_error(format('CALL sp_share_collection(%s, %s, %L, %L)', v_uid, v_cid, 'ali@ajanda.local', 'read'), '%İzleyici rolü%');
    PERFORM pg_temp.expect_error(format('CALL sp_unshare_collection(%s, %s, 3)', v_uid, v_cid), '%İzleyici rolü%');
    SELECT tag_id INTO v_tmp FROM tags WHERE owner_id = v_uid LIMIT 1;
    PERFORM pg_temp.expect_error(format('CALL sp_rename_tag(%s, %s, %L)', v_uid, v_tmp, 'X'), '%İzleyici rolü%');
    PERFORM pg_temp.expect_error(format('CALL sp_delete_tag(%s, %s)', v_uid, v_tmp), '%İzleyici rolü%');
    -- silinmiş kayıt: yetki hatası değil, bulunamadı
    PERFORM pg_temp.expect_error('CALL sp_complete_item(2, 999999)', '%Kayıt bulunamadı%');
    PERFORM pg_temp.expect_error(format('CALL sp_set_checklist_line(2, %s, 999::smallint, true)',
        (SELECT min(item_id) FROM items WHERE collection_id = 1)), '%Alt adım bulunamadı%');
    -- "Gördüm" ortak bir işaret: sadece okuyan (viewer Zeynep) kapatamaz
    PERFORM pg_temp.expect_error(format('CALL sp_mark_reminder_sent(4, %s, 1::smallint)',
        (SELECT min(item_id) FROM items WHERE collection_id = 2)), '%yetkiniz yok%');
    RAISE NOTICE '✓ uygulama rolleri ve paylaşım izinleri';

    ---------------------------------------------------------------- paylaşım
    PERFORM pg_temp.expect_error($q$CALL sp_share_collection(2, 1, 'gorkem@ajanda.local', 'read')$q$, '%sahibiyle paylaşılamaz%');
    PERFORM pg_temp.expect_error($q$CALL sp_share_collection(3, 1, 'zeynep@ajanda.local', 'read')$q$, '%sadece sahibi%');
    CALL sp_share_collection(2, 1, 'ali@ajanda.local', 'write');
    ASSERT fn_can_write(3, 1), 'paylaşım izni güncellenmeli (upsert)';
    RAISE NOTICE '✓ paylaşım (trigger 6)';

    ---------------------------------------------------------------- arama
    ASSERT (SELECT matched_in FROM fn_search_items(2, 'diş kliniği')) = 'özel alan', 'özel alan değerinde bulmalı';
    ASSERT (SELECT matched_in FROM fn_search_items(2, 'ADANA') WHERE title LIKE 'Uzun%') = 'etiket', 'etikette bulmalı (büyük/küçük harf duyarsız)';
    ASSERT (SELECT count(*) FROM fn_search_items(2, 'tempo')) = 2, 'başlık + seçim etiketi (Tempo) bulmalı';
    ASSERT (SELECT count(*) FROM fn_search_items(2, NULL, p_status => 'done')) >= 3, 'durum filtresi';
    ASSERT (SELECT count(*) FROM fn_search_items(2, '%')) = 0, '% joker sayılmamalı';
    RAISE NOTICE '✓ arama';

    ---------------------------------------------------------------- ekran fonksiyonları
    SELECT * INTO r FROM fn_dashboard_stats(2);
    ASSERT r.total_items >= 15 AND r.overdue_items >= 1, 'pano sayaçları';
    ASSERT (SELECT my_permission FROM fn_collection_summary(2) WHERE name = 'Ev İşleri') = 'write', 'özet paylaşım iznini göstermeli';
    ASSERT EXISTS (SELECT 1 FROM fn_pending_reminders(2) WHERE item_id = 6), 'zamanı gelmiş hatırlatıcı';
    RAISE NOTICE '✓ pano / özet / hatırlatıcı';

    ---------------------------------------------------------------- aktivite günlüğü
    SELECT count(*) INTO v_n FROM activity_log WHERE table_name = 'items' AND record_id = v_iid::text;
    ASSERT v_n >= 3, 'item değişiklikleri günlüğe düşmeli';
    ASSERT (SELECT user_id FROM activity_log WHERE table_name = 'items' AND record_id = v_iid::text
            ORDER BY log_id DESC LIMIT 1) = v_uid, 'günlük işlemi yapanı kaydetmeli';
    ASSERT NOT EXISTS (SELECT 1 FROM activity_log WHERE details ? 'password_hash' AND details ->> 'password_hash' <> 'değişti'),
           'şifre hash günlüğe yazılmamalı';
    PERFORM pg_temp.expect_error($q$INSERT INTO activity_log (table_name, record_id, action) VALUES ('x', '1', 'INSERT')$q$, '%permission denied%');
    PERFORM pg_temp.expect_error($q$DELETE FROM activity_log$q$, '%permission denied%');
    RAISE NOTICE '✓ aktivite günlüğü (trigger 7) + uygulama günlüğü değiştiremez';

    ---------------------------------------------------------------- silme / CASCADE / SET NULL
    -- Görkem (2) Ali'nin koleksiyonuna 15 numaralı kaydı ekledi; Görkem silinince kayıt kalmalı
    CALL sp_delete_user(1, 2);
    ASSERT (SELECT created_by FROM items WHERE item_id = 15) IS NULL, 'created_by SET NULL olmalı';
    ASSERT NOT EXISTS (SELECT 1 FROM collections WHERE owner_id = 2), 'koleksiyonlar CASCADE silinmeli';
    ASSERT NOT EXISTS (SELECT 1 FROM items WHERE collection_id IN (1, 2, 3)), 'kayıtlar CASCADE silinmeli';
    ASSERT NOT EXISTS (SELECT 1 FROM select_options WHERE field_id IN (1, 2, 5)), 'zayıf varlıklar CASCADE silinmeli';
    RAISE NOTICE '✓ ON DELETE CASCADE / SET NULL';

    -- Çıkış
    CALL sp_logout(v_token);
    ASSERT NOT EXISTS (SELECT 1 FROM sessions WHERE token = v_token), 'çıkış oturumu silmeli';
    RAISE NOTICE '✓ çıkış';
END;
$$;

ROLLBACK;

-- ajanda_readonly şifre hash'ini ve oturumları göremez
BEGIN;
SET LOCAL ROLE ajanda_readonly;
DO $$
BEGIN
    ASSERT (SELECT count(*) FROM items) = 15, 'readonly kayıtları okuyabilmeli';
    BEGIN
        PERFORM password_hash FROM users;
        RAISE EXCEPTION 'readonly password_hash okuyabildi';
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
    BEGIN
        PERFORM 1 FROM sessions;
        RAISE EXCEPTION 'readonly sessions okuyabildi';
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
    BEGIN
        UPDATE items SET title = 'x';
        RAISE EXCEPTION 'readonly yazabildi';
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
    RAISE NOTICE '✓ ajanda_readonly: okur, yazamaz, şifre/oturum göremez';
END;
$$;
ROLLBACK;

\echo '✓✓ Tüm testler geçti'
