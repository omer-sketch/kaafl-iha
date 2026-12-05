# KAAFL İHA Web Sitesi

Havacılık ve teknoloji öğrenci kulübü web sitesi. GitHub Pages ile yayınlanır.

**Canlı site:** https://omer-sketch.github.io/kaafl-iha/

## Yönetim Paneli (`/admin`)

Siteyi kod yazmadan düzenlemek için:

**https://omer-sketch.github.io/kaafl-iha/admin/**

veya yerel: `admin/index.html`

### Özellikler

- Metinleri, başlıkları, butonları düzenleme
- Navigasyon menüsü ekleme / silme
- Proje kartı ekleme / silme / düzenleme
- Renk teması ve font değiştirme
- Görsel yükleme / değiştirme
- Canlı önizleme
- **ZIP İndir** → güncel siteyi indirip GitHub’a yükleme

### Varsayılan şifre

```
admin123
```

Şifreyi panel içinde **Tema & Font** sekmesinden değiştirebilirsiniz.

### Güncelleme akışı

1. `/admin` paneline girin
2. İstediğiniz alanları düzenleyin
3. **ZIP İndir** butonuna tıklayın
4. İnen `kaafl-iha-guncel.zip` dosyasını açın
5. İçeriği GitHub deposuna yükleyin (veya push edin)
6. Birkaç dakika sonra site güncellenir

> Not: Panel tamamen tarayıcıda çalışır. Değişiklikler kalıcı olması için ZIP’i mutlaka GitHub’a yüklemeniz gerekir.

## Klasör yapısı

```
kaafl-iha/
├── index.html          # Ana sayfa
├── css/style.css       # Stiller
├── js/script.js        # Menü & yıl
├── images/             # Görseller
└── admin/              # Yönetim paneli
    ├── index.html
    ├── admin.css
    └── admin.js
```

## Yerel test

Basit bir HTTP sunucusu ile açın (dosya protokolü CORS yüzünden görselleri engelleyebilir):

```bash
npx serve .
# veya
python -m http.server 8080
```

Sonra http://localhost:8080/admin adresine gidin.
