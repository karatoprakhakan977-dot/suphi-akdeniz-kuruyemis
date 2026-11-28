# Suphi Akdeniz Kuruyemiş

Kuruyemiş ve kuru meyve markası için hazırlanmış, Türkçe ve duyarlı tek sayfalı vitrin sitesi.

## Çalıştırma


`index.html` dosyasını tarayıcıda açın. Proje Node.js veya paket kurulumu gerektirmez.

## İçerik

- Ürün kategorisi filtreleri
- Supabase üzerinden herkese açık ürün fiyatları
- Yönetici hesabıyla korunan fiyat düzenleme paneli (`admin.html`)
- Mobil gezinme menüsü
- Ürün seçkisi ve marka hikayesi bölümleri
- Mobil ve masaüstü ekranlara uyumlu düzen

Ana görselde Suphi Akdeniz Kuruyemiş mağazasının fotoğrafı, ürün kartlarında ise eklenen ürün fotoğrafları `assets/` klasöründen yüklenir; kalan ürün fotoğrafları şu an tasarım örneği amacıyla harici görsel adreslerinden yüklenir. Yayına almadan önce kalan görselleri markanın gerçek ürün fotoğraflarıyla değiştirmek ve adres ya da sosyal medya gibi diğer işletme bilgilerini eklemek gerekir. WhatsApp sipariş hattı `app.js` içinde yapılandırılmıştır

## Ortak fiyat listesi kurulumu

Fiyatların tüm ziyaretçilere yansıması için bir Supabase projesi gerekir. Site paket veya derleme adımı kullanmaz; Supabase'e doğrudan HTTPS istekleri gönderir.

1. Supabase'de bir proje oluşturun.
2. **SQL Editor** bölümünde `supabase-setup.sql` içeriğini çalıştırın. Bu işlem mevcut on iki ürün için fiyat kayıtlarını oluşturur; fiyatlar başlangıçta boş bırakılır.
3. Supabase **Authentication** bölümünde yönetici hesabı oluşturun. Ardından SQL dosyasının sonundaki yönetici rolü sorgusundaki `yonetici@example.com` değerini bu hesabın e-postasıyla değiştirip sorguyu çalıştırın. Rol değişikliğinden sonra varsa eski oturumu kapatıp yeniden giriş yapın.
4. Supabase proje URL'sini ve **anon/public key** değerini `supabase-config.js` içindeki `url` ve `anonKey` alanlarına yazın.
5. Site dosyalarını mevcut HTTPS web barındırıcınıza yükleyin. `admin.html` adresini açıp yönetici hesabıyla giriş yapın; fiyatı ve satış birimini kaydedin.
6. Supabase **Authentication → URL Configuration** bölümünde `admin.html` sayfasının HTTPS adresini **Redirect URLs** listesine ekleyin. Yönetici giriş ekranındaki **Şifremi unuttum** bağlantısı, sıfırlama e-postasını bu sayfaya yönlendirir.

`admin.html` bağlantısı yönetici sayfasıdır; giriş ve veritabanı Row Level Security kuralları yazma yetkisini kısıtlar. `anon/public` anahtarı tarayıcıda kullanılmak üzere tasarlanmıştır; **service_role** anahtarını hiçbir site dosyasına koymayın. Fiyat birimi `kg`, `500 g` veya `adet` gibi girilebilir. Her ürün kaydı için boş fiyat, ziyaretçilere fiyat yerine iletişim notu gösterir.

Mevcut Supabase projesine yeni eklenen ürünler için fiyat kaydı oluşturmak üzere güncel `supabase-setup.sql` dosyasını SQL Editor'de yeniden çalıştırın. Dosya, eski kuru kayısı fiyat kaydını varsa kuru kahveye, paylaşmalık fiyat kaydını da varsa kuru meyve çeşitlerine taşır.

Fiyatlar Supabase'de saklanır; ziyaretçiler yenilediğinde veya sayfaya geri döndüğünde son kaydedilen değerleri görür. Site dosyaları `file://` yerine HTTPS üzerinden sunulmalıdır ki tarayıcı Supabase bağlantısını güvenli şekilde kurabilsin