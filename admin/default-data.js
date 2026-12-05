/* Yedek varsayılan veri (data/site.json okunamazsa kullanılır) */
window.KAAFL_DEFAULT = {
  "version": 1,
  "settings": {
    "lang": "tr",
    "themeColor": "#080f1c",
    "favicon": "",
    "adminHash": "ykctvr9w66",
    "imageMaxWidth": 1600,
    "imageQuality": 0.85
  },
  "theme": {
    "background": "#080f1c",
    "surface": "#101d30",
    "surfaceLight": "#172940",
    "accent": "#35aaff",
    "text": "#ffffff",
    "muted": "#aab8ca",
    "border": "#26364b",
    "headingFont": "Arial",
    "bodyFont": "Arial",
    "baseSize": 16,
    "heroSize": 68,
    "sectionTitleSize": 40,
    "customFonts": []
  },
  "header": {
    "logo": "images/logo.png",
    "brandMain": "KAAFL",
    "brandAccent": "İHA",
    "link": "#anasayfa"
  },
  "nav": [
    {
      "label": "Ana Sayfa",
      "href": "#anasayfa"
    },
    {
      "label": "Hakkımızda",
      "href": "#hakkimizda"
    },
    {
      "label": "Projeler",
      "href": "#projeler"
    },
    {
      "label": "Ekibimiz",
      "href": "#ekibimiz"
    },
    {
      "label": "İletişim",
      "href": "#iletisim"
    }
  ],
  "footer": {
    "brandMain": "KAAFL",
    "brandAccent": "İHA",
    "text": "Havacılık, mühendislik ve teknoloji.",
    "copyrightName": "KAAFL İHA Kulübü"
  },
  "pages": [
    {
      "uid": "p-home",
      "file": "index.html",
      "title": "KAAFL İHA | Havacılık ve Teknoloji",
      "description": "KAAFL İHA Kulübü - Havacılık, mühendislik ve teknoloji üzerine çalışmalar yapan öğrenci kulübü.",
      "sections": [
        {
          "uid": "s-hero",
          "type": "hero",
          "id": "anasayfa",
          "eyebrow": "KAAFL İHA KULÜBÜ",
          "title": "Geleceği\n[[Gökyüzünde]]\nTasarlıyoruz.",
          "text": "Havacılık, mühendislik ve teknolojiye ilgi duyan öğrenciler olarak geleceğin insansız hava araçlarını geliştiriyoruz.",
          "buttons": [
            {
              "label": "Projelerimizi Keşfet",
              "href": "#projeler",
              "style": "primary"
            },
            {
              "label": "Bizi Tanıyın",
              "href": "#hakkimizda",
              "style": "secondary"
            }
          ],
          "image": "images/hero.jpg",
          "imageAlt": "KAAFL İHA kulübünün hava aracı çalışması"
        },
        {
          "uid": "s-about",
          "type": "about",
          "id": "hakkimizda",
          "eyebrow": "BİZ KİMİZ?",
          "heading": "Hakkımızda",
          "subtitle": "Teknolojiye meraklı, araştıran, üreten ve geliştiren bir öğrenci topluluğuyuz.",
          "image": "images/team.jpg",
          "imageAlt": "KAAFL İHA kulübü ekibi",
          "imagePos": "left",
          "subheading": "Fikirden Gerçeğe",
          "paragraphs": [
            "KAAFL İHA Kulübü olarak insansız hava araçları, elektronik, yazılım ve mühendislik alanlarında çalışmalar yapmayı hedefliyoruz.",
            "Amacımız teorik bilgilerimizi uygulamaya dönüştürmek, birlikte üretmek ve kendimizi geliştirmek."
          ]
        },
        {
          "uid": "s-projects",
          "type": "cards",
          "id": "projeler",
          "altBg": true,
          "eyebrow": "ÇALIŞMALARIMIZ",
          "heading": "Projelerimiz",
          "subtitle": "Geliştirdiğimiz teknolojiler ve üzerinde çalıştığımız projeler.",
          "cards": [
            {
              "tag": "İHA",
              "title": "Hava Aracı Geliştirme",
              "text": "İnsansız hava aracı tasarımı, elektronik ve kontrol sistemleri.",
              "image": "images/drone.jpg",
              "imageAlt": "İnsansız hava aracı projesi",
              "link": ""
            },
            {
              "tag": "YAZILIM",
              "title": "Uçuş Kontrol Sistemleri",
              "text": "Uçuş kontrolü ve yazılım teknolojileri üzerine çalışmalar.",
              "image": "",
              "imageAlt": "",
              "link": ""
            },
            {
              "tag": "ELEKTRONİK",
              "title": "Elektronik Sistemler",
              "text": "Sensörler, devreler ve elektronik donanımlar.",
              "image": "",
              "imageAlt": "",
              "link": ""
            }
          ]
        },
        {
          "uid": "s-team",
          "type": "team",
          "id": "ekibimiz",
          "eyebrow": "BİRLİKTE ÜRETİYORUZ",
          "heading": "Ekibimiz",
          "subtitle": "Başarılarımızın arkasındaki ekip.",
          "placeholder": "Ekip üyelerimiz ve görev dağılımımız yakında burada!",
          "members": []
        },
        {
          "uid": "s-contact",
          "type": "contact",
          "id": "iletisim",
          "eyebrow": "BİZE ULAŞIN",
          "heading": "Birlikte Üretelim.",
          "text": "KAAFL İHA Kulübü hakkında bilgi almak veya çalışmalarımızı takip etmek için bizimle iletişime geçebilirsiniz.",
          "buttons": []
        }
      ]
    }
  ],
  "_files": [
    "index.html"
  ]
};
