/* =========================================================
   KAAFL İHA - Site üretici (panel ile Node aynı dosyayı kullanır)
   data/site.json  ->  index.html + sayfalar + css/custom.css
========================================================= */
(function (root) {
    'use strict';

    /* ---------- Sabitler ---------- */

    const DEFAULT_THEME = {
        background: '#080f1c',
        surface: '#101d30',
        surfaceLight: '#172940',
        accent: '#35aaff',
        text: '#ffffff',
        muted: '#aab8ca',
        border: '#26364b',
        headingFont: 'Arial',
        bodyFont: 'Arial',
        baseSize: 16,
        heroSize: 68,
        sectionTitleSize: 40,
        customFonts: []
    };

    const BUILTIN_FONTS = {
        'Arial': 'Arial, sans-serif',
        'Verdana': 'Verdana, Geneva, sans-serif',
        'Tahoma': 'Tahoma, Geneva, sans-serif',
        'Trebuchet MS': '"Trebuchet MS", sans-serif',
        'Georgia': 'Georgia, serif',
        'Times New Roman': '"Times New Roman", Times, serif',
        'Courier New': '"Courier New", monospace'
    };

    const GOOGLE_FONTS = {
        'Inter': 'sans-serif', 'Poppins': 'sans-serif', 'Montserrat': 'sans-serif',
        'Roboto': 'sans-serif', 'Open Sans': 'sans-serif', 'Lato': 'sans-serif',
        'Nunito': 'sans-serif', 'Raleway': 'sans-serif', 'Oswald': 'sans-serif',
        'Rajdhani': 'sans-serif', 'Orbitron': 'sans-serif', 'Exo 2': 'sans-serif',
        'Space Grotesk': 'sans-serif', 'Barlow': 'sans-serif', 'Ubuntu': 'sans-serif',
        'Playfair Display': 'serif', 'Merriweather': 'serif'
    };

    /* ---------- Yardımcılar ---------- */

    const TR = { 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u', 'Ç': 'c', 'Ğ': 'g', 'İ': 'i', 'I': 'i', 'Ö': 'o', 'Ş': 's', 'Ü': 'u' };

    function slugify(text) {
        return String(text || '')
            .replace(/[çğıöşüÇĞİIÖŞÜ]/g, c => TR[c])
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '');
    }

    function esc(value) {
        return String(value == null ? '' : value)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    function safeUrl(url) {
        url = String(url || '').trim();
        return /^\s*(javascript|data|vbscript):/i.test(url) ? '#' : url;
    }

    /* **kalın**  [metin](bağlantı)  satır sonu */
    function inline(text) {
        return esc(text)
            .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
            .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, label, url) => {
                url = safeUrl(url.replace(/&amp;/g, '&'));
                return '<a href="' + esc(url) + '"' + extAttrs(url) + '>' + label + '</a>';
            })
            .replace(/\r?\n/g, '<br>');
    }

    /* Hero başlığı: satırlar <br>, [[vurgu]] renkli */
    function titleMarkup(text) {
        return String(text || '').split(/\r?\n/).map(line =>
            esc(line).replace(/\[\[(.+?)\]\]/g, '<span>$1</span>')
        ).join('<br>');
    }

    function extAttrs(href) {
        return /^https?:\/\//i.test(href) ? ' target="_blank" rel="noopener"' : '';
    }

    function fixHref(href, isHome) {
        href = safeUrl(href);
        return (!isHome && href.charAt(0) === '#') ? 'index.html' + href : href;
    }

    function hash(pw) { // basit şifre kapısı (cyrb53)
        const s = 'kaafl|' + pw;
        let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
        for (let i = 0; i < s.length; i++) {
            const ch = s.charCodeAt(i);
            h1 = Math.imul(h1 ^ ch, 2654435761);
            h2 = Math.imul(h2 ^ ch, 1597334677);
        }
        h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
        h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
        return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
    }

    function hex2rgb(h) {
        h = String(h || '').trim();
        if (/^#[0-9a-f]{3}$/i.test(h)) h = '#' + h.slice(1).split('').map(c => c + c).join('');
        if (!/^#[0-9a-f]{6}$/i.test(h)) return [0, 0, 0];
        return [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16));
    }
    function rgb2hex(a) { return '#' + a.map(v => ('0' + Math.max(0, Math.min(255, v)).toString(16)).slice(-2)).join(''); }
    function mix(a, b, w) {
        const A = hex2rgb(a), B = hex2rgb(b);
        return rgb2hex(A.map((v, i) => Math.round(v + (B[i] - v) * w)));
    }
    function safeColor(c) { return /^#[0-9a-f]{3,8}$/i.test(String(c || '').trim()) ? String(c).trim() : ''; }
    const norm = v => String(v == null ? '' : v).toLowerCase();

    function themeOf(data) {
        const t = Object.assign({}, DEFAULT_THEME, data.theme || {});
        if (!Array.isArray(t.customFonts)) t.customFonts = [];
        return t;
    }

    function fontStack(theme, name) {
        if (!name) return '';
        const custom = (theme.customFonts || []).find(f => f.name === name);
        if (custom) return '"' + name + '", Arial, sans-serif';
        if (BUILTIN_FONTS[name]) return BUILTIN_FONTS[name];
        if (GOOGLE_FONTS[name]) return '"' + name + '", ' + (GOOGLE_FONTS[name] === 'serif' ? 'Georgia, serif' : 'Arial, sans-serif');
        return '"' + name + '", Arial, sans-serif';
    }

    function usedFonts(data) {
        const t = themeOf(data);
        const set = new Set([t.headingFont, t.bodyFont]);
        (data.pages || []).forEach(p => (p.sections || []).forEach(s => { if (s.font) set.add(s.font); }));
        return Array.from(set).filter(n => GOOGLE_FONTS[n]);
    }

    function fontLinks(data) {
        const names = usedFonts(data);
        if (!names.length) return '';
        const fam = names.map(n => 'family=' + n.replace(/ /g, '+') + ':wght@400;700').join('&');
        return '    <link rel="preconnect" href="https://fonts.googleapis.com">\n' +
               '    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n' +
               '    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?' + fam + '&display=swap">\n';
    }

    const sfClass = uid => 'sf-' + String(uid || '').replace(/[^a-zA-Z0-9_-]/g, '');

    /* ---------- CSS (tema) ---------- */

    function generateCss(data, prefix) {
        prefix = prefix == null ? '../' : prefix;
        const t = themeOf(data), D = DEFAULT_THEME;
        const out = ['/* KAAFL İHA - Tema dosyası.\n   Bu dosyayı /admin paneli üretir; elle değiştirmeyin. */'];

        (t.customFonts || []).forEach(f => {
            out.push('@font-face { font-family: "' + f.name + '"; src: url("' + prefix + f.file + '"); font-display: swap; }');
        });

        const varMap = { background: '--background', surface: '--surface', surfaceLight: '--surface-light', accent: '--blue', text: '--text', muted: '--muted' };
        const vars = Object.keys(varMap).filter(k => norm(t[k]) !== norm(D[k])).map(k => varMap[k] + ': ' + t[k] + ';');
        if (vars.length) out.push(':root { ' + vars.join(' ') + ' }');

        if (['background', 'surface', 'accent', 'border'].some(k => norm(t[k]) !== norm(D[k]))) {
            const bg = t.background, [r, g, b] = hex2rgb(bg);
            out.push([
                '.header { background: rgba(' + r + ', ' + g + ', ' + b + ', 0.95); border-bottom-color: ' + t.border + '; }',
                '.hero { background: radial-gradient(circle at 80% 40%, ' + mix(bg, t.accent, 0.3) + ' 0%, transparent 45%); }',
                '.projects { background: ' + mix(bg, t.surface, 0.5) + '; }',
                '.project-card { border-color: ' + t.border + '; }',
                '.contact { background: linear-gradient(135deg, ' + mix(bg, t.accent, 0.15) + ', ' + bg + '); }',
                '.footer { background: ' + mix(bg, '#000000', 0.4) + '; border-top-color: ' + t.border + '; }',
                '@media (max-width: 850px) { .navigation { background: ' + t.surface + '; } .navigation a { border-bottom-color: ' + t.border + '; } }'
            ].join('\n'));
        }

        if (t.bodyFont !== D.bodyFont) out.push('body { font-family: ' + fontStack(t, t.bodyFont) + '; }');
        if (t.headingFont !== D.headingFont) out.push('h1, h2, h3, .brand, .footer-brand { font-family: ' + fontStack(t, t.headingFont) + '; }');
        if (Number(t.baseSize) !== D.baseSize) out.push('body { font-size: ' + Number(t.baseSize) + 'px; }');
        if (Number(t.heroSize) !== D.heroSize) out.push('.hero-content h1 { font-size: clamp(42px, 5vw, ' + Number(t.heroSize) + 'px); }');
        if (Number(t.sectionTitleSize) !== D.sectionTitleSize) {
            out.push('.section-heading h2 { font-size: ' + Number(t.sectionTitleSize) + 'px; }\n.contact h2 { font-size: ' + (Number(t.sectionTitleSize) + 2) + 'px; }');
        }

        // Bölüm bazlı font
        (data.pages || []).forEach(p => (p.sections || []).forEach(s => {
            if (!s.font) return;
            const c = '.' + sfClass(s.uid), f = fontStack(t, s.font);
            out.push(c + ', ' + c + ' h1, ' + c + ' h2, ' + c + ' h3, ' + c + ' p, ' + c + ' span, ' + c + ' a { font-family: ' + f + '; }');
        }));

        return out.join('\n\n') + '\n';
    }

    /* ---------- HTML parçaları ---------- */

    function imgTag(src, alt) {
        return '<img src="' + esc(src) + '" alt="' + esc(alt) + '" onerror="this.style.display=\'none\'">';
    }

    function buttons(list, cls, isHome) {
        const items = (list || []).filter(b => b && b.label).map(b => {
            const href = fixHref(b.href || '#', isHome);
            return '<a href="' + esc(href) + '" class="button ' + (b.style === 'secondary' ? 'secondary' : 'primary') + '"' + extAttrs(href) + '>' + esc(b.label) + '</a>';
        });
        return items.length ? '<div class="' + cls + '">\n' + items.join('\n') + '\n</div>' : '';
    }

    function heading(s, tag) {
        const parts = [];
        if (s.eyebrow) parts.push('<span class="eyebrow">' + esc(s.eyebrow) + '</span>');
        if (s.heading) parts.push('<h2>' + esc(s.heading) + '</h2>');
        if (s.subtitle) parts.push('<p>' + inline(s.subtitle) + '</p>');
        return parts.length ? '<div class="section-heading">\n' + parts.join('\n') + '\n</div>' : '';
    }

    function open(s, cls, opts, extra) {
        const classes = [cls, extra, s.font ? sfClass(s.uid) : ''].filter(Boolean).join(' ');
        const a = [];
        if (classes) a.push('class="' + classes + '"');
        if (s.id) a.push('id="' + esc(slugify(s.id) || s.id) + '"');
        const bg = safeColor(s.bg);
        if (bg) a.push('style="background: ' + bg + ';"');
        if (opts.preview) a.push('data-uid="' + esc(s.uid) + '"');
        return '<section ' + a.join(' ') + '>';
    }

    const paragraphs = list => (list || []).filter(p => String(p).trim()).map(p => '<p>' + inline(p) + '</p>').join('\n');

    const RENDER = {
        hero(s, o) {
            const noImg = !s.image;
            return [
                open(s, 'hero', o, noImg ? 'hero-noimage' : ''),
                '<div class="hero-content">',
                s.eyebrow ? '<span class="eyebrow">' + esc(s.eyebrow) + '</span>' : '',
                s.title ? '<h1>' + titleMarkup(s.title) + '</h1>' : '',
                s.text ? '<p>' + inline(s.text) + '</p>' : '',
                buttons(s.buttons, 'hero-buttons', o.isHome),
                '</div>',
                noImg ? '' : '<div class="hero-image">\n' + imgTag(s.image, s.imageAlt) + '\n</div>',
                '</section>'
            ].filter(Boolean).join('\n');
        },

        about(s, o) {
            return [
                open(s, 'section', o),
                heading(s),
                '<div class="about-content' + (s.imagePos === 'right' ? ' about-reverse' : '') + '">',
                s.image ? '<div class="about-image">\n' + imgTag(s.image, s.imageAlt) + '\n</div>' : '',
                '<div class="about-text">',
                s.subheading ? '<h3>' + esc(s.subheading) + '</h3>' : '',
                paragraphs(s.paragraphs),
                '</div>',
                '</div>',
                '</section>'
            ].filter(Boolean).join('\n');
        },

        cards(s, o) {
            const cards = (s.cards || []).map((c, i) => [
                '<article class="project-card">',
                c.image
                    ? imgTag(c.image, c.imageAlt || c.title)
                    : '<div class="project-placeholder">\n<span>' + ('0' + (i + 1)).slice(-2) + '</span>\n</div>',
                '<div class="project-info">',
                c.tag ? '<span>' + esc(c.tag) + '</span>' : '',
                c.title ? '<h3>' + esc(c.title) + '</h3>' : '',
                c.text ? '<p>' + inline(c.text) + '</p>' : '',
                c.link ? '<a class="card-more" href="' + esc(fixHref(c.link, o.isHome)) + '"' + extAttrs(c.link) + '>Detaylar</a>' : '',
                '</div>',
                '</article>'
            ].filter(Boolean).join('\n'));
            return [
                open(s, 'section', o, s.altBg === false ? '' : 'projects'),
                heading(s),
                '<div class="project-grid">',
                cards.join('\n\n'),
                '</div>',
                '</section>'
            ].filter(Boolean).join('\n');
        },

        team(s, o) {
            const members = (s.members || []).filter(m => m && (m.name || m.photo));
            let body;
            if (members.length) {
                body = '<div class="team-grid">\n' + members.map(m => [
                    '<div class="team-member">',
                    m.photo ? imgTag(m.photo, m.name) : '<div class="team-initial">' + esc((m.name || '?').trim().charAt(0).toUpperCase()) + '</div>',
                    '<div class="team-info">',
                    m.name ? '<h3>' + esc(m.name) + '</h3>' : '',
                    m.role ? '<span>' + esc(m.role) + '</span>' : '',
                    '</div>',
                    '</div>'
                ].filter(Boolean).join('\n')).join('\n') + '\n</div>';
            } else {
                body = '<div class="team-placeholder">\n<p>\n' + inline(s.placeholder || '') + '\n</p>\n</div>';
            }
            return [open(s, 'section', o), heading(s), body, '</section>'].filter(Boolean).join('\n');
        },

        text(s, o) {
            return [
                open(s, 'section', o),
                heading(s),
                '<div class="text-block' + (s.align === 'center' ? ' center' : '') + '">',
                paragraphs(s.paragraphs),
                '</div>',
                '</section>'
            ].filter(Boolean).join('\n');
        },

        image(s, o) {
            return [
                open(s, 'section', o),
                heading(s),
                '<figure class="image-block">',
                s.image ? imgTag(s.image, s.imageAlt) : '',
                s.caption ? '<figcaption class="image-caption">' + inline(s.caption) + '</figcaption>' : '',
                '</figure>',
                '</section>'
            ].filter(Boolean).join('\n');
        },

        contact(s, o) {
            return [
                open(s, 'section', o, 'contact'),
                s.eyebrow ? '<span class="eyebrow">' + esc(s.eyebrow) + '</span>' : '',
                s.heading ? '<h2>' + esc(s.heading) + '</h2>' : '',
                s.text ? '<p>' + inline(s.text) + '</p>' : '',
                buttons(s.buttons, 'hero-buttons contact-buttons', o.isHome),
                '</section>'
            ].filter(Boolean).join('\n');
        },

        html(s, o) {
            return [open(s, 'section', o), s.html || '', '</section>'].join('\n');
        }
    };

    /* ---------- Sayfa ---------- */

    function renderPage(data, page, opts) {
        opts = Object.assign({}, opts);
        const isHome = page.file === 'index.html';
        opts.isHome = isHome;
        const s = data.settings || {};
        const hd = data.header || {};
        const ft = data.footer || {};
        const brandLink = isHome ? (hd.link || '#anasayfa') : 'index.html';
        const brandName = [hd.brandMain, hd.brandAccent].filter(Boolean).join(' ');

        const nav = (data.nav || []).filter(n => n && n.label).map(n =>
            '            <a href="' + esc(fixHref(n.href || '#', isHome)) + '">' + esc(n.label) + '</a>'
        ).join('\n');

        const body = (page.sections || []).map(sec => {
            const fn = RENDER[sec.type];
            return fn ? fn(sec, opts) : '';
        }).filter(Boolean).join('\n\n');

        const headCss = opts.preview
            ? '    <base href="../">\n    <link rel="stylesheet" href="css/style.css">\n    <style>\n' + generateCss(data, '') + '    </style>\n'
            : '    <link rel="stylesheet" href="css/style.css">\n    <link rel="stylesheet" href="css/custom.css">\n';

        return '<!DOCTYPE html>\n<html lang="' + esc(s.lang || 'tr') + '">\n\n<head>\n' +
            '    <meta charset="UTF-8">\n' +
            '    <meta name="viewport" content="width=device-width, initial-scale=1.0">\n' +
            (page.description ? '    <meta name="description" content="' + esc(page.description) + '">\n' : '') +
            '    <meta name="theme-color" content="' + esc(s.themeColor || '#080f1c') + '">\n' +
            '    <title>' + esc(page.title || '') + '</title>\n' +
            (s.favicon ? '    <link rel="icon" href="' + esc(s.favicon) + '">\n' : '') +
            fontLinks(data) +
            headCss +
            '</head>\n\n<body>\n\n' +
            '    <!-- NAVIGATION -->\n\n' +
            '    <header class="header">\n\n' +
            '        <a href="' + esc(brandLink) + '" class="brand">\n' +
            (hd.logo ? '            ' + imgTag(hd.logo, brandName + ' logosu') + '\n' : '') +
            '            <span>' + esc(hd.brandMain || '') + (hd.brandAccent ? ' <strong>' + esc(hd.brandAccent) + '</strong>' : '') + '</span>\n' +
            '        </a>\n\n' +
            '        <button class="menu-toggle" id="menuToggle" aria-label="Menüyü aç veya kapat" aria-expanded="false">\n            ☰\n        </button>\n\n' +
            '        <nav class="navigation" id="navigation">\n' + nav + '\n        </nav>\n\n' +
            '    </header>\n\n\n' +
            '    <main>\n\n' + body + '\n\n    </main>\n\n\n' +
            '    <!-- FOOTER -->\n\n' +
            '    <footer class="footer">\n\n' +
            '        <div class="footer-brand">\n            ' + esc(ft.brandMain || '') + (ft.brandAccent ? ' <strong>' + esc(ft.brandAccent) + '</strong>' : '') + '\n        </div>\n\n' +
            (ft.text ? '        <p>\n            ' + inline(ft.text) + '\n        </p>\n\n' : '') +
            '        <p class="copyright">\n            © <span id="year"></span> ' + esc(ft.copyrightName || '') + '\n        </p>\n\n' +
            '    </footer>\n\n\n' +
            '    <script src="js/script.js"></script>\n\n</body>\n</html>\n';
    }

    function buildSite(data) {
        const files = {};
        data.pages.forEach(p => { files[p.file] = renderPage(data, p); });
        files['css/custom.css'] = generateCss(data, '../');
        const out = JSON.parse(JSON.stringify(data));
        out._files = data.pages.map(p => p.file);
        files['data/site.json'] = JSON.stringify(out, null, 2) + '\n';
        return files;
    }

    /* ---------- ZIP (sıkıştırmasız) ---------- */

    let CRC = null;
    function crc32(bytes) {
        if (!CRC) {
            CRC = new Uint32Array(256);
            for (let n = 0; n < 256; n++) {
                let c = n;
                for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
                CRC[n] = c >>> 0;
            }
        }
        let c = 0xffffffff;
        for (let i = 0; i < bytes.length; i++) c = CRC[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
        return (c ^ 0xffffffff) >>> 0;
    }

    function makeZip(files) { // files: [{name, data:Uint8Array}]
        const enc = new TextEncoder();
        const now = new Date();
        const time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
        const date = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
        const chunks = [], central = [];
        let offset = 0;

        files.forEach(f => {
            const name = enc.encode(f.name), data = f.data, crc = crc32(data);
            const local = new DataView(new ArrayBuffer(30));
            local.setUint32(0, 0x04034b50, true); local.setUint16(4, 20, true); local.setUint16(6, 0x0800, true);
            local.setUint16(8, 0, true); local.setUint16(10, time, true); local.setUint16(12, date, true);
            local.setUint32(14, crc, true); local.setUint32(18, data.length, true); local.setUint32(22, data.length, true);
            local.setUint16(26, name.length, true); local.setUint16(28, 0, true);
            chunks.push(new Uint8Array(local.buffer), name, data);

            const c = new DataView(new ArrayBuffer(46));
            c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true);
            c.setUint16(10, 0, true); c.setUint16(12, time, true); c.setUint16(14, date, true);
            c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true);
            c.setUint16(28, name.length, true); c.setUint32(42, offset, true);
            central.push(new Uint8Array(c.buffer), name);
            offset += 30 + name.length + data.length;
        });

        const cdSize = central.reduce((n, a) => n + a.length, 0);
        const end = new DataView(new ArrayBuffer(22));
        end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
        end.setUint32(12, cdSize, true); end.setUint32(16, offset, true);

        return new Blob([].concat(chunks, central, [new Uint8Array(end.buffer)]), { type: 'application/zip' });
    }

    root.KaaflGen = {
        DEFAULT_THEME, BUILTIN_FONTS, GOOGLE_FONTS,
        slugify, esc, hash, inline, titleMarkup, fontStack, sfClass,
        generateCss, renderPage, buildSite, makeZip, themeOf
    };

})(typeof window !== 'undefined' ? window : globalThis);
