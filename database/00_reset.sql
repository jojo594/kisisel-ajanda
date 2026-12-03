-- =====================================================================
-- 00_reset.sql — Geliştirme için sıfırlama
-- public şemasındaki her şeyi (tablolar, fonksiyonlar, trigger'lar,
-- pgcrypto eklentisi) siler ve şemayı boş olarak yeniden oluşturur.
-- UYARI: Tüm veriyi siler. Sadece geliştirme ortamında çalıştırın.
-- =====================================================================

DROP SCHEMA IF EXISTS public CASCADE;
CREATE SCHEMA public;
COMMENT ON SCHEMA public IS 'Kişisel Ajanda şeması';
