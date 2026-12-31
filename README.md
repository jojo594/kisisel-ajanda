# Kişisel Ajanda

Kullanıcının kendi listelerini ve alanlarını tanımlayabildiği, web üzerinde çalışan bir ajanda.
Gazi Üniversitesi Bilgisayar Mühendisliği, BMT-311 Veri Tabanı Yönetim Sistemleri dersi dönem projesi (2026-2027 Güz).

"Okul", "Spor" ya da "İş" gibi koleksiyonlar açılır, her koleksiyona metin, sayı, tarih, onay kutusu
veya seçim tipinde özel alanlar eklenir. Kayıtlara etiket, alt adım ve hatırlatıcı bağlanabilir,
koleksiyonlar başka kullanıcılarla okuma ya da yazma izniyle paylaşılabilir.

## Veritabanı

ORM yok. Tablolar, kısıtlar, trigger'lar ve procedure'lar `database/` klasöründeki SQL dosyalarında.
PostgreSQL 17 üzerinde 14 tablo, 14 trigger, 31 procedure ve 16 fonksiyon var.

| Dosya | İçerik |
|---|---|
| `00_reset.sql` | Şemayı temizler |
| `01_ddl_tables.sql` | Tablolar ve kısıtlar |
| `02_ddl_indexes.sql` | İndeksler |
| `03_functions.sql` | Giriş, arama ve istatistik fonksiyonları |
| `04_procedures.sql` | Ekleme, güncelleme, silme ve yetki kontrolü |
| `05_triggers.sql` | Tamamlanma zamanı, alt adımlar, tip kontrolü, aktivite günlüğü |
| `06_roles_grants.sql` | Veritabanı rolleri ve yetkiler |
| `07_dml_seed.sql` | İlk veriler |
| `08_dml_examples.sql` | Örnek sorgular |
| `tests/test_rules.sql` | Kural testleri |

Kavramsal model, normalizasyon ve veri sözlüğü `report/` klasöründe.

## Kurulum

Gerekenler: Docker, Node.js, pnpm ve `psql`.

```bash
# 1. PostgreSQL'i başlat
docker compose up -d

# 2. Şemayı ve örnek verileri kur (veritabanındaki her şeyi silip baştan kurar)
cd database
PSQL=psql PGPASSWORD=postgres ./run_all.sh

# 3. Uygulamayı başlat
cd ../app
cp .env.example .env.local
pnpm install
pnpm dev
```

Uygulama http://localhost:3000 adresinde açılır.

### Demo hesapları

Hepsinin şifresi `Ajanda123!`. Bu hesaplar ve depodaki diğer şifreler sadece yerel geliştirme içindir.

| E-posta | Rol |
|---|---|
| `admin@ajanda.local` | admin: kullanıcıları yönetir, ajanda içeriğini göremez |
| `gorkem@ajanda.local` | editor: kendi koleksiyonlarını yönetir |
| `ali@ajanda.local` | editor |
| `zeynep@ajanda.local` | viewer: sadece kendisiyle paylaşılanı okur |

### Testler

```bash
PGPASSWORD=postgres psql -h localhost -U postgres -d ajanda -f database/tests/test_rules.sql
```

Testler işlem sonunda geri alınır, veriyi değiştirmez.

## Teknolojiler

PostgreSQL 17, PL/pgSQL, Next.js 16, TypeScript, node-postgres, Tailwind CSS, shadcn/ui, Docker.

## Katkılar

- **Görkem Boyacıoğlu:** proje konusu, kapsam, tasarım kararları.
- **Claude Code (Anthropic):** SQL dosyalarının, uygulama kodunun ve testlerin büyük bölümü.
  Commit mesajlarındaki `Co-Authored-By` satırlarında da görünür.
