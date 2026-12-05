/* =========================================================
   KAAFL İHA - Yönetim paneli
   Veriyi düzenler, canlı önizleme gösterir, değişen dosyaları
   ZIP olarak indirir. Sunucu gerekmez.
========================================================= */
(function () {
    'use strict';
    const G = window.KaaflGen;
    const $ = (s, r) => (r || document).querySelector(s);
    const clone = o => JSON.parse(JSON.stringify(o));
    const uid = () => 'u' + Math.random().toString(36).slice(2, 9);

    const S = {
        data: null, assets: {}, baseline: [], published: null,
        view: { kind: 'page', uid: null }, open: new Set(),
        lastPageUid: null, dirty: false, exported: false, device: 'desktop', saveFailed: false
    };

    /* ---------- küçük DOM yardımcıları ---------- */
    function h(tag, props, ...kids) {
        const el = document.createElement(tag);
        Object.entries(props || {}).forEach(([k, v]) => {
            if (v == null || v === false) return;
            if (k === 'class') el.className = v;
            else if (k === 'html') el.innerHTML = v;
            else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
            else if (v === true) el.setAttribute(k, '');
            else el.setAttribute(k, v);
        });
        kids.flat().forEach(c => { if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(c)); });
        return el;
    }
    function toast(msg) {
        const t = $('#toast'); t.textContent = msg; t.hidden = false;
        clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, 3200);
    }

    /* ---------- taslak (IndexedDB) ---------- */
    const DB = {
        open() { return new Promise((res, rej) => { const r = indexedDB.open('kaafl-admin', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); },
        async get(k) { try { const db = await this.open(); return await new Promise((res, rej) => { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }); } catch (e) { return undefined; } },
        async set(k, v) { try { const db = await this.open(); await new Promise((res, rej) => { const tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').put(v, k); tx.oncomplete = res; tx.onerror = () => rej(tx.error); }); return true; } catch (e) { return false; } },
        async del(k) { try { const db = await this.open(); await new Promise(res => { const tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').delete(k); tx.oncomplete = res; }); } catch (e) { } }
    };

    let saveT, pvT;
    function changed() {
        S.dirty = true; S.exported = false;
        clearTimeout(saveT); saveT = setTimeout(saveDraft, 400);
        clearTimeout(pvT); pvT = setTimeout(refreshPreview, 250);
        updateStatus();
    }
    async function saveDraft() {
        const ok = await DB.set('draft', { data: S.data, assets: S.assets, baseline: S.baseline, savedAt: Date.now() });
        S.saveFailed = !ok; updateStatus();
    }
    function updateStatus() {
        const el = $('#status');
        el.className = 'status';
        if (S.saveFailed) { el.textContent = '⚠ Taslak tarayıcıya kaydedilemedi — çalışmayı ZIP olarak indirin.'; el.classList.add('warn'); }
        else if (S.exported) { el.textContent = '✓ ZIP indirildi. Dosyaları GitHub\'a yüklemeyi unutmayın.'; el.classList.add('ok'); }
        else if (S.dirty) { el.textContent = '● Değişiklikler taslak olarak kaydedildi — GitHub\'a göndermek için ZIP indirin.'; el.classList.add('warn'); }
        else el.textContent = 'Yayındaki sürüm yüklendi.';
    }

    /* ---------- veri yardımcıları ---------- */
    function normalize(d) {
        d.theme = Object.assign({}, G.DEFAULT_THEME, d.theme || {});
        d.settings = Object.assign({ lang: 'tr', themeColor: '#080f1c', favicon: '', adminHash: '', imageMaxWidth: 1600, imageQuality: 0.85 }, d.settings || {});
        d.header = Object.assign({ logo: '', brandMain: '', brandAccent: '', link: '#anasayfa' }, d.header || {});
        d.footer = Object.assign({ brandMain: '', brandAccent: '', text: '', copyrightName: '' }, d.footer || {});
        d.nav = d.nav || []; d.pages = d.pages || [];
        d.pages.forEach(p => { p.uid = p.uid || uid(); p.sections = p.sections || []; p.sections.forEach(s => { s.uid = s.uid || uid(); }); });
        return d;
    }
    const pages = () => S.data.pages;
    const curPage = () => pages().find(p => p.uid === S.view.uid) || pages()[0];

    function resolveUrl(p) {
        if (!p) return '';
        if (S.assets[p]) return S.assets[p];
        if (/^(https?:|data:)/i.test(p)) return p;
        return '../' + p;
    }
    function library() {
        const set = new Set(Object.keys(S.assets).filter(k => /^images\//.test(k)));
        (function walk(o) {
            if (typeof o === 'string') { if (/^images\/\S+\.(png|jpe?g|gif|webp|svg|avif)$/i.test(o)) set.add(o); }
            else if (o && typeof o === 'object') Object.values(o).forEach(walk);
        })(S.data);
        return Array.from(set).sort();
    }

    /* ---------- form elemanları ---------- */
    const wrap = (label, control, hint) => h('label', { class: 'field' }, h('span', { class: 'lbl' }, label), control, hint ? h('small', {}, hint) : null);

    function fText(label, obj, key, o) {
        o = o || {};
        const el = o.multi ? h('textarea', { rows: o.rows || 3, class: o.code ? 'code' : '' }) : h('input', { type: 'text' });
        el.value = obj[key] == null ? '' : obj[key];
        if (o.ph) el.placeholder = o.ph;
        el.addEventListener('input', () => { obj[key] = el.value; if (o.onchange) o.onchange(el.value); changed(); });
        return wrap(label, el, o.hint);
    }
    function fNum(label, obj, key, o) {
        o = o || {};
        const el = h('input', { type: 'number', min: o.min, max: o.max, step: o.step || 1 });
        el.value = obj[key];
        el.addEventListener('input', () => { const v = parseFloat(el.value); if (!isNaN(v)) { obj[key] = v; changed(); } });
        return wrap(label, el, o.hint);
    }
    function fSelect(label, obj, key, options, o) {
        o = o || {};
        const el = h('select', {}, options.map(op => h('option', { value: op[0] }, op[1])));
        el.value = obj[key] == null ? '' : obj[key];
        el.addEventListener('change', () => { obj[key] = el.value; if (o.rerender) renderEditor(); changed(); });
        return wrap(label, el, o.hint);
    }
    function fCheck(label, obj, key, dflt) {
        const el = h('input', { type: 'checkbox' });
        el.checked = obj[key] === undefined ? !!dflt : !!obj[key];
        el.addEventListener('change', () => { obj[key] = el.checked; changed(); });
        return h('label', { class: 'field inline' }, el, h('span', { class: 'lbl' }, label));
    }
    function fColor(label, obj, key, o) {
        o = o || {};
        const dflt = o.dflt || '#000000';
        const pick = h('input', { type: 'color' }), txt = h('input', { type: 'text', placeholder: 'ör. #0a1b2c' });
        const val = () => obj[key] || '';
        pick.value = /^#[0-9a-f]{6}$/i.test(val()) ? val() : dflt; txt.value = val();
        pick.addEventListener('input', () => { obj[key] = pick.value; txt.value = pick.value; changed(); });
        txt.addEventListener('input', () => { obj[key] = txt.value.trim(); if (/^#[0-9a-f]{6}$/i.test(txt.value.trim())) pick.value = txt.value.trim(); changed(); });
        const row = h('div', { class: 'row' }, pick, txt,
            o.reset ? h('button', { class: 'btn small', type: 'button', onclick: () => { obj[key] = o.optional ? '' : o.dflt; pick.value = o.dflt || '#000000'; txt.value = obj[key]; changed(); } }, o.optional ? 'Temizle' : 'Varsayılan') : null);
        return wrap(label, row, o.hint);
    }

    async function processImage(file) {
        const max = S.data.settings.imageMaxWidth || 1600, q = S.data.settings.imageQuality || 0.85;
        const base = G.slugify(file.name.replace(/\.[^.]+$/, '')) || 'gorsel';
        const taken = new Set(library());
        const readRaw = () => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); });
        const unique = (ext) => { let n = base, i = 1; while (taken.has('images/' + n + '.' + ext)) n = base + '-' + (++i); return 'images/' + n + '.' + ext; };
        if (/svg|gif/.test(file.type)) return { path: unique(file.type.indexOf('svg') >= 0 ? 'svg' : 'gif'), url: await readRaw() };
        const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(file); });
        const sc = Math.min(1, max / img.naturalWidth);
        const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * sc); c.height = Math.round(img.naturalHeight * sc);
        const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0, c.width, c.height);
        const png = /png|webp/.test(file.type);
        return { path: unique(png ? 'png' : 'jpg'), url: c.toDataURL(png ? 'image/png' : 'image/jpeg', q) };
    }

    function fImage(label, obj, key, o) {
        o = o || {};
        const thumb = h('div', { class: 'thumb' });
        const path = h('input', { type: 'text', placeholder: 'images/dosya.jpg' });
        const file = h('input', { type: 'file', accept: 'image/*', hidden: true });
        const lib = h('select');
        const drawThumb = () => { thumb.innerHTML = ''; const p = obj[key]; if (!p) { thumb.textContent = 'Görsel yok'; return; } const im = h('img', { src: resolveUrl(p), alt: '' }); im.onerror = () => { thumb.innerHTML = ''; thumb.textContent = 'Dosya bulunamadı'; }; thumb.append(im); };
        const fillLib = () => { lib.innerHTML = ''; lib.append(h('option', { value: '' }, '— Yüklü görsellerden seç —')); library().forEach(p => lib.append(h('option', { value: p }, p))); };
        const set = v => { obj[key] = v; path.value = v; drawThumb(); changed(); };
        path.value = obj[key] || ''; path.addEventListener('input', () => { obj[key] = path.value.trim(); drawThumb(); changed(); });
        lib.addEventListener('change', () => { if (lib.value) set(lib.value); lib.value = ''; });
        file.addEventListener('change', async () => {
            if (!file.files[0]) return;
            try { const r = await processImage(file.files[0]); S.assets[r.path] = r.url; set(r.path); fillLib(); toast('Görsel yüklendi: ' + r.path + ' (' + Math.round(r.url.length * 0.75 / 1024) + ' KB)'); }
            catch (e) { toast('Görsel okunamadı. Başka bir dosya deneyin.'); }
            file.value = '';
        });
        fillLib(); drawThumb();
        return h('div', { class: 'field' }, h('span', { class: 'lbl' }, label),
            h('div', { class: 'imgfield' }, h('div', { class: 'top' }, thumb,
                h('div', { class: 'ctrl' }, path, lib, h('div', { class: 'row' },
                    h('button', { class: 'btn small', type: 'button', onclick: () => file.click() }, '⬆ Bilgisayardan yükle'),
                    h('button', { class: 'btn small', type: 'button', onclick: () => set('') }, 'Kaldır'), file)))));
    }

    function repeater(arr, renderItem, makeNew, o) {
        o = o || {};
        const box = h('div');
        const draw = () => {
            box.innerHTML = '';
            arr.forEach((it, i) => {
                const mv = d => { const j = i + d; if (j < 0 || j >= arr.length) return; [arr[i], arr[j]] = [arr[j], arr[i]]; draw(); changed(); };
                box.append(h('div', { class: 'rep-item' },
                    h('div', { class: 'rep-head' }, h('strong', {}, (o.title ? o.title(it, i) : '#' + (i + 1))),
                        h('button', { class: 'btn icon', type: 'button', title: 'Yukarı', onclick: () => mv(-1) }, '↑'),
                        h('button', { class: 'btn icon', type: 'button', title: 'Aşağı', onclick: () => mv(1) }, '↓'),
                        h('button', { class: 'btn icon danger', type: 'button', title: 'Sil', onclick: () => { arr.splice(i, 1); draw(); changed(); } }, '✕')),
                    renderItem(it, i)));
            });
            box.append(h('button', { class: 'btn small', type: 'button', onclick: () => { arr.push(makeNew()); draw(); changed(); } }, o.add || '+ Ekle'));
        };
        draw(); return box;
    }

    /* ---------- yazı tipi seçenekleri ---------- */
    function fontOptions(withInherit) {
        const t = S.data.theme, o = [];
        if (withInherit) o.push(['', 'Temayı kullan']);
        o.push(...Object.keys(G.BUILTIN_FONTS).map(n => [n, n + ' (sistem)']));
        o.push(...Object.keys(G.GOOGLE_FONTS).map(n => [n, n + ' (Google)']));
        o.push(...(t.customFonts || []).map(f => [f.name, f.name + ' (yüklediğim)']));
        return o;
    }

    /* ---------- bölüm türleri ---------- */
    const btnForm = list => repeater(list, b => h('div', {},
        h('div', { class: 'grid2' }, fText('Yazı', b, 'label'), fText('Bağlantı', b, 'href', { ph: '#projeler  veya  https://...' })),
        fSelect('Görünüm', b, 'style', [['primary', 'Dolu (mavi)'], ['secondary', 'Çerçeveli']])),
        () => ({ label: 'Yeni buton', href: '#', style: 'primary' }), { title: b => b.label || 'Buton', add: '+ Buton ekle' });
    const paraForm = list => repeater(list, (p, i) => fText('Paragraf', list, i, { multi: true, rows: 3, hint: '**kalın**  ve  [bağlantı](https://...) kullanabilirsiniz.' }),
        () => '', { title: (p, i) => 'Paragraf ' + (i + 1), add: '+ Paragraf ekle' });
    const headFields = s => [fText('Üst etiket (küçük mavi yazı)', s, 'eyebrow'), fText('Başlık', s, 'heading'), fText('Alt açıklama', s, 'subtitle', { multi: true, rows: 2 })];

    const TYPES = {
        hero: { name: 'Açılış (Hero)', desc: 'Büyük başlık, butonlar ve görsel', ico: '◆',
            make: () => ({ type: 'hero', eyebrow: 'ETİKET', title: 'Başlığınızı\n[[buraya]]\nyazın.', text: 'Kısa bir açıklama yazın.', buttons: [{ label: 'Buton', href: '#', style: 'primary' }], image: '', imageAlt: '' }),
            form: s => [fText('Üst etiket', s, 'eyebrow'),
                fText('Büyük başlık', s, 'title', { multi: true, rows: 3, hint: 'Her satır yeni satır olur. Mavi vurgu için [[kelime]] yazın.' }),
                fText('Açıklama', s, 'text', { multi: true, rows: 3 }),
                h('div', { class: 'rep-title' }, 'Butonlar'), btnForm(s.buttons = s.buttons || []),
                h('div', { class: 'rep-title' }, 'Görsel'), fImage('Görsel (boşsa görsel alanı gizlenir)', s, 'image'), fText('Görsel açıklaması (alt)', s, 'imageAlt')] },
        about: { name: 'Metin + Görsel', desc: 'Bir tarafta görsel, diğerinde yazı', ico: '▤',
            make: () => ({ type: 'about', eyebrow: 'ETİKET', heading: 'Başlık', subtitle: '', image: '', imageAlt: '', imagePos: 'left', subheading: 'Alt başlık', paragraphs: ['Metninizi buraya yazın.'] }),
            form: s => [...headFields(s), h('div', { class: 'rep-title' }, 'İçerik'), fImage('Görsel', s, 'image'), fText('Görsel açıklaması (alt)', s, 'imageAlt'),
                fSelect('Görsel konumu', s, 'imagePos', [['left', 'Solda'], ['right', 'Sağda']]), fText('Alt başlık', s, 'subheading'), paraForm(s.paragraphs = s.paragraphs || [])] },
        cards: { name: 'Kart Listesi', desc: 'Projeler, hizmetler vb. kartlar', ico: '▦',
            make: () => ({ type: 'cards', altBg: true, eyebrow: 'ETİKET', heading: 'Başlık', subtitle: '', cards: [{ tag: 'ETİKET', title: 'Kart başlığı', text: 'Kısa açıklama.', image: '', imageAlt: '', link: '' }] }),
            form: s => [...headFields(s), fCheck('Koyu zemin rengi kullan', s, 'altBg', true), h('div', { class: 'rep-title' }, 'Kartlar'),
                repeater(s.cards = s.cards || [], c => h('div', {}, h('div', { class: 'grid2' }, fText('Etiket', c, 'tag'), fText('Başlık', c, 'title')),
                    fText('Açıklama', c, 'text', { multi: true, rows: 2 }), fImage('Görsel (boşsa numara gösterilir)', c, 'image'), fText('Görsel açıklaması (alt)', c, 'imageAlt'),
                    fText('Bağlantı (isteğe bağlı)', c, 'link', { ph: 'https://... veya sayfa.html', hint: 'Doluysa kartta "Detaylar" bağlantısı çıkar.' })),
                    () => ({ tag: 'ETİKET', title: 'Yeni kart', text: '', image: '', imageAlt: '', link: '' }), { title: c => c.title || 'Kart', add: '+ Kart ekle' })] },
        team: { name: 'Ekip', desc: 'Ekip üyeleri (boşsa bilgi kutusu)', ico: '☺',
            make: () => ({ type: 'team', eyebrow: 'ETİKET', heading: 'Ekibimiz', subtitle: '', placeholder: 'Ekip üyelerimiz yakında burada!', members: [] }),
            form: s => [...headFields(s), fText('Üye yokken görünen yazı', s, 'placeholder', { multi: true, rows: 2 }), h('div', { class: 'rep-title' }, 'Ekip üyeleri'),
                repeater(s.members = s.members || [], m => h('div', {}, h('div', { class: 'grid2' }, fText('Ad Soyad', m, 'name'), fText('Görev', m, 'role')), fImage('Fotoğraf', m, 'photo')),
                    () => ({ name: 'Ad Soyad', role: 'Görev', photo: '' }), { title: m => m.name || 'Üye', add: '+ Üye ekle' })] },
        text: { name: 'Yazı Bloğu', desc: 'Başlık ve paragraflar', ico: '¶',
            make: () => ({ type: 'text', eyebrow: '', heading: 'Başlık', subtitle: '', align: 'left', paragraphs: ['Metninizi buraya yazın.'] }),
            form: s => [...headFields(s), fSelect('Hizalama', s, 'align', [['left', 'Sola'], ['center', 'Ortala']]), paraForm(s.paragraphs = s.paragraphs || [])] },
        image: { name: 'Büyük Görsel', desc: 'Tam genişlikte fotoğraf', ico: '▣',
            make: () => ({ type: 'image', eyebrow: '', heading: '', subtitle: '', image: '', imageAlt: '', caption: '' }),
            form: s => [...headFields(s), fImage('Görsel', s, 'image'), fText('Görsel açıklaması (alt)', s, 'imageAlt'), fText('Alt yazı', s, 'caption')] },
        contact: { name: 'İletişim', desc: 'Çağrı yazısı ve butonlar', ico: '✉',
            make: () => ({ type: 'contact', eyebrow: 'BİZE ULAŞIN', heading: 'Başlık', text: 'Açıklama yazın.', buttons: [] }),
            form: s => [fText('Üst etiket', s, 'eyebrow'), fText('Başlık', s, 'heading'), fText('Açıklama', s, 'text', { multi: true, rows: 3 }),
                h('div', { class: 'rep-title' }, 'Butonlar (e-posta, Instagram vb.)'), btnForm(s.buttons = s.buttons || []),
                h('small', {}, 'E-posta için bağlantıya  mailto:adres@site.com  yazın.')] },
        html: { name: 'Özel HTML', desc: 'Gelişmiş: kendi HTML kodunuz', ico: '</>',
            make: () => ({ type: 'html', html: '<div class="text-block"><p>HTML kodunuz</p></div>' }),
            form: s => [fText('HTML kodu', s, 'html', { multi: true, rows: 8, code: true, hint: 'Yalnızca ne yaptığınızı biliyorsanız kullanın.' })] }
    };

    function secTitle(s) {
        const t = (s.heading || (s.title || '').replace(/\[\[|\]\]/g, ' ').replace(/\s+/g, ' ').trim() || s.subheading || s.eyebrow || '');
        return t || TYPES[s.type].name;
    }

    function updateNavId(oldId, newId) {
        S.data.nav.forEach(n => { if (n.href === '#' + oldId) n.href = '#' + newId; else if (n.href === 'index.html#' + oldId) n.href = 'index.html#' + newId; });
        if (S.data.header.link === '#' + oldId) S.data.header.link = '#' + newId;
    }

    function sectionCard(page, s, i) {
        const T = TYPES[s.type] || TYPES.html;
        const card = h('div', { class: 'card', 'data-uid': s.uid });
        const body = h('div', { class: 'card-body' });
        const fill = () => {
            body.innerHTML = '';
            T.form(s).forEach(el => body.append(el));
            const oldId = { v: s.id };
            body.append(h('details', {}, h('summary', {}, 'Gelişmiş ayarlar'),
                fText('Bağlantı adı (menüde #ad olarak kullanılır)', s, 'id', { hint: 'Küçük harf ve tire. Değiştirirseniz menüdeki bağlantı otomatik güncellenir.', onchange: v => { const n = G.slugify(v); if (oldId.v !== n && oldId.v) updateNavId(oldId.v, n); oldId.v = n; } }),
                fColor('Bölüm arka plan rengi', s, 'bg', { optional: true, reset: true, dflt: '#101d30', hint: 'Boş bırakırsanız tema rengi kullanılır.' }),
                fSelect('Bu bölümün yazı tipi', s, 'font', fontOptions(true))));
        };
        const open = () => S.open.has(s.uid);
        const sync = () => { body.hidden = !open(); if (open() && !body.childNodes.length) fill(); };
        const mv = d => { const j = i + d, a = page.sections; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; renderEditor(); changed(); };
        const head = h('div', { class: 'card-head', onclick: e => { if (e.target.closest('button')) return; open() ? S.open.delete(s.uid) : S.open.add(s.uid); sync(); if (open()) scrollPreview(s.uid); } },
            h('div', { class: 'ico' }, T.ico), h('div', { class: 'ttl' }, h('b', {}, secTitle(s)), h('small', {}, T.name + (s.id ? '  ·  #' + s.id : ''))),
            h('button', { class: 'btn icon', title: 'Yukarı taşı', onclick: () => mv(-1) }, '↑'),
            h('button', { class: 'btn icon', title: 'Aşağı taşı', onclick: () => mv(1) }, '↓'),
            h('button', { class: 'btn icon', title: 'Kopyala', onclick: () => { const c = clone(s); c.uid = uid(); c.id = c.id ? c.id + '-kopya' : ''; page.sections.splice(i + 1, 0, c); renderEditor(); changed(); } }, '⧉'),
            h('button', { class: 'btn icon danger', title: 'Sil', onclick: () => { if (confirm('Bu bölüm silinsin mi?')) { page.sections.splice(i, 1); renderEditor(); changed(); } } }, '🗑'));
        card.append(head, body); sync(); return card;
    }

    /* ---------- görünümler ---------- */
    function viewPage() {
        const p = curPage(), isHome = p.file === 'index.html', el = h('div');
        el.append(h('h2', {}, isHome ? 'Ana Sayfa' : p.title), h('p', { class: 'lead' }, 'Bölümlere tıklayarak açın ve düzenleyin. Sağdaki önizleme anında güncellenir.'));
        const set = [fText('Sayfa başlığı (tarayıcı sekmesi)', p, 'title', { onchange: () => { renderNav(); } }), fText('Sayfa açıklaması (Google için)', p, 'description', { multi: true, rows: 2 })];
        if (!isHome) {
            const oldFile = { v: p.file };
            set.push(fText('Adres (dosya adı)', p, 'file', { hint: 'Örn: etkinlikler.html  →  site.com/etkinlikler.html', onchange: v => { /* normalize on blur */ } }));
            set[set.length - 1].querySelector('input').addEventListener('change', e => {
                let v = G.slugify(e.target.value.replace(/\.html?$/i, '')) || 'sayfa';
                v += '.html'; if (pages().some(q => q !== p && q.file === v)) v = v.replace('.html', '-2.html');
                S.data.nav.forEach(n => { if (n.href === oldFile.v) n.href = v; });
                p.file = v; oldFile.v = v; e.target.value = v; changed();
            });
        }
        el.append(h('details', {}, h('summary', {}, 'Sayfa ayarları'), ...set,
            isHome ? null : h('div', { class: 'row' },
                h('button', { class: 'btn danger small', onclick: () => { if (!confirm('"' + p.title + '" sayfası silinsin mi?')) return; S.data.nav = S.data.nav.filter(n => n.href !== p.file); S.data.pages = pages().filter(q => q !== p); S.view = { kind: 'page', uid: pages()[0].uid }; renderAll(); changed(); } }, 'Sayfayı sil'))));

        p.sections.forEach((s, i) => el.append(sectionCard(p, s, i)));
        if (!p.sections.length) el.append(h('div', { class: 'hint' }, 'Bu sayfada henüz bölüm yok. Aşağıdan bir bölüm türü seçin.'));
        el.append(h('div', { class: 'rep-title' }, '+ Bölüm ekle'),
            h('div', { class: 'types' }, Object.entries(TYPES).map(([k, T]) => h('button', { class: 'type', onclick: () => {
                const s = T.make(); s.uid = uid(); s.id = G.slugify(T.name) + '-' + Math.random().toString(36).slice(2, 5); p.sections.push(s); S.open.add(s.uid); renderEditor(); changed();
                setTimeout(() => { const c = $('.card[data-uid="' + s.uid + '"]'); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 50);
            } }, h('b', {}, T.ico + '  ' + T.name), h('small', {}, T.desc)))));
        return el;
    }

    function viewNewPage() {
        const st = { title: '', file: '', menu: true }, el = h('div');
        el.append(h('h2', {}, 'Yeni sayfa'), h('p', { class: 'lead' }, 'Sayfa aynı tasarımı (menü, alt bilgi, renkler) kullanır.'));
        const t = fText('Sayfa adı', st, 'title', { ph: 'Örn: Etkinlikler' });
        const f = fText('Adres (isteğe bağlı)', st, 'file', { ph: 'etkinlikler', hint: 'Boş bırakırsanız sayfa adından üretilir.' });
        el.append(t, f, fCheck('Menüye ekle', st, 'menu', true), h('button', { class: 'btn primary', onclick: () => {
            if (!st.title.trim()) { toast('Önce bir sayfa adı yazın.'); return; }
            let slug = G.slugify(st.file.replace(/\.html?$/i, '')) || G.slugify(st.title) || 'sayfa', file = slug + '.html', n = 2;
            while (pages().some(q => q.file === file)) file = slug + '-' + (n++) + '.html';
            const sec = TYPES.text.make(); sec.uid = uid(); sec.id = 'icerik'; sec.heading = st.title.trim();
            const pg = { uid: uid(), file, title: st.title.trim() + ' | ' + (S.data.header.brandMain + ' ' + S.data.header.brandAccent).trim(), description: '', sections: [sec] };
            pages().push(pg); if (st.menu) S.data.nav.push({ label: st.title.trim(), href: file });
            S.view = { kind: 'page', uid: pg.uid }; S.open.add(sec.uid); renderAll(); changed();
        } }, 'Sayfayı oluştur'));
        return el;
    }

    function viewNav() {
        const d = S.data, el = h('div'), dl = h('datalist', { id: 'hrefs' });
        const opts = []; pages().forEach(p => { if (p.file !== 'index.html') opts.push(p.file); p.sections.forEach(s => { if (s.id) opts.push((p.file === 'index.html' ? '' : p.file) + '#' + s.id); }); });
        opts.forEach(o => dl.append(h('option', { value: o })));
        el.append(h('h2', {}, 'Menü & Üst başlık'), h('p', { class: 'lead' }, 'Sitenin en üstündeki logo ve gezinme menüsü.'), dl,
            fImage('Logo', d.header, 'logo'), h('div', { class: 'grid2' }, fText('Marka adı (beyaz kısım)', d.header, 'brandMain'), fText('Marka adı (mavi kısım)', d.header, 'brandAccent')),
            h('div', { class: 'rep-title' }, 'Menü bağlantıları'),
            repeater(d.nav, n => { const grid = h('div', { class: 'grid2' }, fText('Yazı', n, 'label'), fText('Bağlantı', n, 'href', { hint: 'Listeden seçin veya yazın' })); grid.querySelectorAll('input')[1].setAttribute('list', 'hrefs'); return grid; },
                () => ({ label: 'Yeni', href: '#' }), { title: n => n.label || 'Bağlantı', add: '+ Menü bağlantısı ekle' }));
        return el;
    }

    function viewFooter() {
        const f = S.data.footer;
        return h('div', {}, h('h2', {}, 'Alt bilgi (Footer)'), h('p', { class: 'lead' }, 'Sitenin en altındaki alan.'),
            h('div', { class: 'grid2' }, fText('Marka (beyaz kısım)', f, 'brandMain'), fText('Marka (mavi kısım)', f, 'brandAccent')),
            fText('Açıklama yazısı', f, 'text'), fText('Telif hakkı adı', f, 'copyrightName', { hint: '© yıl otomatik eklenir.' }));
    }

    function viewTheme() {
        const t = S.data.theme, D = G.DEFAULT_THEME, el = h('div');
        const prev = h('div', { class: 'fontprev' }, 'Geleceği Gökyüzünde Tasarlıyoruz — 0123456789');
        const showPrev = () => { prev.style.fontFamily = G.fontStack(t, t.headingFont); };
        el.append(h('h2', {}, 'Renkler & Fontlar'), h('p', { class: 'lead' }, 'Tüm sitenin görünümü. Değişiklikler her sayfaya uygulanır.'),
            h('div', { class: 'rep-title' }, 'Renkler'),
            h('div', { class: 'colors' },
                fColor('Arka plan', t, 'background', { dflt: D.background, reset: true }), fColor('Vurgu rengi (mavi)', t, 'accent', { dflt: D.accent, reset: true }),
                fColor('Kart / panel rengi', t, 'surface', { dflt: D.surface, reset: true }), fColor('Açık panel rengi', t, 'surfaceLight', { dflt: D.surfaceLight, reset: true }),
                fColor('Yazı rengi', t, 'text', { dflt: D.text, reset: true }), fColor('Soluk yazı rengi', t, 'muted', { dflt: D.muted, reset: true }),
                fColor('Çizgi rengi', t, 'border', { dflt: D.border, reset: true })),
            h('div', { class: 'rep-title' }, 'Yazı tipleri'),
            h('div', { class: 'grid2' }, fSelect('Başlık fontu', t, 'headingFont', fontOptions(false)), fSelect('Metin fontu', t, 'bodyFont', fontOptions(false))),
            prev,
            h('div', { class: 'rep-title' }, 'Kendi fontunu yükle'),
            h('p', { class: 'lead' }, '.woff2, .woff, .ttf veya .otf dosyası. Yüklenince yukarıdaki listelerde görünür.'));
        const ff = h('input', { type: 'file', accept: '.woff2,.woff,.ttf,.otf', hidden: true });
        ff.addEventListener('change', () => {
            const f = ff.files[0]; if (!f) return;
            const ext = f.name.split('.').pop().toLowerCase(), name = f.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim();
            const r = new FileReader(); r.onload = () => {
                const path = 'fonts/' + (G.slugify(name) || 'font') + '.' + ext; S.assets[path] = r.result;
                t.customFonts = (t.customFonts || []).filter(x => x.name !== name); t.customFonts.push({ name, file: path });
                toast('Font eklendi: ' + name); renderEditor(); changed();
            }; r.readAsDataURL(f); ff.value = '';
        });
        el.append(h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => ff.click() }, '⬆ Font dosyası yükle'), ff));
        (t.customFonts || []).forEach(f => el.append(h('div', { class: 'row', style: 'margin-top:8px' }, h('span', {}, f.name + '  '), h('small', {}, f.file),
            h('button', { class: 'btn small danger', onclick: () => { t.customFonts = t.customFonts.filter(x => x !== f); delete S.assets[f.file]; if (t.headingFont === f.name) t.headingFont = D.headingFont; if (t.bodyFont === f.name) t.bodyFont = D.bodyFont; renderEditor(); changed(); } }, 'Kaldır'))));
        el.append(h('div', { class: 'rep-title' }, 'Boyutlar'),
            h('div', { class: 'grid2' }, fNum('Genel yazı boyutu (px)', t, 'baseSize', { min: 12, max: 24 }), fNum('Ana başlık en büyük boyut (px)', t, 'heroSize', { min: 36, max: 120 })),
            fNum('Bölüm başlıkları boyutu (px)', t, 'sectionTitleSize', { min: 24, max: 80 }),
            h('div', { class: 'sticky-actions' }, h('button', { class: 'btn danger', onclick: () => { if (confirm('Tüm renk, font ve boyutlar varsayılana dönsün mü? (Yüklenen fontlar kalır)')) { const cf = t.customFonts; S.data.theme = Object.assign(clone(D), { customFonts: cf }); renderEditor(); changed(); } } }, 'Temayı varsayılana döndür')));
        showPrev(); el.addEventListener('change', showPrev);
        return el;
    }

    function viewSettings() {
        const s = S.data.settings, el = h('div'), pw = { v: '' };
        el.append(h('h2', {}, 'Ayarlar'), h('p', { class: 'lead' }, 'Genel site ve panel ayarları.'),
            h('div', { class: 'grid2' }, fText('Site dili kodu', s, 'lang', { hint: 'tr, en ...' }), fColor('Tarayıcı çubuğu rengi', s, 'themeColor', { dflt: '#080f1c' })),
            fImage('Sekme simgesi (favicon)', s, 'favicon'),
            h('div', { class: 'rep-title' }, 'Görsel yükleme'),
            h('div', { class: 'grid2' }, fNum('En büyük genişlik (px)', s, 'imageMaxWidth', { min: 400, max: 4000, step: 100, hint: 'Yüklenen fotoğraflar küçültülür; site hızlı açılır.' }), fNum('JPEG kalitesi (0.5 - 1)', s, 'imageQuality', { min: 0.5, max: 1, step: 0.05 })),
            h('div', { class: 'rep-title' }, 'Panel şifresi'),
            h('div', { class: 'hint' }, '<b>Önemli:</b> Bu yalnızca basit bir giriş kapısıdır, gerçek güvenlik değildir. Sitenizde değişiklik yapabilmek için zaten GitHub hesabınıza giriş gerekir; panel sunucuya hiçbir şey yazamaz. Şifre ZIP\'i yükleyince geçerli olur.'.replace(/<\/?b>/g, '')));
        const inp = h('input', { type: 'password', placeholder: 'Yeni şifre (boş bırakırsanız şifre kapısı kapanır)', autocomplete: 'new-password' });
        el.append(wrap('Yeni şifre', inp), h('button', { class: 'btn', onclick: () => { S.data.settings.adminHash = inp.value ? G.hash(inp.value) : ''; inp.value = ''; changed(); toast(S.data.settings.adminHash ? 'Şifre ayarlandı. ZIP\'i yükleyince geçerli olur.' : 'Şifre kaldırıldı.'); } }, 'Şifreyi kaydet'));
        return el;
    }

    function viewMedia() {
        const el = h('div'), grid = h('div', { class: 'media' });
        el.append(h('h2', {}, 'Görseller'), h('p', { class: 'lead' }, 'Sitede kullanılan ve yüklediğiniz görseller.'));
        const inp = h('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true });
        inp.addEventListener('change', async () => {
            for (const f of inp.files) { try { const r = await processImage(f); S.assets[r.path] = r.url; } catch (e) { toast(f.name + ' okunamadı'); } }
            inp.value = ''; renderEditor(); changed(); toast('Görseller yüklendi. Bir alanda "Yüklü görsellerden seç" ile kullanın.');
        });
        el.append(h('div', { class: 'sticky-actions' }, h('button', { class: 'btn primary', onclick: () => inp.click() }, '⬆ Görsel yükle'), inp), grid);
        library().forEach(p => grid.append(h('figure', {}, h('img', { src: resolveUrl(p), alt: '', onerror: "this.style.opacity=.2" }), h('figcaption', {}, p + (S.assets[p] ? '  (yeni)' : '')))));
        if (!library().length) grid.append(h('p', { class: 'lead' }, 'Henüz görsel yok.'));
        return el;
    }

    function viewBackup() {
        const el = h('div'), imp = h('input', { type: 'file', accept: '.json', hidden: true });
        imp.addEventListener('change', () => { const f = imp.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { try { const d = JSON.parse(r.result); if (!d.pages) throw 0; S.data = normalize(d); S.view = { kind: 'page', uid: pages()[0].uid }; renderAll(); changed(); toast('İçe aktarıldı.'); } catch (e) { toast('Geçerli bir site.json değil.'); } }; r.readAsText(f); imp.value = ''; });
        el.append(h('h2', {}, 'Yedek & Aktarım'), h('p', { class: 'lead' }, 'Çalışmanız bu tarayıcıda otomatik taslak olarak saklanır.'),
            h('div', { class: 'sticky-actions' },
                h('button', { class: 'btn primary', onclick: exportZip }, '⬇ Değişiklikleri indir (ZIP)'),
                h('button', { class: 'btn', onclick: () => download(new Blob([JSON.stringify(S.data, null, 2)], { type: 'application/json' }), 'site.json') }, 'Sadece site.json indir'),
                h('button', { class: 'btn', onclick: () => imp.click() }, 'site.json içe aktar'), imp),
            h('div', { class: 'rep-title' }, 'Yayındaki sürüme dön'),
            h('p', { class: 'lead' }, 'Taslağı siler ve GitHub\'daki güncel veriyi yeniden yükler.'),
            h('button', { class: 'btn danger', onclick: async () => { if (!confirm('Kaydedilmemiş tüm taslak değişiklikleri silinecek. Emin misiniz?')) return; await DB.del('draft'); S.assets = {}; S.data = normalize(clone(S.published)); S.baseline = S.data._files || []; S.dirty = false; S.view = { kind: 'page', uid: pages()[0].uid }; renderAll(); refreshPreview(); updateStatus(); } }, 'Taslağı sil ve yayındakini yükle'));
        return el;
    }

    /* ---------- kenar çubuğu / editör ---------- */
    function renderNav() {
        const side = $('#side'); side.innerHTML = '';
        const btn = (label, view, small) => { const on = S.view.kind === view.kind && (view.kind !== 'page' || S.view.uid === view.uid); return h('button', { class: 'navbtn' + (on ? ' on' : ''), onclick: () => { S.view = view; if (view.kind === 'page') S.lastPageUid = view.uid; renderAll(); refreshPreview(); } }, label, small ? h('small', {}, small) : null); };
        side.append(h('h4', {}, 'Sayfalar'));
        pages().forEach(p => side.append(btn(p.file === 'index.html' ? 'Ana Sayfa' : (p.title.split('|')[0].trim() || p.file), { kind: 'page', uid: p.uid }, p.file === 'index.html' ? '' : p.file)));
        side.append(btn('+ Sayfa ekle', { kind: 'newpage' }),
            h('h4', {}, 'Site'), btn('Menü & Başlık', { kind: 'nav' }), btn('Alt bilgi', { kind: 'footer' }), btn('Renkler & Fontlar', { kind: 'theme' }),
            btn('Görseller', { kind: 'media' }), btn('Ayarlar', { kind: 'settings' }), btn('Yedek & Aktarım', { kind: 'backup' }));
    }
    function renderEditor() {
        const ed = $('#editor'), y = ed.scrollTop; ed.innerHTML = '';
        const v = { page: viewPage, newpage: viewNewPage, nav: viewNav, footer: viewFooter, theme: viewTheme, settings: viewSettings, media: viewMedia, backup: viewBackup }[S.view.kind] || viewPage;
        ed.append(v()); ed.scrollTop = y;
    }
    function renderAll() { renderNav(); renderEditor(); }

    /* ---------- önizleme ---------- */
    const PV_SCRIPT = '<style>[data-uid]{cursor:pointer}[data-uid]:hover{outline:2px dashed rgba(53,170,255,.7);outline-offset:-4px}html{scroll-behavior:auto!important}</style><script>document.addEventListener("click",function(e){var a=e.target.closest("a");if(a){e.preventDefault();var h=a.getAttribute("href")||"";if(h.charAt(0)==="#"){var t=document.getElementById(h.slice(1));if(t)t.scrollIntoView();}else parent.postMessage({type:"go",href:h},"*");return;}var s=e.target.closest("[data-uid]");if(s)parent.postMessage({type:"edit",uid:s.getAttribute("data-uid")},"*");},true);<\/script>';

    function previewPage() {
        const p = pages().find(q => q.uid === (S.view.kind === 'page' ? S.view.uid : S.lastPageUid)) || pages()[0];
        return p;
    }
    function refreshPreview() {
        const f = $('#pv'); if (!f) return;
        let y = 0; try { y = f.contentWindow.scrollY; } catch (e) { }
        let html = G.renderPage(S.data, previewPage(), { preview: true }).replace('</body>', PV_SCRIPT + '</body>');
        Object.keys(S.assets).forEach(k => { html = html.split(k).join(S.assets[k]); });
        f.onload = () => { try { f.contentWindow.scrollTo(0, y); } catch (e) { } };
        f.srcdoc = html;
    }
    function scrollPreview(uidv) {
        try { const el = $('#pv').contentDocument.querySelector('[data-uid="' + uidv + '"]'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { }
    }
    window.addEventListener('message', e => {
        const m = e.data || {};
        if (m.type === 'edit') {
            const pg = previewPage(); if (!pg.sections.some(s => s.uid === m.uid)) return;
            if (S.view.kind !== 'page') { S.view = { kind: 'page', uid: pg.uid }; }
            S.open.add(m.uid); renderAll();
            const c = $('.card[data-uid="' + m.uid + '"]'); if (c) { c.scrollIntoView({ behavior: 'smooth', block: 'start' }); c.classList.add('flash'); setTimeout(() => c.classList.remove('flash'), 1200); }
            $('#app').classList.remove('show-preview');
        } else if (m.type === 'go') {
            const file = String(m.href || '').split('#')[0], pg = pages().find(q => q.file === file);
            if (pg) { S.view = { kind: 'page', uid: pg.uid }; S.lastPageUid = pg.uid; renderAll(); refreshPreview(); }
        }
    });

    /* ---------- dışa aktarma ---------- */
    function download(blob, name) {
        const a = h('a', { href: URL.createObjectURL(blob), download: name }); document.body.append(a); a.click(); a.remove();
    }
    function dataUrlBytes(u) {
        const bin = atob(u.split(',')[1]), b = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i); return b;
    }
    function exportZip() {
        const d = S.data, files = {}, probs = [];
        const seen = new Set();
        d.pages.forEach(p => { if (seen.has(p.file)) probs.push('"' + p.file + '" adı birden fazla sayfada kullanılıyor.'); seen.add(p.file); });
        d.pages.forEach(p => { const ids = new Set(); p.sections.forEach(s => { if (s.id && ids.has(s.id)) probs.push('"' + p.file + '" sayfasında "' + s.id + '" bağlantı adı tekrar ediyor.'); ids.add(s.id); }); });
        if (probs.some(x => /sayfada kullanılıyor/.test(x))) { alert('İndirme durduruldu:\n\n' + probs.join('\n')); return; }
        if (probs.length && !confirm('Uyarılar:\n\n' + probs.join('\n') + '\n\nYine de indirilsin mi?')) return;

        const built = G.buildSite(d), enc = new TextEncoder();
        const zip = Object.keys(built).map(n => ({ name: n, data: enc.encode(built[n]) }));
        const json = JSON.stringify(d), used = [];
        Object.keys(S.assets).forEach(k => { if (json.indexOf(JSON.stringify(k).slice(1, -1)) >= 0) { zip.push({ name: k, data: dataUrlBytes(S.assets[k]) }); used.push(k); } });

        const now = d.pages.map(p => p.file), removed = (S.baseline || []).filter(f => now.indexOf(f) < 0);
        const note = [
            'KAAFL İHA - GÜNCELLEME NOTLARI', '==============================', '',
            'Bu ZIP\'teki dosyaları GitHub deposuna (kaafl-iha) yükleyin; aynı adlı dosyaların üzerine yazılır.', '',
            'YÜKLENECEK DOSYALAR:', ...zip.map(z => '  - ' + z.name), '',
            removed.length ? 'GITHUB\'DAN ELLE SİLİNECEK DOSYALAR (artık kullanılmıyor):' : 'Silinecek dosya yok.', ...removed.map(f => '  - ' + f), '',
            'Not: css/style.css, js/script.js ve /admin klasörü değişmediği için yüklemenize gerek yoktur.'
        ].join('\r\n');
        zip.push({ name: 'GUNCELLEME-NOTLARI.txt', data: enc.encode(note) });

        const t = new Date(), pad = n => ('0' + n).slice(-2);
        download(G.makeZip(zip), 'kaafl-iha-guncelleme-' + t.getFullYear() + pad(t.getMonth() + 1) + pad(t.getDate()) + '-' + pad(t.getHours()) + pad(t.getMinutes()) + '.zip');
        S.exported = true; updateStatus();
        toast('ZIP indirildi. ' + (removed.length ? 'Silinecek dosyalar GUNCELLEME-NOTLARI.txt içinde.' : 'Dosyaları GitHub\'a yükleyin.'));
    }

    /* ---------- başlangıç ---------- */
    async function start() {
        $('#gate').hidden = true; $('#app').hidden = false;
        const draft = await DB.get('draft');
        if (draft && draft.data) { S.data = normalize(draft.data); S.assets = draft.assets || {}; S.baseline = draft.baseline || []; S.dirty = true; }
        else { S.data = normalize(clone(S.published)); S.baseline = S.data._files || S.data.pages.map(p => p.file); }
        S.view = { kind: 'page', uid: pages()[0].uid }; S.lastPageUid = pages()[0].uid;
        renderAll(); refreshPreview(); updateStatus();

        $('#exportBtn').onclick = exportZip;
        $('#togglePreview').onclick = () => $('#app').classList.toggle('show-preview');
        $('#logoutBtn').onclick = () => { sessionStorage.removeItem('kaaflAuth'); location.reload(); };
        document.querySelectorAll('.seg button').forEach(b => b.onclick = () => {
            document.querySelectorAll('.seg button').forEach(x => x.classList.toggle('on', x === b));
            $('#pvWrap').classList.toggle('mobile', b.dataset.dev === 'mobile');
        });
    }

    async function boot() {
        try { const r = await fetch('../data/site.json?' + Date.now(), { cache: 'no-store' }); if (r.ok) S.published = await r.json(); } catch (e) { }
        if (!S.published || !S.published.pages) S.published = clone(window.KAAFL_DEFAULT);
        const hs = (S.published.settings || {}).adminHash;
        if (!hs || sessionStorage.getItem('kaaflAuth') === hs) return start();
        $('#gate').hidden = false;
        $('#gateForm').addEventListener('submit', e => {
            e.preventDefault();
            if (G.hash($('#gatePw').value) === hs) { sessionStorage.setItem('kaaflAuth', hs); start(); }
            else { $('#gateErr').textContent = 'Şifre yanlış.'; }
        });
    }
    boot();
})();
