#!/bin/zsh

# YouTube Playlist Süre Hesaplayıcı - Başlatma Scripti

echo "🎬YouTube Playlist Süre Hesaplayıcı"
echo "======================================"

# Proje dizinine git
cd "$(dirname "$0")"

# Node modülleri kontrolü
if [ ! -d "node_modules" ]; then
    echo "📦 Bağımlılıklar yükleniyor..."
    npm install
fi

# .env.local dosyası kontrolü
if [ ! -f ".env.local" ]; then
    echo "⚠️  .env.local dosyası bulunamadı!"
    echo "   .env.example dosyasından kopyalanıyor..."
    cp .env.example .env.local
    echo ""
    echo "❗ ÖNEMLI: .env.local dosyasını açıp YOUTUBE_API_KEY değerini güncelleyin!"
    echo ""
fi

# Geliştirme sunucusunu başlat
echo "🚀 Uygulama başlatılıyor..."
echo "   Tarayıcınızda http://localhost:3000 adresini açın"
echo ""

npm run dev
