# Veri Sözlüğü — Kişisel Ajanda (2026-12-02, `database/01_ddl_tables.sql` ile eşitlendi)

Kaynak: `01_kavramsal_model.md`. Bu sözlük `database/01_ddl_tables.sql` dosyasının taslağıdır;
iki dosya her zaman birebir aynı olmalı.

Kısaltmalar: **PK** birincil anahtar · **FK** yabancı anahtar · **UQ** benzersiz ·
**NN** boş olamaz (NOT NULL) · **CK** CHECK kısıtı · **TRG** trigger tarafından doldurulur/korunur.

---

## 1. Varlık sözlüğü

| Varlık (tablo) | Tür | Açıklama | Diğer adı | Örnek |
|---|---|---|---|---|
| Role (`roles`) | Güçlü | Uygulama içi yetki rolü | Rol | admin |
| User (`users`) | Güçlü | Sisteme kayıtlı kişi | Kullanıcı, hesap | Görkem |
| Collection (`collections`) | Güçlü | Kullanıcının oluşturduğu liste | Koleksiyon, liste | "Spor" |
| FieldDefinition (`field_definitions`) | Güçlü | Bir koleksiyona özel tanımlanan alan | Özel alan, property | "mesafe" (sayı) |
| SelectOption (`select_options`) | Zayıf (sahibi FieldDefinition) | Seçim tipindeki bir alanın seçeneği | Seçenek | "Uzun" |
| Item (`items`) | Güçlü | Ajandadaki tek kayıt (görev, etkinlik, not) | Kayıt, görev | "Pazar uzun koşu" |
| ItemFieldValue (`item_field_values`) | Zayıf (sahipleri Item + FieldDefinition) | Bir kaydın bir özel alandaki değeri | Alan değeri | mesafe = 16 |
| ChecklistItem (`checklist_items`) | Zayıf (sahibi Item) | Kaydın alt adımı | Alt adım | "Isın" |
| Reminder (`reminders`) | Zayıf (sahibi Item) | Kayda bağlı hatırlatma zamanı | Hatırlatıcı | 06.12 07:00 |
| Tag (`tags`) | Güçlü | Kullanıcının etiketi | Etiket | #adana |
| ItemTag (`item_tags`) | İlişki tablosu (M:N) | Kayıt–etiket eşleşmesi | — | (koşu, #adana) |
| CollectionShare (`collection_shares`) | İlişki tablosu (M:N) | Koleksiyonun başka kullanıcıyla paylaşımı | Paylaşım | (Spor, Ali, read) |
| Session (`sessions`) | Güçlü | Açık oturum (giriş) | Oturum | token … |
| ActivityLog (`activity_log`) | Güçlü | Veri değişikliklerinin denetim kaydı | Aktivite günlüğü, audit log | "items UPDATE" |

---

## 2. İlişki sözlüğü

| # | Varlık | Çokluk | İlişki | Varlık | Çokluk | FK (hangi tabloda) | Sahip silinince |
|---|---|---|---|---|---|---|---|
| R1 | Role | 1..1 | atanır | User | 0..* | users.role_id | RESTRICT (kullanılan rol silinemez) |
| R2 | User | 1..1 | sahiptir | Collection | 0..* | collections.owner_id | CASCADE |
| R3 | User | 1..1 | paylaşılır | CollectionShare | 0..* | collection_shares.user_id | CASCADE |
| R3 | Collection | 1..1 | paylaşılır | CollectionShare | 0..* | collection_shares.collection_id | CASCADE |
| R4 | Collection | 1..1 | tanımlar | FieldDefinition | 0..* | field_definitions.collection_id | CASCADE |
| R5 | Collection | 1..1 | içerir | Item | 0..* | items.collection_id | CASCADE |
| R6 | User | 0..1 | oluşturur | Item | 0..* | items.created_by | SET NULL (paylaşılan koleksiyondaki kayıt kalır) |
| R7 | FieldDefinition | 1..1 | sunar | SelectOption | 0..* | select_options.field_id | CASCADE |
| R8 | Item | 1..1 | sahiptir | ChecklistItem | 0..* | checklist_items.item_id | CASCADE |
| R9 | Item | 1..1 | sahiptir | Reminder | 0..* | reminders.item_id | CASCADE |
| R10 | Item | 1..1 | değer alır | ItemFieldValue | 0..* | item_field_values.item_id | CASCADE |
| R10 | FieldDefinition | 1..1 | değer alır | ItemFieldValue | 0..* | item_field_values.field_id | CASCADE |
| R11 | Item | 1..1 | etiketlenir | ItemTag | 0..* | item_tags.item_id | CASCADE |
| R11 | Tag | 1..1 | etiketlenir | ItemTag | 0..* | item_tags.tag_id | CASCADE |
| R12 | User | 1..1 | sahiptir | Tag | 0..* | tags.owner_id | CASCADE |
| R13 | User | 1..1 | açar | Session | 0..* | sessions.user_id | CASCADE |
| R14 | User | 0..1 | tetikler | ActivityLog | 0..* | activity_log.user_id | SET NULL (log kaybolmaz) |
| R15 | SelectOption | 0..1 | seçilir | ItemFieldValue | 0..* | item_field_values.(field_id, option_no) | SET NULL (option_no) |

---

## 3. Öznitelik sözlüğü

### roles
| Öznitelik | Açıklama | Veri tipi | NN | Kısıtlar | Varsayılan | Örnek |
|---|---|---|---|---|---|---|
| role_id | Rol numarası | SMALLINT (identity) | ✓ | PK | otomatik | 1 |
| name | Rol adı | VARCHAR(20) | ✓ | UQ, CK ∈ {admin, editor, viewer} | — | editor |

### users
| Öznitelik | Açıklama | Veri tipi | NN | Kısıtlar | Varsayılan | Örnek |
|---|---|---|---|---|---|---|
| user_id | Kullanıcı numarası | BIGINT (identity) | ✓ | PK | otomatik | 1 |
| role_id | Kullanıcının rolü | SMALLINT | ✓ | FK → roles | (procedure: editor) | 2 |
| email | Giriş e-postası | VARCHAR(255) | ✓ | UQ, CK `LIKE '%_@_%._%'` | — | gorkem@ornek.com |
| password_hash | bcrypt ile hash'lenmiş şifre | TEXT | ✓ | pgcrypto `crypt()` ile üretilir | — | $2a$06$… |
| full_name | Ad soyad | VARCHAR(100) | ✓ | CK boş metin olamaz | — | Görkem B. |
| created_at | Kayıt zamanı | TIMESTAMPTZ | ✓ | — | now() | 2026-12-01 10:00+03 |
| theme | Seçtiği arayüz teması | VARCHAR(20) | ✓ | CK ∈ {ocean, coffee, nature, cyber, crimson, cosmic, clinic, tactile, moon, fuji, sakura} | 'ocean' | coffee |

### collections
| Öznitelik | Açıklama | Veri tipi | NN | Kısıtlar | Varsayılan | Örnek |
|---|---|---|---|---|---|---|
| collection_id | Koleksiyon numarası | BIGINT (identity) | ✓ | PK | otomatik | 3 |
| owner_id | Sahibi | BIGINT | ✓ | FK → users | — | 1 |
| name | Koleksiyon adı | VARCHAR(100) | ✓ | UQ (owner_id, name), CK boş metin olamaz | — | Spor |
| description | Açıklama | TEXT | | — | NULL | Koşu ve salon |
| color | Arayüz rengi (hex) | CHAR(7) | ✓ | CK `~ '^#[0-9A-Fa-f]{6}$'` | '#3B82F6' | #22C55E |
| created_at | Oluşturulma zamanı | TIMESTAMPTZ | ✓ | — | now() | |

### field_definitions
| Öznitelik | Açıklama | Veri tipi | NN | Kısıtlar | Varsayılan | Örnek |
|---|---|---|---|---|---|---|
| field_id | Alan numarası | BIGINT (identity) | ✓ | PK | otomatik | 7 |
| collection_id | Ait olduğu koleksiyon | BIGINT | ✓ | FK → collections | — | 3 |
| name | Alan adı | VARCHAR(100) | ✓ | UQ (collection_id, name), CK boş metin olamaz | — | mesafe |
| field_type | Alan tipi | VARCHAR(10) | ✓ | CK ∈ {text, number, date, checkbox, select} | — | number |
| is_required | Doldurulması zorunlu mu | BOOLEAN | ✓ | — | false | true |
| position | Arayüzdeki sırası | SMALLINT | ✓ | CK ≥ 0 | 0 | 1 |

### select_options (zayıf)
| Öznitelik | Açıklama | Veri tipi | NN | Kısıtlar | Varsayılan | Örnek |
|---|---|---|---|---|---|---|
| field_id | Sahip alan | BIGINT | ✓ | PK₁, FK → field_definitions | — | 8 |
| option_no | Alan içindeki sıra no (kısmi anahtar) | SMALLINT | ✓ | PK₂, CK > 0 | — | 3 |
| label | Seçenek metni | VARCHAR(100) | ✓ | UQ (field_id, label), CK boş metin olamaz | — | Uzun |

Not: sahibi alanın `field_type = 'select'` olması **TRG** ile kontrol edilir (CHECK başka tabloya bakamaz).

### items
| Öznitelik | Açıklama | Veri tipi | NN | Kısıtlar | Varsayılan | Örnek |
|---|---|---|---|---|---|---|
| item_id | Kayıt numarası | BIGINT (identity) | ✓ | PK | otomatik | 42 |
| collection_id | Bulunduğu koleksiyon | BIGINT | ✓ | FK → collections | — | 3 |
| created_by | Oluşturan kullanıcı (hesap silinirse NULL) | BIGINT | | FK → users (SET NULL) | — | 1 |
| title | Başlık | VARCHAR(200) | ✓ | CK boş metin olamaz | — | Pazar uzun koşu |
| description | Açıklama | TEXT | | — | NULL | |
| status | Durum | VARCHAR(20) | ✓ | CK ∈ {todo, in_progress, done, cancelled} | 'todo' | done |
| priority | Öncelik | VARCHAR(10) | ✓ | CK ∈ {low, medium, high} | 'medium' | high |
| due_at | Son tarih / etkinlik zamanı | TIMESTAMPTZ | | — | NULL | 2026-12-06 08:00+03 |
| completed_at | Tamamlanma zamanı | TIMESTAMPTZ | | CK `(status = 'done') = (completed_at IS NOT NULL)`; **TRG** doldurur | NULL | |
| created_at | Oluşturulma zamanı | TIMESTAMPTZ | ✓ | — | now() | |
| updated_at | Son güncelleme | TIMESTAMPTZ | ✓ | **TRG** her UPDATE'te günceller | now() | |

### item_field_values (zayıf, M:N)
| Öznitelik | Açıklama | Veri tipi | NN | Kısıtlar | Varsayılan | Örnek |
|---|---|---|---|---|---|---|
| item_id | Sahip kayıt | BIGINT | ✓ | PK₁, FK → items | — | 42 |
| field_id | Sahip alan | BIGINT | ✓ | PK₂, FK → field_definitions | — | 7 |
| value_text | Metin değeri | TEXT | | — | NULL | |
| value_number | Sayı değeri | NUMERIC(12,2) | | — | NULL | 16.00 |
| value_date | Tarih değeri | DATE | | — | NULL | |
| value_bool | Onay kutusu değeri | BOOLEAN | | — | NULL | |
| option_no | Seçilen seçenek | SMALLINT | | FK (field_id, option_no) → select_options | NULL | 3 |

Tablo kısıtı: CK `num_nonnulls(value_text, value_number, value_date, value_bool, option_no) <= 1`
(bir satırda en fazla bir değer kolonu dolu). Dolu kolonun alanın `field_type`'ı ile uyuşması **TRG** ile kontrol edilir.

### checklist_items (zayıf)
| Öznitelik | Açıklama | Veri tipi | NN | Kısıtlar | Varsayılan | Örnek |
|---|---|---|---|---|---|---|
| item_id | Sahip kayıt | BIGINT | ✓ | PK₁, FK → items | — | 42 |
| line_no | Kayıt içindeki satır no (kısmi anahtar) | SMALLINT | ✓ | PK₂, CK > 0 | — | 2 |
| content | Alt adım metni | VARCHAR(300) | ✓ | CK boş metin olamaz | — | 16 km koş |
| is_done | İşaretlendi mi | BOOLEAN | ✓ | değişince **TRG** sahibi kaydı tamamlar | false | true |

### reminders (zayıf)
| Öznitelik | Açıklama | Veri tipi | NN | Kısıtlar | Varsayılan | Örnek |
|---|---|---|---|---|---|---|
| item_id | Sahip kayıt | BIGINT | ✓ | PK₁, FK → items | — | 42 |
| reminder_no | Kayıt içindeki sıra no (kısmi anahtar) | SMALLINT | ✓ | PK₂, CK > 0 | — | 1 |
| remind_at | Hatırlatma zamanı | TIMESTAMPTZ | ✓ | — | — | 2026-12-06 07:00+03 |
| is_sent | Gösterildi mi | BOOLEAN | ✓ | — | false | false |

### tags
| Öznitelik | Açıklama | Veri tipi | NN | Kısıtlar | Varsayılan | Örnek |
|---|---|---|---|---|---|---|
| tag_id | Etiket numarası | BIGINT (identity) | ✓ | PK | otomatik | 5 |
| owner_id | Sahibi | BIGINT | ✓ | FK → users | — | 1 |
| name | Etiket adı | VARCHAR(50) | ✓ | UQ (owner_id, name), CK boş metin olamaz | — | adana |

### item_tags (M:N)
| Öznitelik | Açıklama | Veri tipi | NN | Kısıtlar | Varsayılan | Örnek |
|---|---|---|---|---|---|---|
| item_id | Kayıt | BIGINT | ✓ | PK₁, FK → items | — | 42 |
| tag_id | Etiket | BIGINT | ✓ | PK₂, FK → tags | — | 5 |

### collection_shares (M:N)
| Öznitelik | Açıklama | Veri tipi | NN | Kısıtlar | Varsayılan | Örnek |
|---|---|---|---|---|---|---|
| collection_id | Paylaşılan koleksiyon | BIGINT | ✓ | PK₁, FK → collections | — | 3 |
| user_id | Paylaşılan kullanıcı | BIGINT | ✓ | PK₂, FK → users | — | 2 |
| permission | İzin | VARCHAR(5) | ✓ | CK ∈ {read, write} | 'read' | read |
| shared_at | Paylaşım zamanı | TIMESTAMPTZ | ✓ | — | now() | |

Not: kullanıcının kendi koleksiyonunu kendisiyle paylaşamaması **TRG** ile kontrol edilir.

### sessions
| Öznitelik | Açıklama | Veri tipi | NN | Kısıtlar | Varsayılan | Örnek |
|---|---|---|---|---|---|---|
| token | Oturum anahtarı (cookie'de durur) | CHAR(64) | ✓ | PK | `encode(gen_random_bytes(32),'hex')` | 9f3a… |
| user_id | Oturum sahibi | BIGINT | ✓ | FK → users | — | 1 |
| created_at | Giriş zamanı | TIMESTAMPTZ | ✓ | — | now() | |
| expires_at | Geçerlilik sonu | TIMESTAMPTZ | ✓ | CK expires_at > created_at | now() + 7 gün | |

### activity_log
| Öznitelik | Açıklama | Veri tipi | NN | Kısıtlar | Varsayılan | Örnek |
|---|---|---|---|---|---|---|
| log_id | Log numarası | BIGINT (identity) | ✓ | PK | otomatik | 1001 |
| user_id | İşlemi yapan kullanıcı | BIGINT | | FK → users (SET NULL) | NULL | 1 |
| table_name | Değişen tablo | VARCHAR(50) | ✓ | — | — | items |
| record_id | Değişen satırın anahtarı (bileşik anahtarlar "42:2" biçiminde) | TEXT | ✓ | — | — | 42 |
| action | İşlem türü | VARCHAR(6) | ✓ | CK ∈ {INSERT, UPDATE, DELETE} | — | UPDATE |
| details | Eski/yeni değerler | JSONB | | — | NULL | {"status":["todo","done"]} |
| changed_at | İşlem zamanı | TIMESTAMPTZ | ✓ | — | now() | |

Bu tabloya **sadece trigger'lar** yazar; uygulama rolünün INSERT yetkisi yoktur.

---

## Kararlar (2026-12-01, Görkem)

1. **R6 — `items.created_by`: SET NULL.** Paylaşılan koleksiyona kayıt ekleyen kullanıcı hesabını silerse
   kayıtlar koleksiyon sahibinde kalır, `created_by` NULL olur. Çokluk User tarafında `0..1`.
2. Oturum süresi: 7 gün.
3. Tarih alanı (`value_date`): DATE (sadece gün).
4. Varsayılan rol: `editor`.
