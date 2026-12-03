-- =====================================================================
-- 05_triggers.sql — Trigger fonksiyonları ve trigger'lar
--
--  #  Trigger                              Tablo              Zaman / Olay
--  1  trg_items_set_updated_at             items              BEFORE UPDATE
--  2  trg_items_set_completed_at           items              BEFORE INSERT / UPDATE OF status
--  3  trg_checklist_autocomplete           checklist_items    AFTER INSERT / UPDATE OF is_done / DELETE
--  4  trg_select_options_check_type        select_options     BEFORE INSERT / UPDATE
--  5  trg_item_field_values_check_type     item_field_values  BEFORE INSERT / UPDATE
--  6  trg_collection_shares_not_owner      collection_shares  BEFORE INSERT / UPDATE
--  7  trg_<tablo>_activity_log (×8)        users, collections, field_definitions, items,
--                                          item_field_values, checklist_items, tags,
--                                          collection_shares   AFTER INSERT / UPDATE / DELETE
--
-- CHECK kısıtı sadece kendi satırına bakabilir. Başka tabloya bakması
-- gereken kurallar (4, 5, 6) bu yüzden trigger ile yazıldı.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1) updated_at: her güncellemede şimdiki zaman
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION tf_set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at := now();
    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_items_set_updated_at
    BEFORE UPDATE ON items
    FOR EACH ROW
    EXECUTE FUNCTION tf_set_updated_at();


-- ---------------------------------------------------------------------
-- 2) completed_at: durum 'done' olunca doldurulur, başka duruma geçince boşaltılır
--    (ck_items_completed kısıtı ikisinin tutarlı olmasını zorunlu kılar)
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION tf_items_set_completed_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF NEW.status = 'done' THEN
        IF TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'done' THEN
            NEW.completed_at := coalesce(NEW.completed_at, now());
        END IF;
    ELSE
        NEW.completed_at := NULL;
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_items_set_completed_at
    BEFORE INSERT OR UPDATE OF status ON items
    FOR EACH ROW
    EXECUTE FUNCTION tf_items_set_completed_at();


-- ---------------------------------------------------------------------
-- 3) Alt adımlar → kayıt durumu
--    Bütün alt adımlar işaretlenince kayıt otomatik 'done' olur.
--    Tamamlanmış bir kayıtta işaret kaldırılırsa / yeni adım eklenirse
--    kayıt 'in_progress' durumuna geri döner.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION tf_checklist_autocomplete()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_item_id  BIGINT := coalesce(NEW.item_id, OLD.item_id);
    v_total    INT;
    v_done     INT;
BEGIN
    SELECT count(*), count(*) FILTER (WHERE is_done)
    INTO v_total, v_done
    FROM checklist_items
    WHERE item_id = v_item_id;

    IF v_total > 0 AND v_done = v_total THEN
        UPDATE items SET status = 'done'
        WHERE item_id = v_item_id AND status IN ('todo', 'in_progress');
    ELSIF v_done < v_total THEN
        UPDATE items SET status = 'in_progress'
        WHERE item_id = v_item_id AND status = 'done';
    END IF;

    RETURN NULL;     -- AFTER trigger: dönüş değeri kullanılmaz
END;
$$;

CREATE TRIGGER trg_checklist_autocomplete
    AFTER INSERT OR UPDATE OF is_done OR DELETE ON checklist_items
    FOR EACH ROW
    EXECUTE FUNCTION tf_checklist_autocomplete();


-- ---------------------------------------------------------------------
-- 4) Seçenek sadece 'select' tipindeki alana eklenebilir
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION tf_select_options_check_type()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF (SELECT field_type FROM field_definitions WHERE field_id = NEW.field_id) <> 'select' THEN
        RAISE EXCEPTION 'Seçenek sadece seçim (select) tipindeki alana eklenebilir'
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_select_options_check_type
    BEFORE INSERT OR UPDATE ON select_options
    FOR EACH ROW
    EXECUTE FUNCTION tf_select_options_check_type();


-- ---------------------------------------------------------------------
-- 5) Alan değeri kontrolü
--    a) alan, kaydın bulunduğu koleksiyona ait olmalı
--    b) dolu kolon alanın tipine uymalı (number → value_number …)
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION tf_item_field_values_check_type()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_type             VARCHAR;
    v_field_coll       BIGINT;
    v_item_coll        BIGINT;
    v_ok               BOOLEAN;
BEGIN
    SELECT field_type, collection_id INTO v_type, v_field_coll
    FROM field_definitions WHERE field_id = NEW.field_id;

    SELECT collection_id INTO v_item_coll
    FROM items WHERE item_id = NEW.item_id;

    IF v_field_coll IS DISTINCT FROM v_item_coll THEN
        RAISE EXCEPTION 'Alan (%) bu kaydın koleksiyonuna ait değil', NEW.field_id
            USING ERRCODE = 'check_violation';
    END IF;

    -- ck_item_field_values_one en fazla bir kolonun dolu olmasını zaten garanti eder;
    -- burada dolu olan (varsa) kolonun doğru kolon olduğuna bakılır.
    v_ok := CASE v_type
        WHEN 'text'     THEN num_nonnulls(NEW.value_number, NEW.value_date, NEW.value_bool, NEW.option_no) = 0
        WHEN 'number'   THEN num_nonnulls(NEW.value_text,   NEW.value_date, NEW.value_bool, NEW.option_no) = 0
        WHEN 'date'     THEN num_nonnulls(NEW.value_text, NEW.value_number, NEW.value_bool, NEW.option_no) = 0
        WHEN 'checkbox' THEN num_nonnulls(NEW.value_text, NEW.value_number, NEW.value_date, NEW.option_no) = 0
        WHEN 'select'   THEN num_nonnulls(NEW.value_text, NEW.value_number, NEW.value_date, NEW.value_bool) = 0
    END;

    IF NOT v_ok THEN
        RAISE EXCEPTION 'Değer, alanın tipine (%) uygun kolonda değil', v_type
            USING ERRCODE = 'check_violation';
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_item_field_values_check_type
    BEFORE INSERT OR UPDATE ON item_field_values
    FOR EACH ROW
    EXECUTE FUNCTION tf_item_field_values_check_type();


