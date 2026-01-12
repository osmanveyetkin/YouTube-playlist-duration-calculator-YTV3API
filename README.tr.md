# YouTube Playlist Süre Hesaplayıcı

[![YouTube Data API v3](https://img.shields.io/badge/YouTube-Data_API_v3-red?style=flat-square&logo=youtube)](https://developers.google.com/youtube/v3)
[![Next.js](https://img.shields.io/badge/Next.js-15-black?style=flat-square&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square)](https://opensource.org/licenses/MIT)

> **[Click for English README](README.md)**

YouTube oynatma listelerinin toplam süresini hesaplayan ve detaylı video istatistikleri sunan web uygulaması.

![Uygulama Ekran Görüntüsü](screenshots/demo.png)

![Video Tablosu](screenshots/video-table.png)

## Özellikler

- **Toplam Süre Hesaplama** - Herhangi bir YouTube playlistinin toplam izleme süresini hesaplar
- **Aralık Seçimi** - Belirli video aralıklarını seçebilme (örn. 5-20 arası videolar)
- **Hızlı Filtreler** - "Tümü", "İlk 10", "Son 10" tek tıklama butonları
- **Detaylı İstatistikler** - Ortalama süre, en uzun/kısa video, yüzdelik dağılım
- **Dışa Aktarma** - CSV olarak indir veya sonuçları panoya kopyala
- **Paylaşılabilir Linkler** - URL parametreleri ile sonuçları paylaş
- **Modern Koyu Tema** - Glassmorphism tasarım
- **Akıllı Önbellek** - API çağrılarını minimize eden 10 dakikalık cache

## Hızlı Başlangıç

### Gereksinimler

- [Node.js](https://nodejs.org/) 18.x veya üstü
- YouTube Data API v3 anahtarı (ücretsiz)

### Kurulum

1. **Repoyu klonlayın**
   ```bash
   git clone https://github.com/osmanveyetkin/YouTube-playlist-duration-calculator-YTV3API.git
   cd YouTube-playlist-duration-calculator-YTV3API
   ```

2. **Bağımlılıkları yükleyin**
   ```bash
   npm install
   ```

3. **API anahtarınızı ayarlayın** (aşağıdaki [API Anahtarı Alma](#youtube-api-anahtarı-nasıl-alınır) bölümüne bakın)
   ```bash
   cp .env.example .env.local
   # .env.local dosyasını açıp API anahtarınızı ekleyin
   ```

4. **Geliştirme sunucusunu başlatın**
   ```bash
   npm run dev
   ```

5. **Tarayıcıda açın**: [http://localhost:3000](http://localhost:3000)

## YouTube API Anahtarı Nasıl Alınır?

### Adım 1: Google Cloud Console'a Giriş
[console.cloud.google.com](https://console.cloud.google.com) adresine gidin ve Google hesabınızla giriş yapın.

### Adım 2: Yeni Proje Oluşturma
1. Üstte **"Proje seç"** butonuna tıklayın
2. **"Yeni Proje"** butonuna tıklayın
3. Proje adı girin (örn. `youtube-playlist-calculator`)
4. **"Oluştur"** butonuna tıklayın

### Adım 3: YouTube Data API v3'ü Etkinleştirme
1. Sol menüden **"API'ler ve Hizmetler"** → **"Kitaplık"** seçin
2. Arama kutusuna **"YouTube Data API v3"** yazın
3. Çıkan sonuca tıklayın, ardından **"Etkinleştir"** butonuna tıklayın

### Adım 4: API Anahtarı Oluşturma
1. **"API'ler ve Hizmetler"** → **"Kimlik bilgileri"** seçin
2. **"+ KİMLİK BİLGİLERİ OLUŞTUR"** → **"API Anahtarı"** seçin
3. Oluşturulan API anahtarını kopyalayın

### Adım 5: Projeye Ekleme
Proje kök dizininde `.env.local` dosyası oluşturun:
```env
YOUTUBE_API_KEY=buraya_api_anahtarinizi_yapistirin
```

> **Önemli:** API anahtarınızı asla Git'e commit etmeyin. `.env.local` dosyası zaten `.gitignore`'da.

### API Kota Bilgisi
- Ücretsiz kota: Günde 10.000 birim
- Ortalama playlist hesaplaması: 100-200 birim
- Tahmini günlük kullanım: 50+ playlist hesaplaması

## Kullanım

1. YouTube playlist URL'si veya ID'si girin:
   - Tam URL: `https://www.youtube.com/playlist?list=PL...`
   - Veya sadece ID: `PLrAXtmErZgOeiKm4sgNOknGvNjby9efdf`

2. İsteğe bağlı olarak aralık seçin (örn. 5-20)

3. **"Hesapla"** butonuna tıklayın

4. Sonuçları görüntüleyin, CSV olarak indirin veya linki paylaşın

## Teknik Detaylar

### API Stratejisi
- Sayfalama ile `playlistItems.list` kullanımı (sayfa başına 50 öğe)
- `videos.list` için video ID'lerini gruplama (istek başına 50 ID)
- 10 dakikalık bellek içi önbellekleme

### Desteklenen URL Formatları
- `https://www.youtube.com/playlist?list=PL...`
- `https://youtube.com/playlist?list=PL...`
- `https://www.youtube.com/watch?v=xxx&list=PL...`
- Doğrudan playlist ID'leri: `PL...`, `UU...`, `FL...`

### Hata Yönetimi
- Private/silinen videolar "Kullanılamıyor" olarak işaretlenir
- Geçersiz playlistler için açık hata mesajları
- Kota aşımı bildirimleri

## Proje Yapısı

```
src/
├── app/
│   ├── api/playlist/route.ts   # API endpoint
│   ├── globals.css              # Stiller
│   ├── layout.tsx               # Layout
│   └── page.tsx                 # Ana sayfa
└── lib/
    ├── types.ts                 # TypeScript tipleri
    └── youtube.ts               # YouTube API yardımcı fonksiyonları
```

## Katkıda Bulunma

1. Repoyu forklayın
2. Feature branch oluşturun (`git checkout -b feature/harika-ozellik`)
3. Değişikliklerinizi commit edin (`git commit -m 'Harika özellik eklendi'`)
4. Branch'i pushlayın (`git push origin feature/harika-ozellik`)
5. Pull Request açın

## Lisans

MIT Lisansı - detaylar için [LICENSE](LICENSE) dosyasına bakın.

## Geliştirme Araçları

Bu proje [Antigravity](https://deepmind.google/) AI kodlama asistanı yardımıyla geliştirilmiştir.

---

[Osman Yetkin](https://github.com/osmanveyetkin) tarafından yapıldı
