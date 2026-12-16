# Kavramsal Model — Kişisel Ajanda (taslak, 2026-12-01)

Gösterim: Connolly & Begg UML (çokluk `min..max`). PK = birincil anahtar, FK = yabancı anahtar,
PPK = kısmi anahtar (zayıf varlıkta sahibin PK'siyle birlikte PK olur).

## Varlıklar ve öznitelikler

### Güçlü varlıklar
| Varlık | Öznitelikler |
|---|---|
| **Role** | role_id (PK), name (admin/editor/viewer, UNIQUE) |
| **User** | user_id (PK), role_id (FK), email (UNIQUE), password_hash, full_name, created_at, theme (ocean/coffee/nature/cyber/crimson/cosmic/clinic/tactile/moon/fuji/sakura) |
| **Collection** | collection_id (PK), owner_id (FK→User), name, description, color, created_at — UNIQUE(owner_id, name) |
| **FieldDefinition** | field_id (PK), collection_id (FK), name, field_type (text/number/date/checkbox/select), is_required, position |
| **Item** | item_id (PK), collection_id (FK), created_by (FK→User, boş olabilir), title, description, status (todo/in_progress/done/cancelled), priority (low/medium/high), due_at, completed_at, created_at, updated_at |
| **Tag** | tag_id (PK), owner_id (FK→User), name — UNIQUE(owner_id, name) |
| **Session** | token (PK), user_id (FK), created_at, expires_at |
| **ActivityLog** | log_id (PK), user_id (FK, boş olabilir), table_name, record_id, action (INSERT/UPDATE/DELETE), details, changed_at |

### Zayıf varlıklar (sahibi silinirse onlar da silinir)
| Varlık | Sahibi | PK | Diğer öznitelikler |
|---|---|---|---|
| **SelectOption** | FieldDefinition | (field_id, option_no) | label |
| **ChecklistItem** | Item | (item_id, line_no) | content, is_done |
| **Reminder** | Item | (item_id, reminder_no) | remind_at, is_sent |
| **ItemFieldValue** | Item + FieldDefinition | (item_id, field_id) | value_text, value_number, value_date, value_bool, option_no |

### İlişki tabloları (M:N çözümü)
| Tablo | Bağladığı | PK | Ek öznitelik |
|---|---|---|---|
| **ItemTag** | Item ↔ Tag | (item_id, tag_id) | — |
| **CollectionShare** | Collection ↔ User | (collection_id, user_id) | permission (read/write), shared_at |

## İlişkiler
| # | İlişki | Çokluk | Tür |
|---|---|---|---|
| R1 | Role **atanır** User | 1..1 — 0..* | 1:N |
| R2 | User **sahiptir** Collection | 1..1 — 0..* | 1:N |
| R3 | User **paylaşır** Collection (CollectionShare) | 0..* — 0..* | M:N |
| R4 | Collection **tanımlar** FieldDefinition | 1..1 — 0..* | 1:N |
| R5 | Collection **içerir** Item | 1..1 — 0..* | 1:N |
| R6 | User **oluşturur** Item | 0..1 — 0..* | 1:N (hesap silinirse created_by NULL) |
| R7 | FieldDefinition **sunar** SelectOption | 1..1 — 0..* | 1:N, tanımlayıcı |
| R8 | Item **sahiptir** ChecklistItem | 1..1 — 0..* | 1:N, tanımlayıcı |
| R9 | Item **sahiptir** Reminder | 1..1 — 0..* | 1:N, tanımlayıcı |
| R10 | Item **değer alır** FieldDefinition (ItemFieldValue) | 0..* — 0..* | M:N, öznitelikli |
| R11 | Item **etiketlenir** Tag (ItemTag) | 0..* — 0..* | M:N |
| R12 | User **sahiptir** Tag | 1..1 — 0..* | 1:N |
| R13 | User **açar** Session | 1..1 — 0..* | 1:N |
| R14 | User **tetikler** ActivityLog | 0..1 — 0..* | 1:N |
| R15 | SelectOption **seçilir** ItemFieldValue | 0..1 — 0..* | 1:N (seçim tipi alanın seçilen değeri) |

```mermaid
erDiagram
    ROLE ||--o{ USER : atanir
    USER ||--o{ COLLECTION : sahiptir
    USER ||--o{ COLLECTION_SHARE : paylasilir
    COLLECTION ||--o{ COLLECTION_SHARE : paylasilir
    COLLECTION ||--o{ FIELD_DEFINITION : tanimlar
    COLLECTION ||--o{ ITEM : icerir
    USER |o--o{ ITEM : olusturur
    FIELD_DEFINITION ||--o{ SELECT_OPTION : sunar
    ITEM ||--o{ CHECKLIST_ITEM : sahiptir
    ITEM ||--o{ REMINDER : sahiptir
    ITEM ||--o{ ITEM_FIELD_VALUE : deger_alir
    FIELD_DEFINITION ||--o{ ITEM_FIELD_VALUE : deger_alir
    ITEM ||--o{ ITEM_TAG : etiketlenir
    TAG ||--o{ ITEM_TAG : etiketlenir
    USER ||--o{ TAG : sahiptir
    USER ||--o{ SESSION : acar
    USER |o--o{ ACTIVITY_LOG : tetikler
    SELECT_OPTION |o--o{ ITEM_FIELD_VALUE : secilir
```