-- ---------------------------------------------------------------------
-- 6) Kullanıcı kendi koleksiyonunu kendisiyle paylaşamaz
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION tf_collection_shares_not_owner()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF EXISTS (SELECT 1 FROM collections
               WHERE collection_id = NEW.collection_id AND owner_id = NEW.user_id) THEN
        RAISE EXCEPTION 'Koleksiyon sahibiyle paylaşılamaz'
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_collection_shares_not_owner
    BEFORE INSERT OR UPDATE ON collection_shares
    FOR EACH ROW
    EXECUTE FUNCTION tf_collection_shares_not_owner();


-- ---------------------------------------------------------------------
-- 7) Aktivite günlüğü (audit log) — tek genel fonksiyon, 8 tabloya bağlı
--
--    TG_ARGV[0] = tablonun PK kolonları, virgülle ("item_id,line_no").
--    İşlemi yapan kullanıcı: procedure'ların fn_set_actor() ile ayarladığı
--    'app.user_id' ayarı.
--    details:
--      INSERT → yeni satır   DELETE → silinen satır
--      UPDATE → sadece değişen kolonlar {"kolon": [eski, yeni]}
--    password_hash asla günlüğe yazılmaz.
--
--    SECURITY DEFINER: uygulama rolünün activity_log'a INSERT yetkisi yok
--    (06_roles_grants.sql); bu fonksiyon tablo sahibi yetkisiyle yazar.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION tf_activity_log()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_actor    BIGINT;
    v_row      JSONB;
    v_old      JSONB;
    v_new      JSONB;
    v_details  JSONB;
    v_record   TEXT;
BEGIN
    -- işlemi yapan (silinmiş bir kullanıcıysa NULL)
    SELECT user_id INTO v_actor
    FROM users
    WHERE user_id = nullif(current_setting('app.user_id', true), '')::BIGINT;

    IF TG_OP = 'DELETE' THEN
        v_row := to_jsonb(OLD);
    ELSE
        v_row := to_jsonb(NEW);
    END IF;

    -- birincil anahtar değeri ("42" veya "42:2")
    SELECT string_agg(v_row ->> btrim(col), ':' ORDER BY ord)
    INTO v_record
    FROM unnest(string_to_array(TG_ARGV[0], ',')) WITH ORDINALITY AS k(col, ord);

    IF TG_OP = 'UPDATE' THEN
        v_old := to_jsonb(OLD) - 'updated_at';
        v_new := to_jsonb(NEW) - 'updated_at';

        SELECT jsonb_object_agg(
                   n.key,
                   CASE WHEN n.key = 'password_hash' THEN '"değişti"'::jsonb
                        ELSE jsonb_build_array(v_old -> n.key, n.value) END)
        INTO v_details
        FROM jsonb_each(v_new) AS n
        WHERE v_old -> n.key IS DISTINCT FROM n.value;

        IF v_details IS NULL THEN
            RETURN NULL;          -- hiçbir şey değişmemiş: günlüğe yazma
        END IF;
    ELSE
        v_details := v_row - 'password_hash';
    END IF;

    INSERT INTO activity_log (user_id, table_name, record_id, action, details)
    VALUES (v_actor, TG_TABLE_NAME, v_record, TG_OP, v_details);

    RETURN NULL;
END;
$$;

CREATE TRIGGER trg_users_activity_log
    AFTER INSERT OR UPDATE OR DELETE ON users
    FOR EACH ROW EXECUTE FUNCTION tf_activity_log('user_id');

CREATE TRIGGER trg_collections_activity_log
    AFTER INSERT OR UPDATE OR DELETE ON collections
    FOR EACH ROW EXECUTE FUNCTION tf_activity_log('collection_id');

CREATE TRIGGER trg_field_definitions_activity_log
    AFTER INSERT OR UPDATE OR DELETE ON field_definitions
    FOR EACH ROW EXECUTE FUNCTION tf_activity_log('field_id');

CREATE TRIGGER trg_items_activity_log
    AFTER INSERT OR UPDATE OR DELETE ON items
    FOR EACH ROW EXECUTE FUNCTION tf_activity_log('item_id');

CREATE TRIGGER trg_item_field_values_activity_log
    AFTER INSERT OR UPDATE OR DELETE ON item_field_values
    FOR EACH ROW EXECUTE FUNCTION tf_activity_log('item_id,field_id');

CREATE TRIGGER trg_checklist_items_activity_log
    AFTER INSERT OR UPDATE OR DELETE ON checklist_items
    FOR EACH ROW EXECUTE FUNCTION tf_activity_log('item_id,line_no');

CREATE TRIGGER trg_tags_activity_log
    AFTER INSERT OR UPDATE OR DELETE ON tags
    FOR EACH ROW EXECUTE FUNCTION tf_activity_log('tag_id');

CREATE TRIGGER trg_collection_shares_activity_log
    AFTER INSERT OR UPDATE OR DELETE ON collection_shares
    FOR EACH ROW EXECUTE FUNCTION tf_activity_log('collection_id,user_id');
