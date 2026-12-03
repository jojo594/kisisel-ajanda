# Normalizasyon — UNF → 1NF → 2NF → 3NF (taslak, 2026-12-01)

Başlangıç: kullanıcının ajandasını tek bir düz tabloda (ör. bir Excel sayfası) tuttuğunu varsayıyoruz.

## UNF — Normalleştirilmemiş
`AJANDA_KAYDI(item_id, title, description, status, priority, due_at,
 user_email, user_full_name, role_name,
 collection_name, collection_color,
 tags{"okul, acil"}, checklist{"1-Oku; 2-Özet çıkar"}, reminders{"01.12 09:00; 02.12 09:00"},
 custom_fields{"ders=Veritabanı; teslim=05.12"})`

Sorunlar: bir hücrede birden çok değer (etiketler, alt adımlar, hatırlatıcılar, özel alanlar) →
tekrar eden gruplar; kullanıcı ve koleksiyon bilgisi her satırda tekrar ediyor.

## 1NF — Atomik değerler, tekrar eden grup yok
Her tekrar eden grup kendi tablosuna ayrılır, item_id ile ana kayda bağlanır:
- `ITEM(item_id, title, description, status, priority, due_at, user_email, user_full_name, role_name, collection_name, collection_color)`
- `ITEM_TAG(item_id, tag_name)`
- `CHECKLIST_ITEM(item_id, line_no, content, is_done)`
- `REMINDER(item_id, reminder_no, remind_at)`
- `ITEM_FIELD_VALUE(item_id, field_name, field_type, value)`

## 2NF — Kısmi bağımlılık yok
Bileşik anahtarlı tablolarda her öznitelik anahtarın **tamamına** bağlı olmalı.
- `ITEM_FIELD_VALUE(item_id, field_name, field_type, value)`: `field_type` sadece `field_name`'e
  bağlı (item_id'ye değil) → kısmi bağımlılık.
  Çözüm: `FIELD_DEFINITION(field_id, collection_id, name, field_type)` ayrılır,
  `ITEM_FIELD_VALUE(item_id, field_id, value)` kalır.
- `ITEM_TAG(item_id, tag_name)`: etiketin kendi bilgisi ayrı yaşamalı →
  `TAG(tag_id, owner_id, name)` + `ITEM_TAG(item_id, tag_id)`.
- CHECKLIST_ITEM ve REMINDER: content/remind_at anahtarın tamamına bağlı → zaten 2NF.

## 3NF — Geçişli bağımlılık yok
Anahtar olmayan bir öznitelik başka bir anahtar olmayan özniteliğe bağlı olmamalı.
- `ITEM`: item_id → user_email → user_full_name, role_name (geçişli).
  Çözüm: `USER(user_id, email, full_name, role_id)` ve `ROLE(role_id, name)` ayrılır; ITEM'da `created_by` FK kalır.
- `ITEM`: item_id → collection_name → collection_color (geçişli).
  Çözüm: `COLLECTION(collection_id, owner_id, name, color)` ayrılır; ITEM'da `collection_id` FK kalır.

Sonuç: 3NF şema = `01_kavramsal_model.md` içindeki tablolar.
