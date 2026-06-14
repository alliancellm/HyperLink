# HyperLink Ürün Bağlamı

## Neden Bu Proje Var?
Geleneksel URL kısaltıcılar sadece linkleri kısaltır ve basit tıklama sayıları sunar. HyperLink, bu eksikliği gidermek için kullanıcıların trafiği derinlemesine anlamalarına olanak tanır.

## Çözülen Problemler
- **Sınırlı Analitik**: Standart URL kısaltıcılar sadece tıklama sayısı sunar
- **Teknik Bilgi Eksikliği**: Ziyaretçilerin cihaz, tarayıcı ve OS bilgilerine erişim yok
- **Coğrafi Görünürlük**: Trafik kaynaklarının görselleştirilmesi yok
- **Kullanıcı Yönetimi**: Linklerin sahipliği ve yönetimi yok

## Nasıl Çalışır?
1. **Kullanıcı Kaydı**: Supabase Auth ile güvenli kimlik doğrulama
2. **URL Kısaltma**: 6 karakterlik benzersiz kod oluşturma (alphanumeric)
3. **Yönlendirme**: Kısa kod → orijinal URL yönlendirmesi
4. **Veri Toplama**: Her tıklamada:
   - User-Agent parsing (OS, Browser, Device)
   - IP adresi ve ISP bilgisi
   - Coğrafi konum (Ülke, Şehir)
5. **Analitik Dashboard**: Toplanan verilerin görselleştirilmesi

## Kullanıcı Deneyimi Hedefleri
- **Hız**: Milisaniye düzeyinde yönlendirme
- **Güvenlik**: Kullanıcı verilerinin izolasyonu (RLS)
- **Görsellik**: Modern, koyu tema, gradient efektler
- **Anlaşılırlık**: Türkçe arayüz, net metrikler
- **Erişilebilirlik**: Mobil uyumlu, responsive tasarım

## Temel Kullanıcı Akışları
1. **Misafir Kullanıcı**: Ana sayfadan URL kısaltma (kayıtsız)
2. **Kayıtlı Kullanıcı**: 
   - Giriş yap → Dashboard
   - URL kısaltma → Analitik takibi
   - Geçmiş linkleri görüntüleme
3. **Tıklayan Kullanıcı**: Kısa link → Yönlendirme → Analitik kaydı
