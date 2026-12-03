# Kişisel Ajanda

Kişisel Ajanda, web üzerinde çalışan esnek bir ajanda uygulaması. Hazır ve sabit bir yapı vermek yerine listeleri kullanıcının kendisine bırakıyor. Kullanıcı "Okul", "Spor", "Müşteriler" gibi kendi koleksiyonlarını açıyor ve her birine ihtiyacı olan alanları kendisi ekliyor. Okul listesinde ders adı ve teslim tarihi, spor listesinde mesafe ve süre tutulabiliyor. Alan tipleri metin, sayı, tarih, onay kutusu ve seçim ile sınırlı.

Fikir kendi ihtiyacımdan çıktı. Ders, spor ve iş takibini ayrı ayrı uygulamalarda tutuyordum ve hiçbiri tam istediğim alanları vermiyordu.

Ajandadaki her kaydın bir başlığı, durumu, önceliği ve tarihi var. Kayıtlara etiket, alt adım ve hatırlatıcı eklenebiliyor. Arama başlıkta, açıklamada, etiketlerde ve kullanıcının tanımladığı alanların değerlerinde yapılıyor. Koleksiyonlar başka kullanıcılarla okuma ya da yazma izniyle paylaşılabiliyor. Uygulamada admin, editor ve viewer olmak üzere üç rol var.

Projede ağırlığı veritabanına veriyorum. ORM kullanmıyorum, tablolar, kısıtlar, trigger'lar ve procedure'lar elle yazılmış SQL dosyalarında duruyor ve uygulama veritabanına node-postgres ile parametreli sorgular gönderiyor. İş kurallarının çoğu da veritabanında. Durum ve öncelik gibi sınırlı değerler CHECK kısıtıyla korunuyor, bir kayıt değişince güncelleme zamanını ve aktivite günlüğünü trigger'lar dolduruyor, bir görevin bütün alt adımları işaretlenince görev kendiliğinden tamamlanıyor. Şifreler pgcrypto ile hash'lenerek saklanıyor ve giriş kontrolü de bir veritabanı fonksiyonunda yapılıyor.

Veritabanı olarak PostgreSQL 17 kullanıyorum, çünkü gerçek procedure, trigger ve rol/yetki desteği var. Uygulama Next.js ve TypeScript ile, arayüz Tailwind ve shadcn/ui ile yazılıyor. Next.js'i zaten başka projelerde kullandığım için seçtim, o yüzden zamanın çoğunu veritabanı tasarımına ayırabiliyorum.

Notion gibi blok editör, gerçek zamanlı ortak düzenleme ya da sürükle bırak sayfa yapısı bu projenin kapsamında yok. Amaç her şeyi yapan bir uygulama değil, kullanıcının kendi yapısını kurabildiği ve arkasında düzgün tasarlanmış bir veritabanı olan bir ajanda.
