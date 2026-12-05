/**
 * KAAFL İHA - Yönetim Paneli
 * Değişiklikler sadece tarayıcıda tutulur.
 * "ZIP İndir" ile güncel site dosyalarını indirip GitHub'a yükleyebilirsiniz.
 */

(function () {
  "use strict";

  const DEFAULT_PASSWORD = "admin123";
  const STORAGE_KEY = "kaafl_admin_content";
  const PASS_KEY = "kaafl_admin_pass";

  // Varsayılan içerik (mevcut site ile uyumlu)
  const defaultContent = {
    site: {
      title: "KAAFL İHA | Havacılık ve Teknoloji",
      description:
        "KAAFL İHA Kulübü - Havacılık, mühendislik ve teknoloji üzerine çalışmalar yapan öğrenci kulübü.",
      brandName: "KAAFL",
      brandStrong: "İHA",
    },
    nav: [
      { label: "Ana Sayfa", href: "#anasayfa" },
      { label: "Hakkımızda", href: "#hakkimizda" },
      { label: "Projeler", href: "#projeler" },
      { label: "Ekibimiz", href: "#ekibimiz" },
      { label: "İletişim", href: "#iletisim" },
    ],
    hero: {
      eyebrow: "KAAFL İHA KULÜBÜ",
      titleLine1: "Geleceği",
      titleLine2: "Gökyüzünde",
      titleLine3: "Tasarlıyoruz.",
      description:
        "Havacılık, mühendislik ve teknolojiye ilgi duyan öğrenciler olarak geleceğin insansız hava araçlarını geliştiriyoruz.",
      btnPrimaryText: "Projelerimizi Keşfet",
      btnPrimaryLink: "#projeler",
      btnSecondaryText: "Bizi Tanıyın",
      btnSecondaryLink: "#hakkimizda",
      imageAlt: "KAAFL İHA kulübünün hava aracı çalışması",
    },
    about: {
      eyebrow: "BİZ KİMİZ?",
      title: "Hakkımızda",
      subtitle:
        "Teknolojiye meraklı, araştıran, üreten ve geliştiren bir öğrenci topluluğuyuz.",
      heading: "Fikirden Gerçeğe",
      p1: "KAAFL İHA Kulübü olarak insansız hava araçları, elektronik, yazılım ve mühendislik alanlarında çalışmalar yapmayı hedefliyoruz.",
      p2: "Amacımız teorik bilgilerimizi uygulamaya dönüştürmek, birlikte üretmek ve kendimizi geliştirmek.",
      imageAlt: "KAAFL İHA kulübü ekibi",
    },
    projects: {
      eyebrow: "ÇALIŞMALARIMIZ",
      title: "Projelerimiz",
      subtitle:
        "Geliştirdiğimiz teknolojiler ve üzerinde çalıştığımız projeler.",
      items: [
        {
          tag: "İHA",
          title: "Hava Aracı Geliştirme",
          description:
            "İnsansız hava aracı tasarımı, elektronik ve kontrol sistemleri.",
          image: "drone", // images/drone.jpg
          useImage: true,
        },
        {
          tag: "YAZILIM",
          title: "Uçuş Kontrol Sistemleri",
          description:
            "Uçuş kontrolü ve yazılım teknolojileri üzerine çalışmalar.",
          image: null,
          useImage: false,
          placeholder: "02",
        },
        {
          tag: "ELEKTRONİK",
          title: "Elektronik Sistemler",
          description: "Sensörler, devreler ve elektronik donanımlar.",
          image: null,
          useImage: false,
          placeholder: "03",
        },
      ],
    },
    team: {
      eyebrow: "BİRLİKTE ÜRETİYORUZ",
      title: "Ekibimiz",
      subtitle: "Başarılarımızın arkasındaki ekip.",
      placeholder:
        "Ekip üyelerimiz ve görev dağılımımız yakında burada!",
    },
    contact: {
      eyebrow: "BİZE ULAŞIN",
      title: "Birlikte Üretelim.",
      description:
        "KAAFL İHA Kulübü hakkında bilgi almak veya çalışmalarımızı takip etmek için bizimle iletişime geçebilirsiniz.",
    },
    footer: {
      brand: "KAAFL",
      brandStrong: "İHA",
      tagline: "Havacılık, mühendislik ve teknoloji.",
      copyright: "KAAFL İHA Kulübü",
    },
    theme: {
      background: "#080f1c",
      surface: "#101d30",
      surfaceLight: "#172940",
      blue: "#35aaff",
      text: "#ffffff",
      muted: "#aab8ca",
      fontFamily: "Arial, sans-serif",
      googleFontsUrl: "",
    },
  };

  // Yüklenen / değiştirilen görseller (File veya Blob)
  const imageFiles = {
    logo: null,
    hero: null,
    team: null,
    drone: null,
  };

  // Mevcut görsellerin önizleme URL'leri (orijinal dosyalardan)
  const imageUrls = {
    logo: "../images/logo.png",
    hero: "../images/hero.jpg",
    team: "../images/team.jpg",
    drone: "../images/drone.jpg",
  };

  let content = deepClone(defaultContent);

  // ---------- Helpers ----------
  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function getByPath(obj, path) {
    return path.split(".").reduce((o, k) => (o == null ? o : o[k]), obj);
  }

  function setByPath(obj, path, value) {
    const parts = path.split(".");
    let cur = obj;
    for (let i = 0; i < parts.length - 1; i++) {
      if (cur[parts[i]] == null) cur[parts[i]] = {};
      cur = cur[parts[i]];
    }
    cur[parts[parts.length - 1]] = value;
  }

  function toast(msg, isError) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.toggle("error", !!isError);
    el.hidden = false;
    clearTimeout(el._t);
    el._t = setTimeout(() => {
      el.hidden = true;
    }, 3200);
  }

  function escapeHtml(str) {
    if (str == null) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function escapeAttr(str) {
    return escapeHtml(str).replace(/'/g, "&#39;");
  }

  // ---------- Auth ----------
  function getPassword() {
    return localStorage.getItem(PASS_KEY) || DEFAULT_PASSWORD;
  }

  function isLoggedIn() {
    return sessionStorage.getItem("kaafl_logged_in") === "1";
  }

  function setLoggedIn(v) {
    if (v) sessionStorage.setItem("kaafl_logged_in", "1");
    else sessionStorage.removeItem("kaafl_logged_in");
  }

  // ---------- Load / Save content ----------
  function loadContent() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        content = Object.assign(deepClone(defaultContent), parsed);
        // nested merge for safety
        content.nav = parsed.nav || defaultContent.nav;
        content.projects = Object.assign(
          deepClone(defaultContent.projects),
          parsed.projects || {}
        );
        if (parsed.projects && parsed.projects.items) {
          content.projects.items = parsed.projects.items;
        }
        content.theme = Object.assign(
          deepClone(defaultContent.theme),
          parsed.theme || {}
        );
      }
    } catch (e) {
      console.warn("İçerik yüklenemedi, varsayılan kullanılıyor.", e);
      content = deepClone(defaultContent);
    }
  }

  function saveContent() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(content));
    } catch (e) {
      console.warn("Kaydetme hatası", e);
    }
  }

  // ---------- UI Binding ----------
  function bindFields() {
    document.querySelectorAll("[data-field]").forEach((el) => {
      const path = el.getAttribute("data-field");
      const val = getByPath(content, path);
      if (el.type === "color") {
        el.value = val || "#000000";
      } else if (el.tagName === "SELECT") {
        el.value = val || el.options[0].value;
      } else {
        el.value = val != null ? val : "";
      }

      el.addEventListener("input", () => {
        let v = el.value;
        setByPath(content, path, v);
        saveContent();
      });
      el.addEventListener("change", () => {
        setByPath(content, path, el.value);
        saveContent();
      });
    });
  }

  function renderNavList() {
    const list = document.getElementById("navList");
    list.innerHTML = "";
    content.nav.forEach((item, idx) => {
      const card = document.createElement("div");
      card.className = "item-card";
      card.innerHTML = `
        <label>Metin
          <input type="text" data-nav-idx="${idx}" data-nav-key="label" value="${escapeAttr(item.label)}">
        </label>
        <label>Link
          <input type="text" data-nav-idx="${idx}" data-nav-key="href" value="${escapeAttr(item.href)}">
        </label>
        <div class="item-actions">
          <button type="button" class="btn danger small" data-remove-nav="${idx}">Sil</button>
        </div>
      `;
      list.appendChild(card);
    });

    list.querySelectorAll("[data-nav-idx]").forEach((input) => {
      input.addEventListener("input", () => {
        const i = +input.dataset.navIdx;
        const key = input.dataset.navKey;
        content.nav[i][key] = input.value;
        saveContent();
      });
    });

    list.querySelectorAll("[data-remove-nav]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const i = +btn.dataset.removeNav;
        content.nav.splice(i, 1);
        saveContent();
        renderNavList();
      });
    });
  }

  function renderProjectList() {
    const list = document.getElementById("projectList");
    list.innerHTML = "";
    content.projects.items.forEach((item, idx) => {
      const card = document.createElement("div");
      card.className = "item-card project-card-edit";
      card.innerHTML = `
        <label>Etiket (tag)
          <input type="text" data-proj-idx="${idx}" data-proj-key="tag" value="${escapeAttr(item.tag || "")}">
        </label>
        <label>Başlık
          <input type="text" data-proj-idx="${idx}" data-proj-key="title" value="${escapeAttr(item.title || "")}">
        </label>
        <label class="full-row">Açıklama
          <textarea rows="2" data-proj-idx="${idx}" data-proj-key="description">${escapeHtml(item.description || "")}</textarea>
        </label>
        <label>Placeholder No (görsel yoksa)
          <input type="text" data-proj-idx="${idx}" data-proj-key="placeholder" value="${escapeAttr(item.placeholder || "")}">
        </label>
        <label>Görsel kullan
          <select data-proj-idx="${idx}" data-proj-key="useImage">
            <option value="true" ${item.useImage ? "selected" : ""}>Evet (drone.jpg / özel)</option>
            <option value="false" ${!item.useImage ? "selected" : ""}>Hayır (numara göster)</option>
          </select>
        </label>
        <div class="item-actions full-row">
          <button type="button" class="btn danger small" data-remove-proj="${idx}">Projeyi Sil</button>
        </div>
      `;
      list.appendChild(card);
    });

    list.querySelectorAll("[data-proj-idx]").forEach((el) => {
      const handler = () => {
        const i = +el.dataset.projIdx;
        const key = el.dataset.projKey;
        let v = el.value;
        if (key === "useImage") v = v === "true";
        content.projects.items[i][key] = v;
        saveContent();
      };
      el.addEventListener("input", handler);
      el.addEventListener("change", handler);
    });

    list.querySelectorAll("[data-remove-proj]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const i = +btn.dataset.removeProj;
        content.projects.items.splice(i, 1);
        saveContent();
        renderProjectList();
      });
    });
  }

  function setupImagePreviews() {
    Object.keys(imageUrls).forEach((key) => {
      const box = document.getElementById("preview-" + key);
      if (!box) return;
      const img = new Image();
      img.onload = () => {
        box.innerHTML = "";
        box.appendChild(img);
      };
      img.onerror = () => {
        box.innerHTML = "<span>Dosya yok</span>";
      };
      img.src = imageUrls[key];
      img.alt = key;
    });

    document.querySelectorAll("input[data-image]").forEach((input) => {
      input.addEventListener("change", () => {
        const key = input.dataset.image;
        const file = input.files && input.files[0];
        if (!file) return;
        imageFiles[key] = file;
        const url = URL.createObjectURL(file);
        const box = document.getElementById("preview-" + key);
        if (box) {
          box.innerHTML = "";
          const img = document.createElement("img");
          img.src = url;
          img.alt = key;
          box.appendChild(img);
        }
        toast(key + " görseli güncellendi (ZIP ile indirilecek)");
      });
    });
  }

  // ---------- Tabs ----------
  const tabMeta = {
    genel: { title: "Genel Ayarlar", desc: "Site başlığı, açıklama ve marka bilgileri" },
    navigasyon: { title: "Navigasyon", desc: "Üst menü bağlantıları" },
    hero: { title: "Ana Sayfa (Hero)", desc: "Karşılama bölümü metinleri" },
    hakkimizda: { title: "Hakkımızda", desc: "Hakkımızda bölümü içeriği" },
    projeler: { title: "Projeler", desc: "Proje kartları ve başlıklar" },
    ekip: { title: "Ekibimiz", desc: "Ekip bölümü metinleri" },
    iletisim: { title: "İletişim", desc: "İletişim bölümü" },
    footer: { title: "Footer", desc: "Alt bilgi ve telif" },
    gorseller: { title: "Görseller", desc: "Site görsellerini değiştirin" },
    tema: { title: "Tema & Font", desc: "Renkler, yazı tipi ve admin şifresi" },
  };

  function setupTabs() {
    document.querySelectorAll(".nav-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tab = btn.dataset.tab;
        document.querySelectorAll(".nav-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
        const panel = document.getElementById("tab-" + tab);
        if (panel) panel.classList.add("active");
        const meta = tabMeta[tab] || { title: tab, desc: "" };
        document.getElementById("tabTitle").textContent = meta.title;
        document.getElementById("tabDesc").textContent = meta.desc;
      });
    });
  }

  // ---------- HTML / CSS Generator ----------
  function buildNavHtml() {
    return content.nav
      .map(
        (n) =>
          `            <a href="${escapeAttr(n.href)}">${escapeHtml(n.label)}</a>`
      )
      .join("\n");
  }

  function buildProjectsHtml() {
    return content.projects.items
      .map((p, i) => {
        if (p.useImage) {
          // İlk proje drone.jpg kullanır; sonrakiler de drone veya placeholder
          const imgSrc =
            i === 0 || p.image === "drone"
              ? "images/drone.jpg"
              : p.image
              ? `images/${p.image}`
              : "images/drone.jpg";
          return `
                <article class="project-card">

                    <img src="${imgSrc}"
                         alt="${escapeAttr(p.title)}"
                         onerror="this.style.display='none'">

                    <div class="project-info">

                        <span>${escapeHtml(p.tag)}</span>

                        <h3>${escapeHtml(p.title)}</h3>

                        <p>
                            ${escapeHtml(p.description)}
                        </p>

                    </div>

                </article>`;
        }
        const num = p.placeholder || String(i + 1).padStart(2, "0");
        return `
                <article class="project-card">

                    <div class="project-placeholder">
                        <span>${escapeHtml(num)}</span>
                    </div>

                    <div class="project-info">

                        <span>${escapeHtml(p.tag)}</span>

                        <h3>${escapeHtml(p.title)}</h3>

                        <p>
                            ${escapeHtml(p.description)}
                        </p>

                    </div>

                </article>`;
      })
      .join("\n\n");
  }

  function buildIndexHtml() {
    const t = content.theme;
    const fontLink = t.googleFontsUrl
      ? `\n    <link rel="stylesheet" href="${escapeAttr(t.googleFontsUrl)}">`
      : "";

    return `<!DOCTYPE html>
<html lang="tr">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">

    <meta name="description" content="${escapeAttr(content.site.description)}">

    <meta name="theme-color" content="${escapeAttr(t.background)}">

    <title>${escapeHtml(content.site.title)}</title>
${fontLink}
    <link rel="stylesheet" href="css/style.css">
</head>

<body>

    <!-- NAVIGATION -->

    <header class="header">

        <a href="#anasayfa" class="brand">
            <img src="images/logo.png" alt="KAAFL İHA logosu"
                 onerror="this.style.display='none'">

            <span>${escapeHtml(content.site.brandName)} <strong>${escapeHtml(content.site.brandStrong)}</strong></span>
        </a>

        <button class="menu-toggle"
                id="menuToggle"
                aria-label="Menüyü aç veya kapat"
                aria-expanded="false">
            ☰
        </button>

        <nav class="navigation" id="navigation">

${buildNavHtml()}

        </nav>

    </header>


    <!-- HERO -->

    <main>

        <section class="hero" id="anasayfa">

            <div class="hero-content">

                <span class="eyebrow">
                    ${escapeHtml(content.hero.eyebrow)}
                </span>

                <h1>
                    ${escapeHtml(content.hero.titleLine1)}<br>
                    <span>${escapeHtml(content.hero.titleLine2)}</span><br>
                    ${escapeHtml(content.hero.titleLine3)}
                </h1>

                <p>
                    ${escapeHtml(content.hero.description)}
                </p>

                <div class="hero-buttons">

                    <a href="${escapeAttr(content.hero.btnPrimaryLink)}" class="button primary">
                        ${escapeHtml(content.hero.btnPrimaryText)}
                    </a>

                    <a href="${escapeAttr(content.hero.btnSecondaryLink)}" class="button secondary">
                        ${escapeHtml(content.hero.btnSecondaryText)}
                    </a>

                </div>

            </div>

            <div class="hero-image">
                <img src="images/hero.jpg"
                     alt="${escapeAttr(content.hero.imageAlt)}"
                     onerror="this.style.display='none'">
            </div>

        </section>


        <!-- ABOUT -->

        <section class="section" id="hakkimizda">

            <div class="section-heading">

                <span class="eyebrow">${escapeHtml(content.about.eyebrow)}</span>

                <h2>${escapeHtml(content.about.title)}</h2>

                <p>
                    ${escapeHtml(content.about.subtitle)}
                </p>

            </div>

            <div class="about-content">

                <div class="about-image">
                    <img src="images/team.jpg"
                         alt="${escapeAttr(content.about.imageAlt)}"
                         onerror="this.style.display='none'">
                </div>

                <div class="about-text">

                    <h3>${escapeHtml(content.about.heading)}</h3>

                    <p>
                        ${escapeHtml(content.about.p1)}
                    </p>

                    <p>
                        ${escapeHtml(content.about.p2)}
                    </p>

                </div>

            </div>

        </section>


        <!-- PROJECTS -->

        <section class="section projects" id="projeler">

            <div class="section-heading">

                <span class="eyebrow">${escapeHtml(content.projects.eyebrow)}</span>

                <h2>${escapeHtml(content.projects.title)}</h2>

                <p>
                    ${escapeHtml(content.projects.subtitle)}
                </p>

            </div>

            <div class="project-grid">
${buildProjectsHtml()}
            </div>

        </section>


        <!-- TEAM -->

        <section class="section" id="ekibimiz">

            <div class="section-heading">

                <span class="eyebrow">${escapeHtml(content.team.eyebrow)}</span>

                <h2>${escapeHtml(content.team.title)}</h2>

                <p>
                    ${escapeHtml(content.team.subtitle)}
                </p>

            </div>

            <div class="team-placeholder">

                <p>
                    ${escapeHtml(content.team.placeholder)}
                </p>

            </div>

        </section>


        <!-- CONTACT -->

        <section class="section contact" id="iletisim">

            <span class="eyebrow">${escapeHtml(content.contact.eyebrow)}</span>

            <h2>${escapeHtml(content.contact.title)}</h2>

            <p>
                ${escapeHtml(content.contact.description)}
            </p>

            <!-- Gerçek iletişim adresi daha sonra eklenecek -->

        </section>

    </main>


    <!-- FOOTER -->

    <footer class="footer">

        <div class="footer-brand">
            ${escapeHtml(content.footer.brand)} <strong>${escapeHtml(content.footer.brandStrong)}</strong>
        </div>

        <p>
            ${escapeHtml(content.footer.tagline)}
        </p>

        <p class="copyright">
            © <span id="year"></span> ${escapeHtml(content.footer.copyright)}
        </p>

    </footer>


    <script src="js/script.js"><\/script>

</body>
</html>
`;
  }

  function buildStyleCss(originalCss) {
    const t = content.theme;
    // :root bloğunu değiştir
    let css = originalCss.replace(
      /:root\s*\{[^}]*\}/,
      `:root {
    --background: ${t.background};
    --surface: ${t.surface};
    --surface-light: ${t.surfaceLight};
    --blue: ${t.blue};
    --text: ${t.text};
    --muted: ${t.muted};
}`
    );

    // font-family
    css = css.replace(
      /font-family:\s*[^;]+;/,
      `font-family: ${t.fontFamily};`
    );

    return css;
  }

  // Orijinal CSS'i fetch et (admin aynı origin'de)
  let cachedOriginalCss = null;

  async function getOriginalCss() {
    if (cachedOriginalCss) return cachedOriginalCss;
    try {
      const res = await fetch("../css/style.css");
      cachedOriginalCss = await res.text();
      return cachedOriginalCss;
    } catch (e) {
      console.warn("CSS yüklenemedi, minimal CSS üretilecek");
      return null;
    }
  }

  async function getOriginalJs() {
    try {
      const res = await fetch("../js/script.js");
      return await res.text();
    } catch {
      return `document.addEventListener("DOMContentLoaded",()=>{const y=document.getElementById("year");if(y)y.textContent=new Date().getFullYear();const t=document.getElementById("menuToggle"),n=document.getElementById("navigation");if(t&&n){t.addEventListener("click",()=>{const o=n.classList.toggle("active");t.setAttribute("aria-expanded",o);t.textContent=o?"✕":"☰";});n.querySelectorAll("a").forEach(a=>a.addEventListener("click",()=>{n.classList.remove("active");t.setAttribute("aria-expanded","false");t.textContent="☰";}));}});`;
    }
  }

  async function fetchImageBlob(path) {
    try {
      const res = await fetch(path);
      if (!res.ok) return null;
      return await res.blob();
    } catch {
      return null;
    }
  }

  // ---------- Export ZIP ----------
  async function exportZip() {
    toast("ZIP hazırlanıyor…");
    const zip = new JSZip();
    const root = zip.folder("kaafl-iha");

    // HTML
    root.file("index.html", buildIndexHtml());

    // CSS
    const origCss = await getOriginalCss();
    const css = origCss
      ? buildStyleCss(origCss)
      : `/* fallback */\n:root{--background:${content.theme.background};--surface:${content.theme.surface};--surface-light:${content.theme.surfaceLight};--blue:${content.theme.blue};--text:${content.theme.text};--muted:${content.theme.muted};}body{font-family:${content.theme.fontFamily};background:var(--background);color:var(--text);}`;
    root.folder("css").file("style.css", css);

    // JS
    const js = await getOriginalJs();
    root.folder("js").file("script.js", js);

    // Images
    const imgFolder = root.folder("images");
    const imageMap = {
      logo: { path: "../images/logo.png", name: "logo.png" },
      hero: { path: "../images/hero.jpg", name: "hero.jpg" },
      team: { path: "../images/team.jpg", name: "team.jpg" },
      drone: { path: "../images/drone.jpg", name: "drone.jpg" },
    };

    for (const [key, meta] of Object.entries(imageMap)) {
      let blob = imageFiles[key];
      if (!blob) {
        blob = await fetchImageBlob(meta.path);
      }
      if (blob) {
        imgFolder.file(meta.name, blob);
      }
    }

    // Admin klasörünü de dahil et (güncel panelle birlikte)
    try {
      const adminHtml = await (await fetch("index.html")).text();
      const adminCss = await (await fetch("admin.css")).text();
      const adminJs = await (await fetch("admin.js")).text();
      const adminFolder = root.folder("admin");
      adminFolder.file("index.html", adminHtml);
      adminFolder.file("admin.css", adminCss);
      adminFolder.file("admin.js", adminJs);
    } catch (e) {
      console.warn("Admin dosyaları ZIP'e eklenemedi", e);
    }

    // README
    root.file(
      "README.md",
      `# KAAFL İHA Web Sitesi

Bu site GitHub Pages ile yayınlanır.

## Yönetim Paneli

Siteye \`/admin\` ekleyerek yönetim paneline girin:
https://omer-sketch.github.io/kaafl-iha/admin/

Varsayılan şifre: \`admin123\` (panelden değiştirilebilir)

### Nasıl güncellenir?

1. Panelden metin, renk, görsel düzenleyin
2. **ZIP İndir** butonuna tıklayın
3. İnen klasörü GitHub deposuna yükleyin / push edin

Admin paneli tarayıcıda çalışır; değişiklikler kalıcı olması için ZIP'i GitHub'a yüklemeniz gerekir.
`
    );

    const blob = await zip.generateAsync({ type: "blob" });
    saveAs(blob, "kaafl-iha-guncel.zip");
    toast("ZIP indirildi! GitHub'a yükleyebilirsiniz.");
  }

  // ---------- Preview ----------
  async function showPreview() {
    const html = buildIndexHtml();
    // CSS'i inline gömerek önizleme
    const origCss = await getOriginalCss();
    const css = origCss ? buildStyleCss(origCss) : "";
    const full = html
      .replace(
        '<link rel="stylesheet" href="css/style.css">',
        `<style>${css}</style>`
      )
      .replace(
        /src="images\//g,
        'src="../images/'
      )
      .replace(
        '<script src="js/script.js"><\/script>',
        `<script>${await getOriginalJs()}<\/script>`
      );

    const modal = document.getElementById("previewModal");
    const frame = document.getElementById("previewFrame");
    frame.srcdoc = full;
    modal.hidden = false;
  }

  // ---------- Init ----------
  function initApp() {
    loadContent();
    bindFields();
    renderNavList();
    renderProjectList();
    setupImagePreviews();
    setupTabs();

    document.getElementById("btnAddNav").addEventListener("click", () => {
      content.nav.push({ label: "Yeni", href: "#yeni" });
      saveContent();
      renderNavList();
    });

    document.getElementById("btnAddProject").addEventListener("click", () => {
      const n = content.projects.items.length + 1;
      content.projects.items.push({
        tag: "YENİ",
        title: "Yeni Proje",
        description: "Açıklama yazın.",
        useImage: false,
        placeholder: String(n).padStart(2, "0"),
      });
      saveContent();
      renderProjectList();
    });

    document.getElementById("btnExport").addEventListener("click", () => {
      exportZip().catch((e) => {
        console.error(e);
        toast("ZIP oluşturulamadı: " + e.message, true);
      });
    });

    document.getElementById("btnPreview").addEventListener("click", () => {
      showPreview().catch((e) => toast("Önizleme hatası", true));
    });

    document.getElementById("btnLogout").addEventListener("click", () => {
      setLoggedIn(false);
      location.reload();
    });

    document.getElementById("btnChangePassword").addEventListener("click", () => {
      const np = document.getElementById("newPassword").value.trim();
      if (np.length < 4) {
        toast("Şifre en az 4 karakter olmalı", true);
        return;
      }
      localStorage.setItem(PASS_KEY, np);
      document.getElementById("newPassword").value = "";
      toast("Şifre güncellendi");
    });

    // Modal close
    document.querySelectorAll("[data-close]").forEach((el) => {
      el.addEventListener("click", () => {
        document.getElementById("previewModal").hidden = true;
        document.getElementById("previewFrame").srcdoc = "";
      });
    });
  }

  // Login flow
  document.getElementById("loginForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const pass = document.getElementById("password").value;
    if (pass === getPassword()) {
      setLoggedIn(true);
      document.getElementById("loginScreen").hidden = true;
      document.getElementById("adminApp").hidden = false;
      initApp();
    } else {
      toast("Hatalı şifre", true);
    }
  });

  // Auto login if session
  if (isLoggedIn()) {
    document.getElementById("loginScreen").hidden = true;
    document.getElementById("adminApp").hidden = false;
    initApp();
  }
})();
