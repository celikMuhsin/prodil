/* =====================================================================
   Kurumsal Veli Sunum Paneli — Uygulama Mantığı (Vanilla JS)
   - AES-256-GCM + PBKDF2 (WebCrypto) şifre çözme
   - Açılır menü kurum/sınıf seçimi, Google akan yorumlar, 13 slayt
   - Modal canlı önizleme (X + dışarı + Esc), Görüşme Notu (WhatsApp + Mail)
   ===================================================================== */
(() => {
    'use strict';

    const LOGOLAR = {
        ph: 'assets/panel/img/ph_logo.svg',
        prodil: 'assets/panel/img/prodil_logo.webp'
    };

    const KATEGORILER = {
        kurumsal: 'Kurumsal',
        kazananlar: 'Gurur Tablomuz',
        program: 'Akademik Omurga',
        yayin_deneme: 'Seçkin Kaynaklar & Sınavlar',
        kisiye_ozel: 'Tamamen Yanlışlarından Oluşan Soru Bankası',
        kutuphane: 'Disiplinli Çalışma Ortamı',
        kocluk: 'Kişiye Özel Rehberlik',
        karne: 'Ölçme ve Değerlendirme',
        veli: 'Kayıttan Sonra da Yanınızdayız',
        seminerler: 'Akademik Vizyon',
        dijital: 'Teknoloji Farkı',
        erken_baslangic: 'Erken Kayıt Avantajı',
        ozet_cipa: 'Tek Bakışta',
        fiyat: 'Eğitim Yatırımı'
    };

    const SAKARYA_OKULLAR = [
        'Adapazarı İ.H.L.',
        'Ali Dilmen A.L. (DİL)',
        'Arifiye Kız İ.H.L.',
        'Arifiye Safitürk A.L. (DİL)',
        'Atatürk A.L. (DİL)',
        'Cahit Kıraç A.L. (DİL)',
        'Cemil Meriç Sosyal Bilimler L.',
        'Cevat Ayhan Fen L.',
        'Cumhuriyet A.L. (DİL)',
        'Erol Olçok A.L. (DİL)',
        'Ferizli İsmet Alptekin A.L. (DİL)',
        'Figen Sakallıoğlu A.L.',
        'Güneşler A.L.',
        'Hacı Zehra Akkoç A.L. (DİL)',
        'Halit Evin İ.H.L. (Proje)',
        'Mithatpaşa A.L.',
        'Necmettin Erbakan Fen L.',
        '15 Temmuz Fen L.',
        'Ozanlar A.L. (DİL-12)',
        'Sapanca A.L. (DİL)',
        'Selçuk Esedoğlu A.L. (DİL)',
        'Serdivan A.L. (DİL)',
        'Serdivan İ.H.L.',
        'Şehit Mehmet Öztürk Kız İ.H.L.',
        'Tepekum A.L. (DİL)',
        'TES-İŞ A.L. (DİL)',
        'Vali Mustafa A.L. (DİL)',
        'Yunus Emre A.L. (DİL)'
    ];

    const KAYNAK_AGACI = {
        'Tavsiye': { alt: ['Arkadaş', 'Veli', 'Eski Öğrenci', 'Kardeş / Akraba'], detay: 'Kimin tavsiyesi? (İsteğe bağlı)' },
        'Okul': { alt: ['Öğretmen', 'Rehberlik Servisi', 'Müdür / İdareci', 'Okul İçi Duyuru'], detay: 'Okul / Öğretmen adı (İsteğe bağlı)' },
        'Google': { alt: ['Google Arama', 'Google Haritalar', 'Google Reklamı'] },
        'Web Sitesi': { alt: ['prodil.net', 'sakaryapratikhafiza.com', 'pratikhafiza.com'] },
        'Sosyal Medya': { alt: ['Instagram (Organik)', 'Instagram (Reklam)', 'Facebook (Organik)', 'Facebook (Reklam)', 'YouTube', 'X (Twitter)'] },
        'Kurum Etkinlikleri': { alt: ['Bursluluk Sınavı', 'Deneme Kulübü', 'Tematik Seminer'] },
        'Basılı & Açık Hava': { alt: ['Tabela / Geçerken Gördü', 'Broşür / El İlanı', 'Afiş / Billboard'] },
        'Diğer': { alt: [], detay: 'Nereden ulaştı? (Açıklama)' }
    };

    const OTURUM_ANAHTARI = 'ks_oturum';
    const GORUSMECI_ANAHTARI = 'ks_son_gorusmeci';
    const TASLAK_ANAHTARI = 'ks_not_taslak';
    const BOSTA_KILIT_DK = 45;
    const GUNLER = ['P.tesi', 'Salı', 'Çar', 'Per', 'Cuma', 'C.tesi', 'Pazar'];
    const TV_MODU = new URLSearchParams(location.search).get('tv') === '1';

    let tvPencere = null;
    const tvKanal = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('ks_tv_senkron') : null;

    const varsayilanHesap = () => ({ tip: 'pesin', taksit: 10, indirim: 0, ozelIndirim: 0, pesinat: 0 });
    const bugunIso = (gunEkle = 0) => {
        const d = new Date();
        if (gunEkle) d.setDate(d.getDate() + gunEkle);
        return d.toLocaleDateString('sv-SE');
    };

    const durum = {
        veri: null,
        marka: 'prodil',
        programId: null,
        slayt: 0,
        fiyatAcik: false,
        wpModu: false,
        hesap: varsayilanHesap()
    };

    let bostaZamanlayici = null;
    let fareZamanlayici = null;

    /* -----------------------------------------------------------------
       Yardımcılar
       ----------------------------------------------------------------- */
    const $ = (s, k = document) => k.querySelector(s);
    const kacis = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const tl = (n) => new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 0 }).format(Math.round(n)) + ' ₺';
    const sayiTr = (n) => new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 0 }).format(Math.round(n));

    const IKONLAR = {
        kilit: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
        acik: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/>',
        ekran: '<path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/>',
        cikis: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
        tik: '<polyline points="20 6 9 17 4 12"/>',
        sol: '<polyline points="15 18 9 12 15 6"/>',
        sag: '<polyline points="9 18 15 12 9 6"/>',
        kitap: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
        saat: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
        kisi: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
        grafik: '<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>',
        mesaj: '<path d="M22 16.92V21a1 1 0 0 1-1.1 1A19.8 19.8 0 0 1 2 3.1 1 1 0 0 1 3 2h4.1a1 1 0 0 1 1 .75l1 4a1 1 0 0 1-.29 1L7 9.6a16 16 0 0 0 7.4 7.4l1.85-1.8a1 1 0 0 1 1-.29l4 1a1 1 0 0 1 .75 1z"/>',
        ampul: '<path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.2 1 2V17h6v-.3c0-.8.4-1.5 1-2A7 7 0 0 0 12 2z"/>',
        dunya: '<circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
        hedef: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
        dolap: '<rect x="4" y="2" width="16" height="20" rx="2"/><line x1="12" y1="2" x2="12" y2="22"/><line x1="9" y1="11" x2="9" y2="13"/><line x1="15" y1="11" x2="15" y2="13"/>',
        dis: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>',
        kalem: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
        mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
        menu: '<line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>',
        kelime: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
        kapat: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
        tv: '<rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>',
        whatsapp: '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>'
    };
    const ikon = (ad) => `<svg class="ikon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IKONLAR[ad] || ''}</svg>`;

    /* -----------------------------------------------------------------
       Count-up (Sayı animasyonu)
       ----------------------------------------------------------------- */
    function sayaclariOynat(kok) {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        kok.querySelectorAll('[data-sayac]').forEach((el) => {
            const ham = el.dataset.sayac;
            const eslesme = ham.match(/^([^\d]*)(\d+(?:[.,]\d+)?)(.*)$/);
            if (!eslesme) return;
            const [, on, sayiStr, son] = eslesme;
            const ondalik = sayiStr.includes('.') && !/^\d{1,3}\.\d{3}/.test(sayiStr);
            const hedef = ondalik ? parseFloat(sayiStr) : parseInt(sayiStr.replace(/\./g, ''), 10);
            if (!Number.isFinite(hedef) || hedef === 0) return;
            const sure = 540;
            const baslangic = performance.now();
            const adim = (t) => {
                const p = Math.min(1, (t - baslangic) / sure);
                const e = 1 - Math.pow(1 - p, 3);
                const deger = hedef * e;
                const bicimli = ondalik ? deger.toFixed(1) : (sayiStr.includes('.') ? sayiTr(deger) : String(Math.round(deger)));
                el.textContent = on + bicimli + son;
                if (p < 1) requestAnimationFrame(adim);
                else el.textContent = ham;
            };
            requestAnimationFrame(adim);
        });
    }

    /* -----------------------------------------------------------------
       Kriptografi (WebCrypto)
       ----------------------------------------------------------------- */
    const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

    async function veriyiCoz(sifre, paket) {
        if (!window.crypto?.subtle) throw new Error('GUVENLI_BAGLAM');
        const malzeme = await crypto.subtle.importKey('raw', new TextEncoder().encode(sifre), 'PBKDF2', false, ['deriveKey']);
        const anahtar = await crypto.subtle.deriveKey(
            { name: 'PBKDF2', salt: b64(paket.salt), iterations: paket.iterasyon, hash: 'SHA-256' },
            malzeme,
            { name: 'AES-GCM', length: 256 },
            false,
            ['decrypt']
        );
        const acik = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(paket.iv) }, anahtar, b64(paket.veri));
        return JSON.parse(new TextDecoder().decode(acik));
    }

    /* -----------------------------------------------------------------
       Giriş / Kilit
       ----------------------------------------------------------------- */
    async function girisYap(sifre, sessiz = false) {
        const btn = $('#giris-btn');
        const hata = $('#giris-hata');
        if (!window.SUNUM_SIFRELI) {
            hata.textContent = 'Şifreli veri dosyası bulunamadı.';
            return false;
        }
        btn.disabled = true;
        btn.textContent = 'Şifre çözülüyor…';
        hata.textContent = '';
        try {
            durum.veri = await veriyiCoz(sifre, window.SUNUM_SIFRELI);
            sessionStorage.setItem(OTURUM_ANAHTARI, sifre);
            uygulamayiBaslat();
            return true;
        } catch (e) {
            sessionStorage.removeItem(OTURUM_ANAHTARI);
            if (!sessiz) {
                hata.textContent = e.message === 'GUVENLI_BAGLAM'
                    ? 'Tarayıcı güvenli bağlam gerektiriyor (https veya yerel dosya).'
                    : 'Şifre hatalı. Lütfen tekrar deneyin.';
                const kart = $('#giris-form');
                kart.classList.remove('titre');
                void kart.offsetWidth;
                kart.classList.add('titre');
            }
            return false;
        } finally {
            btn.disabled = false;
            btn.textContent = 'Giriş Yap';
        }
    }

    function kilitle() {
        if (!TV_MODU) tvMesajYolla({ tip: 'TV_KILITLE' });
        sessionStorage.removeItem(OTURUM_ANAHTARI);
        sessionStorage.removeItem(TASLAK_ANAHTARI);
        durum.veri = null;
        durum.fiyatAcik = false;
        durum.wpModu = false;
        durum.hesap = varsayilanHesap();
        window.KurumsalWpAraci?.sifirla();
        webModalKapat();
        sunumModundanCik();
        document.body.classList.remove('cekmece-acik', 'not-acik', 'menu-acik', 'wp-modu');
        $('#uygulama').innerHTML = '';
        $('#uygulama').hidden = true;
        $('#giris').hidden = false;
        $('#sifre').value = '';
        $('#sifre').focus();
        clearTimeout(bostaZamanlayici);
    }

    function bostaSayaciniSifirla() {
        clearTimeout(bostaZamanlayici);
        if (durum.veri) bostaZamanlayici = setTimeout(kilitle, BOSTA_KILIT_DK * 60 * 1000);
    }

    /* -----------------------------------------------------------------
       Durum yardımcıları
       ----------------------------------------------------------------- */
    const marka = () => durum.veri.markalar[durum.marka];
    const programlar = () => durum.veri.programlar.filter((p) => p.marka === durum.marka);
    const program = () => programlar().find((p) => p.id === durum.programId) || programlar()[0];
    const slaytlar = () => {
        const p = program();
        let no = 0;
        return durum.veri.slaytSirasi
            .filter((x) => x.kod !== 'erken_baslangic' || Boolean(p?.erkenBaslangic))
            .map((x) => ({
                ...x,
                no: ++no,
                baslik: (x.kod === 'erken_baslangic' && p?.erkenBaslangic?.baslik) ? p.erkenBaslangic.baslik : x.baslik
            }));
    };

    function temayiUygula() {
        const r = marka().renkler;
        const kok = document.documentElement.style;
        kok.setProperty('--marka', r.ana);
        kok.setProperty('--marka-koyu', r.koyu);
        kok.setProperty('--vurgu', r.vurgu);
    }

    /* -----------------------------------------------------------------
       2. Ekran (TV) Canlı Senkronizasyonu
       ----------------------------------------------------------------- */
    function tvAcikMi() {
        return Boolean(tvPencere && !tvPencere.closed);
    }

    function tvButonGuncelle() {
        const btn = $('#tv-btn');
        if (!btn) return;
        const acik = tvAcikMi();
        btn.classList.toggle('tv-aktif', acik);
        const yazi = btn.querySelector('.yazi');
        if (yazi) yazi.textContent = acik ? 'TV Açık' : 'TV Ekranı';
    }

    function tvMesajYolla(mesaj) {
        if (TV_MODU) return;
        try { if (tvAcikMi()) tvPencere.postMessage(mesaj, '*'); } catch (_) { /* ignore */ }
        try { tvKanal?.postMessage(mesaj); } catch (_) { /* ignore */ }
    }

    function tvDurumGonder(tamVeri = false) {
        if (TV_MODU || !durum.veri) return;
        tvMesajYolla({
            tip: 'TV_GUNCELLE',
            marka: durum.marka,
            programId: durum.programId,
            slayt: durum.slayt,
            fiyatAcik: durum.fiyatAcik,
            hesap: { ...durum.hesap },
            ...(tamVeri ? { veri: durum.veri } : {})
        });
    }

    function tvPencereAc() {
        if (TV_MODU) return;
        if (tvAcikMi()) {
            tvPencere.focus();
            tvDurumGonder(true);
            tvButonGuncelle();
            return;
        }
        const u = new URL(location.href);
        u.searchParams.set('tv', '1');
        tvPencere = window.open(u.toString(), 'prodil_tv_ekran', 'width=1280,height=720,menubar=no,toolbar=no,location=no,status=no');
        if (!tvPencere) {
            alert('Tarayıcı yeni pencereyi engelledi. Lütfen adres çubuğundan açılır pencerelere izin verip tekrar deneyin.');
            return;
        }
        tvButonGuncelle();
        const kontrol = setInterval(() => {
            if (!tvAcikMi()) {
                clearInterval(kontrol);
                tvPencere = null;
                tvButonGuncelle();
            }
        }, 1200);
    }

    function tvCiz() {
        if (!durum.veri) return;
        temayiUygula();
        const m = marka();
        const p = program();
        const liste = slaytlar();
        const s = liste[Math.max(0, Math.min(durum.slayt, liste.length - 1))];
        const sahne = $('#sahne');
        if (!sahne || !s) return;
        sahne.innerHTML = slaytCerceve(s, m, p);
        sayaclariOynat(sahne);
        if (s.kod === 'fiyat' && durum.fiyatAcik) hesapla();
    }

    function tvModunuBaslat() {
        document.body.classList.add('tv-modu', 'sunum-modu');
        $('#giris').hidden = true;
        const uyg = $('#uygulama');
        uyg.hidden = false;
        uyg.innerHTML = `
            <main class="sahne-alan">
                <div class="sahne" id="sahne" aria-live="polite">
                    <div class="tv-bekleme">
                        <h3>TV Sunum Ekranı Hazır</h3>
                        <p>Bu pencereyi duvardaki TV ekranına sürükleyip <strong>F11</strong> ile tam ekran yapın.<br>Bilgisayardan yaptığınız tüm slayt değişiklikleri buraya anlık yansır; görüşme notlarınız görünmez.</p>
                        <button type="button" class="tv-tam-btn" id="tv-tam-btn">Tam Ekran Yap</button>
                    </div>
                </div>
            </main>
            <div class="tv-ipucu" id="tv-ipucu">
                <button type="button" id="tv-tam-mini">Tam Ekran (F11)</button>
            </div>
            <div class="web-modal-perde" id="web-modal-perde">
                <div class="web-modal">
                    <div class="web-modal-ust">
                        <div><strong id="web-modal-baslik">prodil.net</strong><span id="web-modal-url"></span></div>
                    </div>
                    <iframe id="web-modal-iframe" class="web-modal-iframe" title="Canlı önizleme"></iframe>
                </div>
            </div>`;

        const tamEkranAc = () => document.documentElement.requestFullscreen?.().catch(() => {});
        uyg.addEventListener('click', (e) => {
            if (e.target.id === 'tv-tam-btn' || e.target.id === 'tv-tam-mini') tamEkranAc();
        });

        const mesajIsle = (m) => {
            if (!m || typeof m !== 'object') return;
            if (m.tip === 'TV_GUNCELLE') {
                if (m.veri) durum.veri = m.veri;
                if (m.marka) durum.marka = m.marka;
                if (m.programId) durum.programId = m.programId;
                if (typeof m.slayt === 'number') durum.slayt = m.slayt;
                if (typeof m.fiyatAcik === 'boolean') durum.fiyatAcik = m.fiyatAcik;
                if (m.hesap) durum.hesap = { ...m.hesap };
                tvCiz();
            } else if (m.tip === 'TV_WEB_AC') {
                webModalAc(m.url, m.baslik);
            } else if (m.tip === 'TV_WEB_KAPAT') {
                webModalKapat();
            } else if (m.tip === 'TV_KILITLE') {
                durum.veri = null;
                webModalKapat();
                const sahne = $('#sahne');
                if (sahne) sahne.innerHTML = '<div class="tv-bekleme"><h3>Oturum Kilitlendi</h3><p>Ana ekrandan tekrar giriş yapıldığında sunum kaldığı yerden devam eder.</p></div>';
            }
        };

        window.addEventListener('message', (e) => mesajIsle(e.data));
        if (tvKanal) tvKanal.onmessage = (e) => mesajIsle(e.data);

        const hazirBildir = () => {
            try { window.opener?.postMessage({ tip: 'TV_HAZIR' }, '*'); } catch (_) { /* ignore */ }
            try { tvKanal?.postMessage({ tip: 'TV_HAZIR' }); } catch (_) { /* ignore */ }
        };
        hazirBildir();
        setTimeout(() => { if (!durum.veri) hazirBildir(); }, 450);

        window.addEventListener('beforeunload', () => {
            try { window.opener?.postMessage({ tip: 'TV_KAPANDI' }, '*'); } catch (_) { /* ignore */ }
            try { tvKanal?.postMessage({ tip: 'TV_KAPANDI' }); } catch (_) { /* ignore */ }
        });
    }

    /* -----------------------------------------------------------------
       Canlı Web Penceresi (Modal — X + dışarı + Esc tam çalışır)
       ----------------------------------------------------------------- */
    function webModalAc(url, baslikMetin) {
        const modal = $('#web-modal-perde');
        if (!modal) return;
        $('#web-modal-baslik').textContent = baslikMetin || 'prodil.net';
        $('#web-modal-url').textContent = url.replace(/^https?:\/\//, '');
        const dis = $('#web-modal-dis');
        if (dis) dis.href = url;
        $('#web-modal-iframe').src = url;
        document.body.classList.add('web-modal-acik');
        if (!TV_MODU) tvMesajYolla({ tip: 'TV_WEB_AC', url, baslik: baslikMetin });
    }

    function webModalKapat() {
        document.body.classList.remove('web-modal-acik');
        const ifr = $('#web-modal-iframe');
        if (ifr) ifr.src = 'about:blank';
        if (!TV_MODU) tvMesajYolla({ tip: 'TV_WEB_KAPAT' });
    }

    /* -----------------------------------------------------------------
       Görüşme Notu Raporu (WhatsApp / E-posta / Kopyala)
       ----------------------------------------------------------------- */
    function odemeOzetiHesapla() {
        const f = program().fiyat;
        const h = durum.hesap;
        const taban = h.tip === 'pesin' ? f.pesin : f.taksitli;
        const bursIndirim = taban * (h.indirim / 100);
        const bursSonrasi = Math.max(0, taban - bursIndirim);
        const ozelIndirim = Math.min(Math.max(0, Number(h.ozelIndirim) || 0), bursSonrasi);
        const toplam = Math.max(0, bursSonrasi - ozelIndirim);
        const pesinat = h.tip === 'taksit' ? Math.min(Math.max(0, Number(h.pesinat) || 0), toplam) : 0;
        const aylik = h.tip === 'taksit' ? (toplam - pesinat) / h.taksit : 0;
        return { tip: h.tip, taksit: h.taksit, taban, indirimOran: h.indirim, bursIndirim, ozelIndirim, pesinat, aylik, toplam };
    }

    function kaynakMetniOku() {
        const ana = $('#not-kaynak')?.value || '';
        if (!ana) return '';
        const altEl = $('#not-kaynak-alt');
        const alt = altEl?.value || '';
        const altDiger = ($('#not-kaynak-alt-diger')?.value || '').trim();
        const detay = ($('#not-kaynak-detay')?.value || '').trim();
        let metin = ana;
        if (alt === '__diger__') {
            metin += altDiger ? ` › ${altDiger}` : ' › Diğer';
        } else if (alt) {
            metin += ` › ${alt}`;
        }
        if (detay) metin += ` (${detay})`;
        return metin;
    }

    function gorusmeciMetniOku() {
        const sec = $('#not-gorusmeci')?.value || '';
        if (sec === '__diger__') return ($('#not-gorusmeci-diger')?.value || '').trim();
        return sec;
    }

    function okulBicimliHtml(ad) {
        return kacis(ad).replace(/(\(DİL(?:-\d+)?\))/g, '<span class="dil-sari">$1</span>');
    }

    function programKisaBaslik(m, p) {
        return `${m.kisaAd} — ${p.ad.replace(/^PRODİL\s+/i, '')}`;
    }

    function hizaliSatir(etiket, deger = '', genislik = 20, hizala = true) {
        const bosluk = hizala ? ' '.repeat(Math.max(1, genislik - etiket.length)) : '';
        return `${etiket}${bosluk}: ${deger}`;
    }

    function okulMetniOku() {
        const sec = $('#not-okul')?.value || '';
        if (sec === '__diger__') return ($('#not-okul-diger')?.value || '').trim();
        return sec;
    }

    function trTelefonFormatla(ham) {
        let d = String(ham || '').replace(/\D/g, '');
        if (!d) return '';
        if (d.startsWith('0')) d = '90' + d.slice(1);
        else if (d.length === 10 && d.startsWith('5')) d = '90' + d;
        return d;
    }

    function trBasHarfBuyut(metin) {
        return String(metin || '').trim().replace(/\s+/g, ' ').split(' ').map((k) => {
            if (!k) return '';
            return k[0].toLocaleUpperCase('tr-TR') + k.slice(1).toLocaleLowerCase('tr-TR');
        }).join(' ');
    }

    function trTelefonGosterim(ham) {
        let d = String(ham || '').replace(/\D/g, '');
        if (!d) return '';
        if (d.startsWith('90') && d.length > 10) d = d.slice(2);
        if (d.startsWith('5')) d = '0' + d;
        d = d.slice(0, 11);
        const parcalar = [d.slice(0, 4), d.slice(4, 7), d.slice(7, 9), d.slice(9, 11)].filter(Boolean);
        return parcalar.join(' ');
    }

    async function veliyeOzetGonder() {
        const telHam = ($('#not-tel-veli')?.value || '').trim() || ($('#not-tel-ogrenci')?.value || '').trim();
        const no = trTelefonFormatla(telHam);
        if (!no || no.length !== 12) {
            alert('Veliye özet göndermek için lütfen geçerli bir Veli veya Öğrenci telefon numarası girin (Örn. 05XX XXX XX XX).');
            $('#not-tel-veli')?.focus();
            return;
        }
        const m = marka();
        const p = program();
        const o = odemeOzetiHesapla();
        const meta = durum.veri.meta;
        const fiyatDahil = Boolean($('#not-veli-fiyat-dahil')?.checked);
        const veli = ($('#not-veli')?.value || '').trim();
        const hitap = veli ? `Sayın ${veli},` : 'Sayın Velimiz,';
        const bugun = new Date().toLocaleDateString('tr-TR');
        const satirlar = [
            hitap,
            `Bugün ${m.ad} kurumumuzu ziyaret ettiğiniz için teşekkür ederiz.`,
            '',
            `*GÖRÜŞÜLEN PROGRAM*`,
            `*${p.ad}* (${meta.sezon} Sezonu)`,
            `- Haftalık ${p.haftalikToplamSaat} saat yüz yüze ders (Yıllık ~${sayiTr(p.yillikTahminiSaat)} saat)`,
            ...(p.erkenBaslangic ? [`- ${p.erkenBaslangic.baslik} (${p.erkenBaslangic.tarihAraligi} • Haftada ${p.erkenBaslangic.haftalikDers} ders — Pakete Dahil)`] : []),
            `- Her hafta deneme sınavı`,
            `- ${p.ozetDenemeEtiketi || 'Kurumsal ve Türkiye Geneli denemeler'}`,
            `- Kişiye Özel Basılı Soru Bankası (yanlışlara özel)`,
            `- Hafta içi 22:00'a kadar öğretmen eşliğinde Kütüphane (Gece Kampüsü) & Kişiye Özel Dolap`,
            `- Bireysel Koçluk, Ayrıntılı Karne (K12), Veli Bilgilendirme & Seminerler`
        ];
        if (durum.marka === 'prodil') {
            satirlar.push(`- Bireysel Veli Toplantıları & prodil.net 7/24 Dijital Çalışma Odası`);
        }
        if (fiyatDahil) {
            satirlar.push(
                '',
                `*KONUŞULAN ÖDEME PLANI*`,
                `- Seçenek: ${o.tip === 'pesin' ? 'Peşin' : `${o.taksit} Taksit`}`
            );
            if (o.indirimOran) satirlar.push(`- Burs İndirimi: %${o.indirimOran}`);
            if (o.ozelIndirim) satirlar.push(`- Kurumsal Özel Avantaj: - ${tl(o.ozelIndirim)}`);
            if (o.tip === 'taksit' && o.pesinat) satirlar.push(`- Peşinat: ${tl(o.pesinat)}`);
            if (o.tip === 'taksit') satirlar.push(`- Aylık Taksit: ${o.taksit} x ${tl(o.aylik)}`);
            satirlar.push(
                `- *Toplam Eğitim Yatırımı: ${tl(o.toplam)}*`,
                '',
                `_Bu plan görüşme tarihi (${bugun}) itibarıyla güncel sezon koşullarına göre hazırlanmıştır._`
            );
        } else {
            satirlar.push(
                '',
                `_Size özel ödeme seçeneklerimiz, burs ve erken kayıt avantajlarımız için kurumumuzda görüşmekten mutluluk duyarız._`
            );
        }
        satirlar.push(
            '',
            `${m.ad}`,
            `Tel: ${m.telefon} • ${m.web}`,
            `${meta.kurumAdres}`,
            'Başarı dolu bir sezon dileriz.'
        );
        const metin = satirlar.join('\r\n');

        // Görseli arka planda üret: Mobilde tek tıkla paylaş, HTTPS'te panoya kopyala, file:// ise otomatik PNG indir
        try {
            const blob = await programGorseliOlustur(fiyatDahil);
            if (blob) {
                const dosyaAdi = `${m.id}_${p.id}_ozet.png`;
                const dosya = new File([blob], dosyaAdi, { type: 'image/png' });
                const mobilMi = /Android|iPhone|iPad/i.test(navigator.userAgent);
                if (mobilMi && navigator.canShare && navigator.canShare({ files: [dosya] })) {
                    await navigator.share({ files: [dosya], text: metin, title: `${m.kisaAd} — ${p.ad}` });
                    return;
                }
                const btn = $('#not-veli-wp-btn');
                const kopyaBasarili = async () => {
                    if (!navigator.clipboard || !window.ClipboardItem) return false;
                    try {
                        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
                        if (btn) {
                            const eski = btn.innerHTML;
                            btn.textContent = '✓ Görsel Panoda (Ctrl+V)';
                            setTimeout(() => { btn.innerHTML = eski; }, 3500);
                        }
                        return true;
                    } catch (_) {
                        return false;
                    }
                };
                if (!(await kopyaBasarili())) {
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = dosyaAdi;
                    a.click();
                    setTimeout(() => URL.revokeObjectURL(url), 1500);
                    if (btn) {
                        const eski = btn.innerHTML;
                        btn.textContent = '✓ PNG İndirildi';
                        setTimeout(() => { btn.innerHTML = eski; }, 3000);
                    }
                }
            }
        } catch (_) { /* Metinle devam et */ }

        $('#not-veli-wp-btn')?.classList.add('gonderildi');
        window.open(`https://wa.me/${no}?text=${encodeURIComponent(metin)}`, '_blank', 'noopener');
    }

    /* -----------------------------------------------------------------
       HD Program & Ödeme Özet Görseli Üretici (Canvas PNG — Ctrl+V / İndir)
       Sağ üstte "Akademik Omurga" yerine Kurum Programı + Sezon yazar!
       ----------------------------------------------------------------- */
    function yuvarlakKutu(ctx, x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r);
        ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r);
        ctx.arcTo(x, y, x + w, y, r);
        ctx.closePath();
    }

    async function programGorseliOlustur(fiyatDahil = true) {
        const m = marka();
        const p = program();
        const o = odemeOzetiHesapla();
        const meta = durum.veri.meta;

        const odemeSatir = [
            ['Ödeme Seçeneği', o.tip === 'pesin' ? 'Peşin Ödeme' : `${o.taksit} Taksit`],
            ['Liste Fiyatı', tl(o.taban)]
        ];
        if (o.indirimOran) odemeSatir.push([`Burs İndirimi (%${o.indirimOran})`, `- ${tl(o.bursIndirim)}`]);
        if (o.ozelIndirim) odemeSatir.push(['Kurumsal Özel Avantaj', `- ${tl(o.ozelIndirim)}`]);
        if (o.tip === 'taksit' && o.pesinat) odemeSatir.push(['Peşinat', tl(o.pesinat)]);
        if (o.tip === 'taksit') odemeSatir.push(['Aylık Taksit', `${o.taksit} x ${tl(o.aylik)}`]);

        const W = 1400;
        const bransSatir = Math.ceil(p.branslar.length / 2);
        const bransYukseklik = bransSatir * 58 + 30;
        const ortaYukseklik = Math.max(390, 140 + bransYukseklik);
        const altH = Math.max(205, 118 + odemeSatir.length * 24);
        const altImzaH = 44;
        const H = 175 + ortaYukseklik + 26 + altH + altImzaH + 20;

        const c = document.createElement('canvas');
        c.width = W;
        c.height = H;
        const ctx = c.getContext('2d');
        const ana = m.renkler.ana;
        const koyu = m.renkler.koyu;
        const vurgu = m.renkler.vurgu;

        // Beyaz zemin + üst çift renkli şerit
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = ana;
        ctx.fillRect(0, 0, W * 0.7, 9);
        ctx.fillStyle = vurgu;
        ctx.fillRect(W * 0.7, 0, W * 0.3, 9);

        // Logo yükle (yerel file:// harici görselde canvas güvenlik kilidini tetikleme)
        const logoSrc = LOGOLAR[durum.marka];
        const logoYuklenebilir = location.protocol !== 'file:' || logoSrc.startsWith('data:');
        const logoImg = logoYuklenebilir ? await new Promise((res) => {
            const im = new Image();
            im.onload = () => res(im);
            im.onerror = () => res(null);
            im.src = logoSrc;
        }) : null;
        if (logoImg && logoImg.naturalWidth && logoImg.naturalHeight) {
            const oran = logoImg.naturalWidth / logoImg.naturalHeight;
            let lh = 56;
            let lw = oran * lh;
            if (lw > 280) { lw = 280; lh = lw / oran; }
            ctx.drawImage(logoImg, 54, 30 + (56 - lh) / 2, lw, lh);
        } else {
            ctx.fillStyle = koyu;
            ctx.font = '800 30px Inter, Segoe UI, sans-serif';
            ctx.fillText(m.kisaAd, 54, 68);
        }

        // Sağ üst: "Akademik Omurga" YOK — sadece Program & Sezon etiketi!
        const temizProg = p.ad.replace(/^PRODİL\s+/i, '');
        const ustEtiket = `${temizProg}  •  ${meta.sezon} Sezonu`;
        ctx.font = '700 18px Inter, Segoe UI, sans-serif';
        const etW = ctx.measureText(ustEtiket).width + 36;
        yuvarlakKutu(ctx, W - 54 - etW, 38, etW, 40, 20);
        ctx.fillStyle = '#f1f5fb';
        ctx.fill();
        ctx.strokeStyle = '#dbe4f0';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = ana;
        ctx.textAlign = 'center';
        ctx.fillText(ustEtiket, W - 54 - etW / 2, 64);

        // Üst ayırıcı çizgi + Ana Başlık
        ctx.strokeStyle = '#edf1f7';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(54, 102);
        ctx.lineTo(W - 54, 102);
        ctx.stroke();

        ctx.textAlign = 'left';
        ctx.fillStyle = koyu;
        ctx.font = '900 38px Inter, Segoe UI, sans-serif';
        ctx.fillText('Haftalık Ders Programı', 54, 152);

        // ORTA BÖLÜM: Sol Koyu Mavi 30 Saat Kartı
        const ortaY = 175;
        const solW = 290;
        yuvarlakKutu(ctx, 54, ortaY, solW, ortaYukseklik, 18);
        const grd = ctx.createLinearGradient(54, ortaY, 54 + solW, ortaY + ortaYukseklik);
        grd.addColorStop(0, ana);
        grd.addColorStop(1, koyu);
        ctx.fillStyle = grd;
        ctx.fill();

        const solMidX = 54 + solW / 2;
        const solMidY = ortaY + ortaYukseklik / 2;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 94px Inter, Segoe UI, sans-serif';
        ctx.fillText(String(p.haftalikToplamSaat), solMidX, solMidY - 12);
        ctx.font = '700 20px Inter, Segoe UI, sans-serif';
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.fillText('saat / hafta ders', solMidX, solMidY + 24);
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.beginPath();
        ctx.moveTo(solMidX - 78, solMidY + 48);
        ctx.lineTo(solMidX + 78, solMidY + 48);
        ctx.stroke();
        ctx.font = '700 17px Inter, Segoe UI, sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.fillText('+ Her hafta deneme sınavı', solMidX, solMidY + 80);
        ctx.font = '600 17px Inter, Segoe UI, sans-serif';
        ctx.fillStyle = 'rgba(255,255,255,0.88)';
        ctx.fillText(`Yıllık ~${sayiTr(p.yillikTahminiSaat)} saat ders`, solMidX, solMidY + 108);

        // Sağ Üst: 7 Gün Kutuları
        const sagX = 54 + solW + 26;
        const sagW = W - 54 - sagX;
        const gunGap = 10;
        const gunW = (sagW - gunGap * 6) / 7;
        const gunH = 92;
        GUNLER.forEach((g, i) => {
            const gx = sagX + i * (gunW + gunGap);
            const v = p.gunler[g];
            const hs = g === 'C.tesi' || g === 'Pazar';
            const sinav = v === 'Sınav';
            yuvarlakKutu(ctx, gx, ortaY, gunW, gunH, 12);
            ctx.fillStyle = sinav ? '#fff1f2' : (hs ? '#eaf2ff' : (v ? '#f6f8fc' : '#fafbfd'));
            ctx.fill();
            ctx.strokeStyle = sinav ? '#fecdd3' : (hs ? '#c7dcff' : '#e2e8f1');
            ctx.lineWidth = 1.5;
            ctx.stroke();
            // Üst renkli şerit
            ctx.fillStyle = sinav ? vurgu : (hs ? ana : '#cbd5e1');
            ctx.fillRect(gx + 10, ortaY, gunW - 20, 4);

            const cx = gx + gunW / 2;
            ctx.textAlign = 'center';
            ctx.font = '700 13px Inter, Segoe UI, sans-serif';
            ctx.fillStyle = sinav ? vurgu : (hs ? ana : '#5d6a83');
            ctx.fillText(g.toUpperCase(), cx, ortaY + 26);

            if (sinav) {
                ctx.font = '900 19px Inter, Segoe UI, sans-serif';
                ctx.fillStyle = vurgu;
                ctx.fillText('SINAV', cx, ortaY + 57);
                ctx.font = '700 12px Inter, Segoe UI, sans-serif';
                ctx.fillStyle = '#b91c1c';
                ctx.fillText('Deneme', cx, ortaY + 78);
            } else if (!v) {
                ctx.font = '800 24px Inter, Segoe UI, sans-serif';
                ctx.fillStyle = '#c3ccdb';
                ctx.fillText('—', cx, ortaY + 60);
            } else {
                ctx.font = '900 28px Inter, Segoe UI, sans-serif';
                ctx.fillStyle = ana;
                ctx.fillText(String(v), cx, ortaY + 58);
                ctx.font = '600 12px Inter, Segoe UI, sans-serif';
                ctx.fillStyle = hs ? ana : '#5d6a83';
                ctx.fillText(hs ? 'saat • H.Sonu' : 'saat', cx, ortaY + 78);
            }
        });

        // Branş Bazlı Dersler Başlık + Özet
        const bransY0 = ortaY + gunH + 34;
        ctx.textAlign = 'left';
        ctx.fillStyle = koyu;
        ctx.font = '800 19px Inter, Segoe UI, sans-serif';
        ctx.fillText('Branş Bazlı Dersler', sagX, bransY0);

        const dilSaat = p.branslar.filter((b) => b.ders.startsWith('YDT')).reduce((t, b) => t + b.saat, 0);
        const genelSaat = p.haftalikToplamSaat - dilSaat;
        ctx.textAlign = 'right';
        ctx.font = '700 15px Inter, Segoe UI, sans-serif';
        ctx.fillStyle = '#5d6a83';
        const bransOzetYazi = (dilSaat && genelSaat)
            ? `TYT: ${genelSaat} saat   •   YDT: ${dilSaat} saat`
            : (dilSaat ? `YDT: ${dilSaat} saat   •   ${p.branslar.length} modül` : `${p.branslar.length} branş`);
        ctx.fillText(bransOzetYazi, W - 54, bransY0);

        // Branş Kartları (2 sütun)
        const bGapX = 16;
        const bGapY = 10;
        const bW = (sagW - bGapX) / 2;
        const bH = 48;
        p.branslar.forEach((b, i) => {
            const col = i % 2;
            const row = Math.floor(i / 2);
            const bx = sagX + col * (bW + bGapX);
            const by = bransY0 + 14 + row * (bH + bGapY);
            const isDil = b.ders.startsWith('YDT');

            yuvarlakKutu(ctx, bx, by, bW, bH, 10);
            ctx.fillStyle = '#f4f7fb';
            ctx.fill();
            ctx.strokeStyle = '#e2e8f1';
            ctx.lineWidth = 1.2;
            ctx.stroke();

            // Alt renkli ışık şeridi
            ctx.fillStyle = isDil ? vurgu : ana;
            ctx.fillRect(bx + 8, by + bH - 4, bW - 16, 4);

            ctx.textAlign = 'left';
            ctx.fillStyle = '#21304d';
            ctx.font = '700 15.5px Inter, Segoe UI, sans-serif';
            const rW = 68;
            ctx.fillText(b.ders, bx + 16, by + 29, bW - rW - 34);

            // Sağ saat rozeti
            yuvarlakKutu(ctx, bx + bW - rW - 12, by + 10, rW, 26, 13);
            ctx.fillStyle = isDil ? vurgu : ana;
            ctx.fill();
            ctx.textAlign = 'center';
            ctx.fillStyle = '#ffffff';
            ctx.font = '800 13.5px Inter, Segoe UI, sans-serif';
            ctx.fillText(`${b.saat} saat`, bx + bW - rW / 2 - 12, by + 28);
        });

        // ALT BÖLÜM: Sol Ekosistem Özeti + Sağ Konuşulan Ödeme Planı
        const altY = ortaY + ortaYukseklik + 26;
        const altSolW = Math.round((W - 108 - 22) * 0.56);
        const altSagX = 54 + altSolW + 22;
        const altSagW = W - 54 - altSagX;

        yuvarlakKutu(ctx, 54, altY, altSolW, altH, 16);
        ctx.fillStyle = '#f4f7fb';
        ctx.fill();
        ctx.strokeStyle = '#e2e8f1';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.textAlign = 'left';
        ctx.fillStyle = koyu;
        ctx.font = '800 18px Inter, Segoe UI, sans-serif';
        ctx.fillText('Pakete Dahil Kurumsal Ekosistem', 78, altY + 34);

        const eko = [
            p.ozetDenemeEtiketi || 'Kurumsal & Türkiye Geneli Denemeler',
            'Kişiye Özel Basılı Soru Bankası (yanlışlara özel)',
            'Hafta içi 22:00’a kadar Kütüphane (Gece Kampüsü) & Dolap',
            'Bireysel Koçluk, Ayrıntılı Karne (K12) & Veli Bilgilendirme',
            durum.marka === 'prodil'
                ? 'Bireysel Veli Toplantıları, Seminerler & prodil.net Çalışma Odası'
                : 'Yıl İçi Tematik Seminerler (en az 4 adet pakete dahil)'
        ];
        ctx.font = '600 14.5px Inter, Segoe UI, sans-serif';
        eko.forEach((satir, i) => {
            const sy = altY + 64 + i * 26;
            ctx.fillStyle = vurgu;
            ctx.fillText('✓', 78, sy);
            ctx.fillStyle = '#26344f';
            ctx.fillText(satir, 100, sy, altSolW - 60);
        });

        // Sağ Ödeme Planı Kartı (fiyatDahil kapalıysa fiyatsız kurumsal davet kartı!)
        yuvarlakKutu(ctx, altSagX, altY, altSagW, altH, 16);
        ctx.fillStyle = grd;
        ctx.fill();

        if (fiyatDahil) {
            ctx.textAlign = 'left';
            ctx.fillStyle = 'rgba(255,255,255,0.78)';
            ctx.font = '800 13px Inter, Segoe UI, sans-serif';
            ctx.fillText('KONUŞULAN ÖDEME PLANI', altSagX + 26, altY + 34);

            let oy = altY + 62;
            odemeSatir.forEach(([k, v]) => {
                ctx.textAlign = 'left';
                ctx.font = '500 15px Inter, Segoe UI, sans-serif';
                ctx.fillStyle = 'rgba(255,255,255,0.85)';
                ctx.fillText(k, altSagX + 26, oy);
                ctx.textAlign = 'right';
                ctx.font = '700 15px Inter, Segoe UI, sans-serif';
                ctx.fillStyle = '#ffffff';
                ctx.fillText(v, altSagX + altSagW - 26, oy);
                oy += 24;
            });

            ctx.strokeStyle = 'rgba(255,255,255,0.22)';
            ctx.beginPath();
            ctx.moveTo(altSagX + 26, altY + altH - 54);
            ctx.lineTo(altSagX + altSagW - 26, altY + altH - 54);
            ctx.stroke();

            ctx.textAlign = 'left';
            ctx.font = '800 18px Inter, Segoe UI, sans-serif';
            ctx.fillStyle = '#ffffff';
            ctx.fillText('Toplam Yatırım', altSagX + 26, altY + altH - 22);
            ctx.textAlign = 'right';
            ctx.font = '900 26px Inter, Segoe UI, sans-serif';
            ctx.fillStyle = '#fde047';
            ctx.fillText(tl(o.toplam), altSagX + altSagW - 26, altY + altH - 20);
        } else {
            ctx.textAlign = 'left';
            ctx.fillStyle = 'rgba(255,255,255,0.78)';
            ctx.font = '800 13px Inter, Segoe UI, sans-serif';
            ctx.fillText('ÖĞRENCİNİZE ÖZEL EĞİTİM PLANI', altSagX + 26, altY + 36);

            const avantajlar = [
                'Birebir Seviye & Hedef Analizi',
                'Erken Kayıt & Burs Avantajları',
                'Aileye Özel Esnek Ödeme Seçenekleri'
            ];
            ctx.font = '600 15px Inter, Segoe UI, sans-serif';
            avantajlar.forEach((satir, i) => {
                const sy = altY + 72 + i * 28;
                ctx.fillStyle = '#fde047';
                ctx.fillText('✓', altSagX + 26, sy);
                ctx.fillStyle = '#ffffff';
                ctx.fillText(satir, altSagX + 48, sy, altSagW - 74);
            });

            ctx.strokeStyle = 'rgba(255,255,255,0.22)';
            ctx.beginPath();
            ctx.moveTo(altSagX + 26, altY + altH - 50);
            ctx.lineTo(altSagX + altSagW - 26, altY + altH - 50);
            ctx.stroke();

            ctx.font = '700 14.5px Inter, Segoe UI, sans-serif';
            ctx.fillStyle = '#fde047';
            ctx.fillText('Detaylı ödeme planı için kurumumuza bekleriz.', altSagX + 26, altY + altH - 22, altSagW - 52);
        }

        // Alt Kurumsal İmza & Geçerlilik Şeridi
        const imzaY = altY + altH + 16;
        ctx.strokeStyle = '#edf1f7';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(54, imzaY);
        ctx.lineTo(W - 54, imzaY);
        ctx.stroke();

        const bugunStr = new Date().toLocaleDateString('tr-TR');
        ctx.textAlign = 'left';
        ctx.fillStyle = '#4a5a75';
        ctx.font = '700 13.5px Inter, Segoe UI, sans-serif';
        ctx.fillText(`${m.ad}  •  Tel: ${m.telefon}  •  ${m.web}`, 54, imzaY + 26, W * 0.56);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#6b7890';
        ctx.font = '500 12.5px Inter, Segoe UI, sans-serif';
        ctx.fillText(`${bugunStr} — Güncel sezon koşullarına göre hazırlanmıştır`, W - 54, imzaY + 26, W * 0.42);

        return new Promise((res) => {
            try { c.toBlob((blob) => res(blob), 'image/png'); }
            catch (_) { res(null); }
        });
    }

    function googleTakvimeEkle() {
        const tarihHam = $('#not-takip')?.value;
        if (!tarihHam) {
            alert('Önce bir Geri Arama / Takip Tarihi seçin.');
            $('#not-takip')?.focus();
            return;
        }
        const gun = tarihHam.replace(/-/g, '');
        const ogr = ($('#not-ogrenci')?.value || '').trim();
        const veli = ($('#not-veli')?.value || '').trim();
        const kim = [ogr, veli].filter(Boolean).join(' / ') || 'Veli';
        const baslik = `Veli Geri Arama: ${kim} (${marka().kisaAd} ${program().kisaEtiket})`;
        const detay = gorusmeRaporMetni();
        const url = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(baslik)}&dates=${gun}T100000/${gun}T103000&ctz=Europe/Istanbul&details=${encodeURIComponent(detay)}`;
        window.open(url, '_blank', 'noopener');
    }

    function katilimciMetniOku() {
        const secilenler = [];
        document.querySelectorAll('#katilimci-liste input[type="checkbox"]:checked').forEach((cb) => {
            if (cb.value === '__diger__') {
                const d = ($('#not-katilimci-diger')?.value || '').trim();
                secilenler.push(d || 'Diğer');
            } else {
                secilenler.push(cb.value);
            }
        });
        return secilenler.join(', ');
    }

    function katilimciOzetGuncelle() {
        const yazi = $('#not-katilimci-yazi');
        if (!yazi) return;
        const metin = katilimciMetniOku();
        yazi.textContent = metin || 'Seçiniz…';
    }

    function sonucMetniOku() {
        const sec = $('#not-sonuc')?.value || '';
        if (sec === '__diger__') return ($('#not-sonuc-diger')?.value || '').trim();
        return sec;
    }

    function kanalMetniOku() {
        return $('#kanal-secici .kanal-btn.aktif')?.dataset.kanal || 'Yüz Yüze';
    }

    function cekinceMetniOku() {
        const sec = $('#not-cekince')?.value || '';
        if (sec === '__diger__') return ($('#not-cekince-diger')?.value || '').trim();
        if (sec === 'Başka Kurum Kıyaslıyor') {
            const rakip = ($('#not-cekince-rakip')?.value || '').trim();
            return rakip ? `${sec} (${rakip})` : sec;
        }
        return sec;
    }

    function gorusmeRaporMetni(wpModu = false) {
        const simdi = new Date();
        const gunAdlari = ['Pazar', 'P.tesi', 'Salı', 'Çarş.', 'Perş.', 'Cuma', 'C.tesi'];
        const tarih = `${simdi.toLocaleDateString('tr-TR')} ${gunAdlari[simdi.getDay()]} ${simdi.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}`;
        const ogrenci = ($('#not-ogrenci')?.value || '').trim();
        const veli = ($('#not-veli')?.value || '').trim();
        const telOgr = ($('#not-tel-ogrenci')?.value || '').trim();
        const telVeli = ($('#not-tel-veli')?.value || '').trim();
        const okul = okulMetniOku();
        const katilimci = katilimciMetniOku();
        const kardesSec = $('#not-kardes')?.value || 'Yok';
        const kardes = kardesSec === '__diger__' ? (($('#not-kardes-diger')?.value || '').trim()) : kardesSec;
        const hedef = ($('#not-hedef')?.value || '').trim();
        const kaynak = kaynakMetniOku();
        const kanal = kanalMetniOku();
        const gorusmeci = gorusmeciMetniOku();
        const sonuc = sonucMetniOku();
        const cekince = cekinceMetniOku();
        const takipHam = $('#not-takip')?.value || '';
        const takip = takipHam ? takipHam.split('-').reverse().join('.') : '';
        const aciklama = ($('#not-metin')?.value || '').trim();
        const o = odemeOzetiHesapla();
        const odemeSatirlari = [
            `KONUŞULAN ÖDEME PLANI`,
            hizaliSatir('Ödeme Tipi', `${o.tip === 'pesin' ? 'Peşin' : `${o.taksit} Taksit`} (Liste: ${tl(o.taban)})`, 16, wpModu)
        ];
        if (o.indirimOran) odemeSatirlari.push(hizaliSatir('Burs İndirimi', `%${o.indirimOran} (- ${tl(o.bursIndirim)})`, 16, wpModu));
        if (o.ozelIndirim) odemeSatirlari.push(hizaliSatir('Özel İndirim', `- ${tl(o.ozelIndirim)}`, 16, wpModu));
        if (o.tip === 'taksit' && o.pesinat) odemeSatirlari.push(hizaliSatir('Peşinat', tl(o.pesinat), 16, wpModu));
        if (o.tip === 'taksit') odemeSatirlari.push(hizaliSatir('Aylık Taksit', `${o.taksit} x ${tl(o.aylik)}`, 16, wpModu));
        odemeSatirlari.push(hizaliSatir('Net Toplam', tl(o.toplam), 16, wpModu));

        const govde = [
            `VELİ GÖRÜŞME NOTU (${tarih})`,
            '',
            hizaliSatir('Kurum / Program', programKisaBaslik(marka(), program()), 20, wpModu),
            hizaliSatir('Öğrenci', ogrenci, 20, wpModu),
            hizaliSatir('Veli', veli, 20, wpModu),
            hizaliSatir('Öğrenci Tel', telOgr, 20, wpModu),
            hizaliSatir('Veli Tel', telVeli, 20, wpModu),
            hizaliSatir('Okulu', okul, 20, wpModu),
            hizaliSatir('Mevcut Net / Hedef', hedef, 20, wpModu),
            hizaliSatir('Görüşmeye Gelen', katilimci, 20, wpModu),
            hizaliSatir('Kardeş Durumu', kardes, 20, wpModu),
            '',
            hizaliSatir('Görüşme Kanalı', kanal, 20, wpModu),
            hizaliSatir('Bize Nereden Ulaştı', kaynak, 20, wpModu),
            hizaliSatir('Görüşmeci', gorusmeci, 20, wpModu),
            hizaliSatir('Durum', sonuc, 20, wpModu),
            hizaliSatir('Temel Çekince', cekince, 20, wpModu),
            hizaliSatir('Geri Arama Tarihi', takip, 20, wpModu),
            hizaliSatir('Notlar', aciklama, 20, wpModu),
            '',
            ...odemeSatirlari
        ].join('\r\n');

        return wpModu ? '```\r\n' + govde + '\r\n```' : govde;
    }

    function yerindeDigerAc(secEl, digerKutuId, odak = true) {
        const kutu = $(`#${digerKutuId}`);
        if (!secEl || !kutu) return;
        secEl.hidden = true;
        kutu.hidden = false;
        if (odak) kutu.querySelector('input')?.focus();
    }

    function yerindeDigerKapat(secEl, digerKutuId) {
        const kutu = $(`#${digerKutuId}`);
        if (!secEl || !kutu) return;
        kutu.hidden = true;
        const inp = kutu.querySelector('input');
        if (inp) inp.value = '';
        secEl.hidden = false;
    }

    function gorusmeciKaydet() {
        try {
            const sec = $('#not-gorusmeci')?.value || '';
            const diger = ($('#not-gorusmeci-diger')?.value || '').trim();
            localStorage.setItem(GORUSMECI_ANAHTARI, JSON.stringify({ sec, diger }));
        } catch (_) { /* ignore */ }
    }

    function gorusmeciYukle() {
        const secEl = $('#not-gorusmeci');
        if (!secEl) return;
        try {
            const ham = localStorage.getItem(GORUSMECI_ANAHTARI);
            if (!ham) { secEl.value = 'Selman Halisküçük'; return; }
            const k = JSON.parse(ham);
            if (k.sec === '__diger__' && k.diger) {
                secEl.value = '__diger__';
                yerindeDigerAc(secEl, 'kutu-gorusmeci-diger', false);
                const inp = $('#not-gorusmeci-diger');
                if (inp) inp.value = k.diger;
            } else if (k.sec) {
                yerindeDigerKapat(secEl, 'kutu-gorusmeci-diger');
                secEl.value = k.sec;
            }
        } catch (_) { secEl.value = 'Selman Halisküçük'; }
    }

    function taslakKaydet() {
        if (!durum.veri || !$('#not-ogrenci')) return;
        try {
            const katilimcilar = [];
            document.querySelectorAll('#katilimci-liste input[type="checkbox"]:checked').forEach((cb) => katilimcilar.push(cb.value));
            const veri = {
                ogrenci: $('#not-ogrenci')?.value || '',
                veli: $('#not-veli')?.value || '',
                telOgr: $('#not-tel-ogrenci')?.value || '',
                telVeli: $('#not-tel-veli')?.value || '',
                okul: $('#not-okul')?.value || '',
                okulDiger: $('#not-okul-diger')?.value || '',
                hedef: $('#not-hedef')?.value || '',
                katilimcilar,
                katilimciDiger: $('#not-katilimci-diger')?.value || '',
                kardes: $('#not-kardes')?.value || 'Yok',
                kardesDiger: $('#not-kardes-diger')?.value || '',
                kaynak: $('#not-kaynak')?.value || '',
                kaynakAlt: $('#not-kaynak-alt')?.value || '',
                kaynakAltDiger: $('#not-kaynak-alt-diger')?.value || '',
                kaynakDetay: $('#not-kaynak-detay')?.value || '',
                kanal: kanalMetniOku(),
                sonuc: $('#not-sonuc')?.value || 'Aileyle Görüşüp Dönecek',
                sonucDiger: $('#not-sonuc-diger')?.value || '',
                cekince: $('#not-cekince')?.value || 'Sorun Yok',
                cekinceDiger: $('#not-cekince-diger')?.value || '',
                cekinceRakip: $('#not-cekince-rakip')?.value || '',
                takip: $('#not-takip')?.value || '',
                metin: $('#not-metin')?.value || '',
                fiyatDahil: Boolean($('#not-veli-fiyat-dahil')?.checked)
            };
            sessionStorage.setItem(TASLAK_ANAHTARI, JSON.stringify(veri));
        } catch (_) { /* ignore */ }
    }

    function taslakYukle() {
        try {
            const ham = sessionStorage.getItem(TASLAK_ANAHTARI);
            if (!ham) return;
            const t = JSON.parse(ham);
            if ($('#not-ogrenci')) $('#not-ogrenci').value = t.ogrenci || '';
            if ($('#not-veli')) $('#not-veli').value = t.veli || '';
            if ($('#not-tel-ogrenci')) $('#not-tel-ogrenci').value = t.telOgr || '';
            if ($('#not-tel-veli')) $('#not-tel-veli').value = t.telVeli || '';
            if ($('#not-hedef')) $('#not-hedef').value = t.hedef || '';
            if ($('#not-takip')) $('#not-takip').value = t.takip || '';
            if ($('#not-metin')) $('#not-metin').value = t.metin || '';
            if ($('#not-veli-fiyat-dahil') && typeof t.fiyatDahil === 'boolean') $('#not-veli-fiyat-dahil').checked = t.fiyatDahil;
            if (t.okul) {
                $('#not-okul').value = t.okul;
                if (t.okul === '__diger__') {
                    $('#not-okul-yazi').textContent = 'Diğer…';
                    yerindeDigerAc($('#okul-secici'), 'kutu-okul-diger', false);
                    if ($('#not-okul-diger')) $('#not-okul-diger').value = t.okulDiger || '';
                } else {
                    $('#not-okul-yazi').innerHTML = okulBicimliHtml(t.okul);
                }
            }
            if (Array.isArray(t.katilimcilar)) {
                document.querySelectorAll('#katilimci-liste input[type="checkbox"]').forEach((cb) => {
                    cb.checked = t.katilimcilar.includes(cb.value);
                });
                const digerAcik = t.katilimcilar.includes('__diger__');
                if ($('#katilimci-diger-kutu')) $('#katilimci-diger-kutu').hidden = !digerAcik;
                if ($('#not-katilimci-diger')) $('#not-katilimci-diger').value = t.katilimciDiger || '';
                katilimciOzetGuncelle();
            }
            const alanYukle = (selId, kutuId, inpId, val, digerVal) => {
                const s = $(`#${selId}`);
                if (!s || !val) return;
                s.value = val;
                if (val === '__diger__') {
                    yerindeDigerAc(s, kutuId, false);
                    if ($(`#${inpId}`)) $(`#${inpId}`).value = digerVal || '';
                }
            };
            alanYukle('not-kardes', 'kutu-kardes-diger', 'not-kardes-diger', t.kardes, t.kardesDiger);
            alanYukle('not-sonuc', 'kutu-sonuc-diger', 'not-sonuc-diger', t.sonuc, t.sonucDiger);
            alanYukle('not-cekince', 'kutu-cekince-diger', 'not-cekince-diger', t.cekince, t.cekinceDiger);
            if (t.cekince === 'Başka Kurum Kıyaslıyor' && $('#not-cekince-rakip')) {
                $('#not-cekince-rakip').hidden = false;
                $('#not-cekince-rakip').value = t.cekinceRakip || '';
            }
            if (t.kanal) {
                document.querySelectorAll('#kanal-secici .kanal-btn').forEach((b) => {
                    b.classList.toggle('aktif', b.dataset.kanal === t.kanal);
                });
            }
            if (t.kaynak && $('#not-kaynak')) {
                $('#not-kaynak').value = t.kaynak;
                $('#not-kaynak').dispatchEvent(new Event('change', { bubbles: true }));
                if (t.kaynakAlt && $('#not-kaynak-alt')) {
                    $('#not-kaynak-alt').value = t.kaynakAlt;
                    $('#not-kaynak-alt').classList.toggle('secim-bekliyor', !t.kaynakAlt);
                    if (t.kaynakAlt === '__diger__') {
                        yerindeDigerAc($('#not-kaynak-alt'), 'kutu-kaynak-alt-diger', false);
                        if ($('#not-kaynak-alt-diger')) $('#not-kaynak-alt-diger').value = t.kaynakAltDiger || '';
                    }
                }
                if (t.kaynakDetay && $('#not-kaynak-detay')) $('#not-kaynak-detay').value = t.kaynakDetay;
            }
        } catch (_) { /* ignore */ }
    }

    function metniPanoyaKopyala(metin) {
        if (navigator.clipboard?.writeText) {
            return navigator.clipboard.writeText(metin).catch(() => {
                const ta = document.createElement('textarea');
                ta.value = metin;
                ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
                document.body.appendChild(ta);
                ta.select();
                document.execCommand('copy');
                ta.remove();
            });
        }
        const ta = document.createElement('textarea');
        ta.value = metin;
        ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
        return Promise.resolve();
    }

    function notFormunuTemizle() {
        const doluMu = ['#not-ogrenci', '#not-veli', '#not-tel-ogrenci', '#not-tel-veli', '#not-okul', '#not-hedef', '#not-metin']
            .some((s) => ($(s)?.value || '').trim().length > 0)
            || durum.hesap.indirim > 0 || durum.hesap.ozelIndirim > 0 || durum.hesap.pesinat > 0;
        if (doluMu && !confirm('Girilen görüşme bilgileri ve ödeme indirimleri temizlensin mi?')) return;

        ['#not-ogrenci', '#not-veli', '#not-tel-ogrenci', '#not-tel-veli', '#not-okul', '#not-okul-diger', '#okul-ara',
         '#not-katilimci-diger', '#not-kardes-diger', '#not-hedef', '#not-kaynak-alt-diger', '#not-kaynak-detay', '#not-sonuc-diger', '#not-cekince-diger', '#not-cekince-rakip', '#not-takip', '#not-metin']
            .forEach((s) => { const el = $(s); if (el) el.value = ''; });
        document.querySelectorAll('#okul-secici .ozel-secici-oge').forEach((b) => { b.hidden = false; });
        yerindeDigerKapat($('#okul-secici'), 'kutu-okul-diger');
        yerindeDigerKapat($('#not-kardes'), 'kutu-kardes-diger');
        yerindeDigerKapat($('#not-kaynak-alt'), 'kutu-kaynak-alt-diger');
        yerindeDigerKapat($('#not-sonuc'), 'kutu-sonuc-diger');
        yerindeDigerKapat($('#not-cekince'), 'kutu-cekince-diger');
        ['#not-kaynak-alt', '#not-kaynak-detay', '#katilimci-diger-kutu', '#not-cekince-rakip'].forEach((s) => { const el = $(s); if (el) el.hidden = true; });
        document.querySelectorAll('#kanal-secici .kanal-btn').forEach((b) => b.classList.toggle('aktif', b.dataset.kanal === 'Yüz Yüze'));
        document.querySelectorAll('.not-btn.gonderildi').forEach((b) => b.classList.remove('gonderildi'));
        if ($('#not-kaynak-alt')) $('#not-kaynak-alt').innerHTML = '';
        const okulYazi = $('#not-okul-yazi');
        if (okulYazi) okulYazi.textContent = 'Seçiniz…';
        document.querySelectorAll('#katilimci-liste input[type="checkbox"]').forEach((cb) => {
            cb.checked = cb.value === 'Veli' || cb.value === 'Öğrenci';
        });
        katilimciOzetGuncelle();
        if ($('#not-kardes')) $('#not-kardes').value = 'Yok';
        if ($('#not-kaynak')) $('#not-kaynak').value = '';
        $('#not-kaynak-alt')?.classList.remove('secim-bekliyor');
        gorusmeciYukle();
        if ($('#not-sonuc')) $('#not-sonuc').value = 'Aileyle Görüşüp Dönecek';
        if ($('#not-cekince')) $('#not-cekince').value = 'Sorun Yok';
        if ($('#not-veli-fiyat-dahil')) $('#not-veli-fiyat-dahil').checked = false;

        // Önceki velinin indirimleri ve açık fiyat kilidi sonraki veliye asla sızmasın!
        durum.hesap = varsayilanHesap();
        durum.fiyatAcik = false;
        sessionStorage.removeItem(TASLAK_ANAHTARI);
        ciz();
    }

    function notOdemeOnizlemeGuncelle() {
        const el = $('#not-odeme-ozet');
        if (!el || !durum.veri) return;
        const o = odemeOzetiHesapla();
        const parcalar = [o.tip === 'pesin' ? 'Peşin' : `${o.taksit} Taksit`];
        if (o.indirimOran) parcalar.push(`%${o.indirimOran} Burs`);
        if (o.ozelIndirim) parcalar.push(`−${tl(o.ozelIndirim)} Özel`);
        if (o.tip === 'taksit' && o.pesinat) parcalar.push(`Peşinat ${tl(o.pesinat)}`);
        parcalar.push(`Toplam: ${tl(o.toplam)}`);
        el.value = parcalar.join(' • ');
    }

    async function notGonder(kanal) {
        const meta = durum.veri.meta;
        if (kanal === 'wp' || kanal === 'mail') {
            const bosMu = ['#not-ogrenci', '#not-veli', '#not-tel-ogrenci', '#not-tel-veli', '#not-metin']
                .every((s) => !($(s)?.value || '').trim());
            if (bosMu && !confirm('Öğrenci/Veli bilgisi ve görüşme notu boş görünüyor. Yine de gönderilsin mi?')) return;
        }
        if (kanal === 'wp') {
            const metin = gorusmeRaporMetni(true);
            const no = (meta.whatsapp || '').replace(/\D/g, '');
            $('#not-wp-btn')?.classList.add('gonderildi');
            window.open(`https://wa.me/${no}?text=${encodeURIComponent(metin)}`, '_blank', 'noopener');
        } else if (kanal === 'mail') {
            const durumMetin = sonucMetniOku();
            const onEk = durumMetin === 'Kayıt Oldu (Kesin)' ? '[KESİN KAYIT] '
                : durumMetin === 'Kayıt Olacak (Çok Sıcak)' ? '[ÇOK SICAK] '
                : durumMetin === 'Deneme Kulübü (Sıcak)' ? '[DENEME KULÜBÜ] '
                : '';
            const ogrAd = ($('#not-ogrenci')?.value || '').trim();
            const konu = `${onEk}Veli Görüşme Notu: ${programKisaBaslik(marka(), program())}${ogrAd ? ' — ' + ogrAd : ''}`;
            const anahtar = meta.web3formsKey;
            const btn = $('#not-mail-btn');
            if (anahtar) {
                const simdi = new Date();
                const gunAdlari = ['Pazar', 'P.tesi', 'Salı', 'Çarş.', 'Perş.', 'Cuma', 'C.tesi'];
                const tarih = `${simdi.toLocaleDateString('tr-TR')} ${gunAdlari[simdi.getDay()]} ${simdi.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}`;
                const o = odemeOzetiHesapla();
                const kardesSec = $('#not-kardes')?.value || 'Yok';
                const kardes = kardesSec === '__diger__' ? (($('#not-kardes-diger')?.value || '').trim()) : kardesSec;
                const takipHam = $('#not-takip')?.value || '';
                const takip = takipHam ? takipHam.split('-').reverse().join('.') : '';
                const indirimParca = [];
                if (o.indirimOran) indirimParca.push(`Burs %${o.indirimOran} (-${tl(o.bursIndirim)})`);
                if (o.ozelIndirim) indirimParca.push(`Özel -${tl(o.ozelIndirim)}`);
                if (o.tip === 'taksit' && o.pesinat) indirimParca.push(`Peşinat ${tl(o.pesinat)}`);
                if (o.tip === 'taksit') indirimParca.push(`Aylık ${o.taksit} x ${tl(o.aylik)}`);

                const payload = {
                    access_key: anahtar,
                    subject: konu,
                    from_name: 'PRODİL.NET Paneli',
                    'Görüşme Tarihi': tarih,
                    'Kurum / Program': programKisaBaslik(marka(), program()),
                    'Öğrenci Adı': ($('#not-ogrenci')?.value || '').trim() || '-',
                    'Veli Adı': ($('#not-veli')?.value || '').trim() || '-',
                    'Öğrenci Telefon': ($('#not-tel-ogrenci')?.value || '').trim() || '-',
                    'Veli Telefon': ($('#not-tel-veli')?.value || '').trim() || '-',
                    'Okulu': okulMetniOku() || '-',
                    'Mevcut Net / Hedef': ($('#not-hedef')?.value || '').trim() || '-',
                    'Görüşmeye Gelen': katilimciMetniOku() || '-',
                    'Kardeş Durumu': kardes || '-',
                    'Görüşme Kanalı': kanalMetniOku(),
                    'Bize Nereden Ulaştı': kaynakMetniOku() || '-',
                    'Görüşmeyi Yapan': gorusmeciMetniOku() || '-',
                    'Görüşme Durumu': sonucMetniOku() || '-',
                    'Temel Çekince': cekinceMetniOku() || '-',
                    'Geri Arama Tarihi': takip || '-',
                    'Görüşme Notu': ($('#not-metin')?.value || '').trim() || '-',
                    'Ödeme Seçeneği': `${o.tip === 'pesin' ? 'Peşin' : `${o.taksit} Taksit`} (Liste: ${tl(o.taban)})${indirimParca.length ? ' — ' + indirimParca.join(', ') : ''}`,
                    'Net Toplam Yatırım': tl(o.toplam)
                };

                const eskiHtml = btn ? btn.innerHTML : '';
                if (btn) { btn.disabled = true; btn.textContent = 'Gönderiliyor…'; }
                try {
                    const yanit = await fetch('https://api.web3forms.com/submit', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                        body: JSON.stringify(payload)
                    });
                    const sonucJson = await yanit.json();
                    if (sonucJson.success) {
                        if (btn) {
                            btn.classList.add('gonderildi');
                            btn.textContent = '✓ E-posta Gönderildi';
                            setTimeout(() => { btn.innerHTML = eskiHtml; btn.disabled = false; }, 2800);
                        }
                        return;
                    }
                } catch (_) { /* İnternet yoksa veya hata olursa alttaki Gmail yedeğine düş */ }
                if (btn) { btn.innerHTML = eskiHtml; btn.disabled = false; }
            }
            const metin = gorusmeRaporMetni(false);
            const adres = meta.eposta || '';
            const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(adres)}&su=${encodeURIComponent(konu)}&body=${encodeURIComponent(metin)}`;
            $('#not-mail-btn')?.classList.add('gonderildi');
            window.open(gmailUrl, '_blank', 'noopener');
        } else if (kanal === 'kopyala') {
            const metin = gorusmeRaporMetni(false);
            metniPanoyaKopyala(metin).then(() => {
                const btn = $('#not-kopyala-btn');
                if (!btn) return;
                const eski = btn.textContent;
                btn.textContent = '✓ Metin Kopyalandı';
                setTimeout(() => { btn.textContent = eski; }, 1800);
            });
        }
    }

    /* -----------------------------------------------------------------
       Uygulama iskeleti
       ----------------------------------------------------------------- */
    function uygulamayiBaslat() {
        $('#giris').hidden = true;
        const app = $('#uygulama');
        app.hidden = false;
        const meta = durum.veri.meta;
        app.innerHTML = `
            <aside class="yan" aria-label="Sunum menüsü">
                <div class="yan-seciciler" id="yan-seciciler">
                    <div class="kurum-menu" id="menu-prodil">
                        <button type="button" class="kurum-btn" id="btn-marka-prodil" data-kurum-ac="prodil">
                            <span class="kurum-btn-ust"><span>PRODİL</span><span>▼</span></span>
                            <span class="kurum-btn-alt" id="alt-marka-prodil">12. Sınıf</span>
                        </button>
                        <div class="kurum-liste" id="liste-prodil"></div>
                    </div>
                    <div class="kurum-menu" id="menu-ph">
                        <button type="button" class="kurum-btn" id="btn-marka-ph" data-kurum-ac="ph">
                            <span class="kurum-btn-ust"><span>Pratik Hafıza</span><span>▼</span></span>
                            <span class="kurum-btn-alt" id="alt-marka-ph">Sınıf Seç</span>
                        </button>
                        <div class="kurum-liste" id="liste-ph"></div>
                    </div>
                </div>
                <div class="yan-kaydir">
                    <div class="yan-baslik">Sunum Akışı</div>
                    <ol class="slayt-listesi" id="slayt-listesi"></ol>
                    <div class="yan-arac-bolum">
                        <div class="yan-baslik" style="margin:0 6px 8px">Kurumsal Araçlar</div>
                        <button type="button" class="yan-arac-btn" id="yan-kelime-btn" data-eylem="kelimePanel" aria-current="false">
                            ${ikon('kelime')}
                            <span>Eğitim Portalı Yönetimi</span>
                        </button>
                        <button type="button" class="yan-arac-btn" id="yan-wp-btn" data-eylem="wpPanel" aria-current="false">
                            ${ikon('whatsapp')}
                            <span>WhatsApp &amp; Arama Takibi</span>
                            <span class="yan-arac-rozet" id="yan-wp-rozet" hidden>0</span>
                        </button>
                    </div>
                </div>
                <details class="kisayollar">
                    <summary><span>Klavye Kısayolları</span><span class="kisayol-ok">▾</span></summary>
                    <div class="kisayol-liste">
                        <div class="kisayol-satir"><span class="kisayol-tus"><kbd>←</kbd><kbd>→</kbd></span><span>Önceki / Sonraki slayt</span></div>
                        <div class="kisayol-satir"><span class="kisayol-tus"><kbd>F</kbd></span><span>Tam ekran sunum modu</span></div>
                        <div class="kisayol-satir"><span class="kisayol-tus"><kbd>T</kbd></span><span>2. Ekran (TV) penceresi aç</span></div>
                        <div class="kisayol-satir"><span class="kisayol-tus"><kbd>P</kbd></span><span>Ödeme kilidini aç / kapat</span></div>
                        <div class="kisayol-satir"><span class="kisayol-tus"><kbd>İ</kbd></span><span>Veli soru &amp; cevap rehberi</span></div>
                        <div class="kisayol-satir"><span class="kisayol-tus"><kbd>N</kbd></span><span>Görüşme notu</span></div>
                        <div class="kisayol-satir"><span class="kisayol-tus"><kbd>W</kbd></span><span>WhatsApp &amp; Arama Takibi</span></div>
                        <div class="kisayol-satir"><span class="kisayol-tus"><kbd>Esc</kbd></span><span>Sunumdan / pencereden çık</span></div>
                    </div>
                </details>
            </aside>
            <header class="ust">
                <button type="button" class="ust-btn menu-btn" data-eylem="menu" aria-label="Menü">${ikon('menu')}</button>
                <div class="ust-baslik"><strong id="ust-baslik"></strong><span id="ust-alt"></span></div>
                <a class="ust-btn" id="anasayfa-btn" href="index.html" title="Prodil.net Ana Sayfasına Git"><img src="assets/img/png_arsiv/favicon.png" alt="Prodil" style="width:16px;height:16px;border-radius:4px;object-fit:contain"><span class="yazi">Ana Sayfa</span></a>
                <button type="button" class="ust-btn gizli-simge" id="fiyat-btn" data-eylem="fiyat" title="Fiyat kilidi (P)" aria-label="Fiyat kilidi"></button>
                <button type="button" class="ust-btn gizli-simge" data-eylem="itiraz" title="Görüşmeci hazırlık kartları (İ)" aria-label="Görüşmeci notları">İ</button>
                <button type="button" class="ust-btn gizli-simge" data-eylem="not" title="Görüşme notu al / gönder (N)" aria-label="Görüşme notu">${ikon('kalem')}</button>
                <button type="button" class="ust-btn" id="tv-btn" data-eylem="tvAc" title="Duvardaki TV için 2. ekran penceresi aç (T)">${ikon('tv')}<span class="yazi">TV Ekranı</span></button>
                <button type="button" class="ust-btn" data-eylem="sunum">${ikon('ekran')}<span class="yazi">Sunum Modu</span></button>
                <button type="button" class="ust-btn" data-eylem="kilitle" title="Oturumu kilitle">${ikon('cikis')}<span class="yazi">Kilitle</span></button>
            </header>
            <main class="sahne-alan">
                <div class="sahne" id="sahne" aria-live="polite"></div>
                <div class="wp-alan" id="wp-alan" hidden></div>
                <div class="wp-alan" id="kelime-alan" hidden></div>
                <button type="button" class="arac-tam-cikis" data-eylem="sunum" title="Tam ekrandan çık (Esc)">Tam Ekrandan Çık (Esc)</button>
            </main>
            <nav class="mobil-nav" aria-label="Mobil slayt gezinme">
                <button type="button" data-eylem="geri">${ikon('sol')} Önceki</button>
                <span id="mobil-sayac"></span>
                <button type="button" class="mobil-cikis" data-eylem="sunum" aria-label="Sunum modundan çık">${ikon('kapat')}</button>
                <button type="button" data-eylem="ileri">Sonraki ${ikon('sag')}</button>
            </nav>
            <nav class="sunum-nav" aria-label="Slayt gezinme">
                <button type="button" data-eylem="geri" aria-label="Önceki">${ikon('sol')}</button>
                <span id="sunum-sayac"></span>
                <button type="button" data-eylem="ileri" aria-label="Sonraki">${ikon('sag')}</button>
                <button type="button" data-eylem="sunum" aria-label="Sunum modundan çık">${ikon('kapat')}</button>
            </nav>
            <div class="cekmece-perde" data-eylem="cekmeceKapat"></div>
            <aside class="cekmece" id="cekmece-itiraz" aria-label="Görüşmeci hazırlık kartları">
                <div class="cekmece-ust">
                    <div><h3>Görüşmeci Hazırlık Kartları</h3><p>Görüşme öncesi hazırlık içindir — Sunum Modu'nda açılmaz.</p></div>
                    <button type="button" class="kapat-btn" data-eylem="cekmeceKapat" aria-label="Kapat">${ikon('kapat')}</button>
                </div>
                <div class="cekmece-govde">
                    ${(durum.veri.itirazKartlari || []).map((k, i) => `
                        <details class="itiraz" ${i === 0 ? 'open' : ''}>
                            <summary>${kacis(k.itiraz)}</summary>
                            <p>${kacis(k.cevap)}</p>
                        </details>`).join('')}
                </div>
            </aside>
            <aside class="cekmece" id="cekmece-not" aria-label="Görüşme notu gönder">
                <div class="cekmece-ust">
                    <h3>Görüşme Notu</h3>
                    <div class="kanal-secici" id="kanal-secici" aria-label="Görüşme Kanalı">
                        <button type="button" class="kanal-btn aktif" data-kanal="Yüz Yüze">Yüz Yüze</button>
                        <button type="button" class="kanal-btn" data-kanal="Telefon">Telefon</button>
                        <button type="button" class="kanal-btn" data-kanal="WhatsApp">WhatsApp</button>
                    </div>
                    <button type="button" class="kapat-btn" data-eylem="cekmeceKapat" aria-label="Kapat">${ikon('kapat')}</button>
                </div>
                <div class="cekmece-govde">
                    <div class="not-form">
                        <div class="not-iki-sutun">
                            <div>
                                <label>Görüşülen Program</label>
                                <input id="not-program" type="text" readonly>
                            </div>
                            <div>
                                <label>Oluşturulan Ödeme Planı</label>
                                <input id="not-odeme-ozet" type="text" readonly>
                            </div>
                        </div>

                        <div class="not-grup">
                            <div class="not-grup-baslik">1. Öğrenci &amp; Veli Bilgileri</div>
                            <div class="not-iki-sutun">
                                <div>
                                    <label for="not-ogrenci">Öğrenci Adı</label>
                                    <input id="not-ogrenci" type="text" placeholder="Örn. Emir Yılmaz">
                                </div>
                                <div>
                                    <label for="not-veli">Veli Adı</label>
                                    <input id="not-veli" type="text" placeholder="Örn. Ayşe Yılmaz">
                                </div>
                            </div>
                            <div class="not-iki-sutun">
                                <div>
                                    <label for="not-tel-ogrenci">Öğrenci Telefon</label>
                                    <input id="not-tel-ogrenci" type="tel" maxlength="14" placeholder="05XX XXX XX XX">
                                </div>
                                <div>
                                    <label for="not-tel-veli">Veli Telefon</label>
                                    <input id="not-tel-veli" type="tel" maxlength="14" placeholder="05XX XXX XX XX">
                                </div>
                            </div>
                            <div class="not-iki-sutun">
                                <div>
                                    <label>Öğrencinin Okulu</label>
                                    <input type="hidden" id="not-okul" value="">
                                    <div class="ozel-secici" id="okul-secici">
                                        <button type="button" class="ozel-secici-btn" data-eylem="okulAc">
                                            <span class="secili-yazi" id="not-okul-yazi">Seçiniz…</span>
                                            <span style="opacity:.7;font-size:10px">▼</span>
                                        </button>
                                        <div class="ozel-secici-liste">
                                            <div class="okul-ara-kutu"><input id="okul-ara" type="text" placeholder="Okul ara…" autocomplete="off"></div>
                                            ${SAKARYA_OKULLAR.map((o) => `<button type="button" class="ozel-secici-oge" data-okul-sec="${kacis(o)}">${okulBicimliHtml(o)}</button>`).join('')}
                                            <button type="button" class="ozel-secici-oge opt-diger" data-okul-sec="__diger__">Diğer (Okul Yaz…)</button>
                                        </div>
                                    </div>
                                    <div class="diger-kutu" id="kutu-okul-diger" hidden>
                                        <input id="not-okul-diger" type="text" placeholder="Okul adını yazın">
                                        <button type="button" class="diger-geri" data-geri="okul-secici|not-okul|kutu-okul-diger" title="Listeye dön">↩</button>
                                    </div>
                                </div>
                                <div>
                                    <label for="not-hedef">Mevcut Net &amp; Hedef Bölüm</label>
                                    <input id="not-hedef" type="text" placeholder="Örn. TYT 55, YDT 45 → İng. Öğrt.">
                                </div>
                            </div>
                            <div class="not-iki-sutun">
                                <div>
                                    <label>Görüşmeye Kim Geldi?</label>
                                    <div class="ozel-secici" id="katilimci-secici">
                                        <button type="button" class="ozel-secici-btn" data-eylem="katilimciAc">
                                            <span class="secili-yazi" id="not-katilimci-yazi">Veli, Öğrenci</span>
                                            <span style="opacity:.7;font-size:10px">▼</span>
                                        </button>
                                        <div class="ozel-secici-liste" id="katilimci-liste">
                                            <label class="katilimci-secenek"><input type="checkbox" value="Veli" checked> Veli</label>
                                            <label class="katilimci-secenek"><input type="checkbox" value="Öğrenci" checked> Öğrenci</label>
                                            <label class="katilimci-secenek"><input type="checkbox" value="Anne"> Anne</label>
                                            <label class="katilimci-secenek"><input type="checkbox" value="Baba"> Baba</label>
                                            <label class="katilimci-secenek"><input type="checkbox" value="__diger__"> <span style="color:#8c9bb8;font-style:italic">Diğer (Yaz…)</span></label>
                                            <div class="katilimci-diger-satir" id="katilimci-diger-kutu" hidden>
                                                <input id="not-katilimci-diger" type="text" placeholder="Örn. Kız Kardeş / Teyzesi">
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <div>
                                    <label for="not-kardes">Başka Sınıfta Kardeş?</label>
                                    <select id="not-kardes">
                                        <option value="Yok">Yok / Belirtilmedi</option>
                                        <option value="Ortaokul (5-8. Sınıf)">Ortaokul (5–8. Sınıf)</option>
                                        <option value="9-10. Sınıf">9–10. Sınıf</option>
                                        <option value="11-12. Sınıf (YKS)">11–12. Sınıf (YKS)</option>
                                        <option value="11-12. Sınıf (Dil / YDT)">11–12. Sınıf (Dil / YDT)</option>
                                        <option value="__diger__" class="opt-diger">Diğer (Yaz…)</option>
                                    </select>
                                    <div class="diger-kutu" id="kutu-kardes-diger" hidden>
                                        <input id="not-kardes-diger" type="text" placeholder="Örn. İlkokul / Üni…">
                                        <button type="button" class="diger-geri" data-geri="not-kardes|Yok|kutu-kardes-diger" title="Listeye dön">↩</button>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div class="not-grup">
                            <div class="not-grup-baslik">2. Görüşme &amp; Takip</div>
                            <div>
                                <label for="not-kaynak">Bize Nereden Ulaştınız?</label>
                                <div class="not-iki-sutun">
                                    <select id="not-kaynak">
                                        <option value="">Seçiniz…</option>
                                        ${Object.keys(KAYNAK_AGACI).map((k) => `<option value="${kacis(k)}" ${k === 'Diğer' ? 'class="opt-diger"' : ''}>${kacis(k)}</option>`).join('')}
                                    </select>
                                    <select id="not-kaynak-alt" hidden></select>
                                    <div class="diger-kutu" id="kutu-kaynak-alt-diger" hidden>
                                        <input id="not-kaynak-alt-diger" type="text" placeholder="Alt kaynağı yazın">
                                        <button type="button" class="diger-geri" data-geri="not-kaynak-alt||kutu-kaynak-alt-diger" title="Listeye dön">↩</button>
                                    </div>
                                </div>
                                <input id="not-kaynak-detay" type="text" hidden style="margin-top:6px">
                            </div>
                            <div class="not-iki-sutun">
                                <div>
                                    <label for="not-gorusmeci">Görüşmeyi Yapan</label>
                                    <select id="not-gorusmeci">
                                        <option value="Selman Halisküçük">Selman Halisküçük</option>
                                        <option value="Önder Çelik">Önder Çelik</option>
                                        <option value="Muhsin Çelik">Muhsin Çelik</option>
                                        <option value="Rana Yelda Koçak">Rana Yelda Koçak</option>
                                        <option value="Zehra Kibar İbaç">Zehra Kibar İbaç</option>
                                        <option value="__diger__" class="opt-diger">Diğer (İsim Yaz…)</option>
                                    </select>
                                    <div class="diger-kutu" id="kutu-gorusmeci-diger" hidden>
                                        <input id="not-gorusmeci-diger" type="text" placeholder="Görüşmeyi yapanın adı">
                                        <button type="button" class="diger-geri" data-geri="not-gorusmeci|Selman Halisküçük|kutu-gorusmeci-diger" title="Listeye dön">↩</button>
                                    </div>
                                </div>
                                <div>
                                    <label for="not-sonuc">Görüşme Durumu</label>
                                    <select id="not-sonuc">
                                        <option value="Kayıt Oldu (Kesin)">Kayıt Oldu (Kesin)</option>
                                        <option value="Kayıt Olacak (Çok Sıcak)">Kayıt Olacak (Çok Sıcak)</option>
                                        <option value="Aileyle Görüşüp Dönecek" selected>Aileyle Görüşüp Dönecek</option>
                                        <option value="Bursluluk / Deneme Sonrası">Bursluluk / Deneme Sonrası</option>
                                        <option value="Sadece Bilgi Aldı">Sadece Bilgi Aldı</option>
                                        <option value="Deneme Kulübü (Sıcak)">Deneme Kulübü (Sıcak)</option>
                                        <option value="Deneme Kulübü (Sadece Sordu)">Deneme Kulübü (Sadece Sordu)</option>
                                        <option value="Olumsuz / Başka Kurum">Olumsuz / Başka Kurum</option>
                                        <option value="__diger__" class="opt-diger">Diğer (Yaz…)</option>
                                    </select>
                                    <div class="diger-kutu" id="kutu-sonuc-diger" hidden>
                                        <input id="not-sonuc-diger" type="text" placeholder="Durumu yazın">
                                        <button type="button" class="diger-geri" data-geri="not-sonuc|Aileyle Görüşüp Dönecek|kutu-sonuc-diger" title="Listeye dön">↩</button>
                                    </div>
                                </div>
                            </div>
                            <div class="not-iki-sutun">
                                <div>
                                    <label for="not-cekince">Varsa Temel Çekince</label>
                                    <select id="not-cekince">
                                        <option value="Sorun Yok">Sorun Yok</option>
                                        <option value="Fiyat / Bütçe">Fiyat / Bütçe</option>
                                        <option value="Saat / Gün Programı">Saat / Gün Programı</option>
                                        <option value="Başka Kurum Kıyaslıyor">Başka Kurum Kıyaslıyor</option>
                                        <option value="Ulaşım / Mesafe">Ulaşım / Mesafe</option>
                                        <option value="__diger__" class="opt-diger">Diğer (Yaz…)</option>
                                    </select>
                                    <div class="diger-kutu" id="kutu-cekince-diger" hidden>
                                        <input id="not-cekince-diger" type="text" placeholder="Çekinceyi yazın">
                                        <button type="button" class="diger-geri" data-geri="not-cekince|Sorun Yok|kutu-cekince-diger" title="Listeye dön">↩</button>
                                    </div>
                                    <input id="not-cekince-rakip" type="text" hidden placeholder="Hangi kurum? (İsteğe bağlı)" style="margin-top:6px">
                                </div>
                                <div>
                                    <label for="not-takip">Geri Arama Tarihi</label>
                                    <div class="takip-satir">
                                        <input id="not-takip" type="date" min="${bugunIso()}">
                                        <button type="button" class="takvim-btn" data-eylem="takvim" title="Google Takvim'e hatırlatıcı ekle">Hatırlatıcı Ekle</button>
                                    </div>
                                </div>
                            </div>
                            <div>
                                <label for="not-metin">Kısa Görüşme Notu</label>
                                <textarea id="not-metin" placeholder="Öne çıkan soru, beklenti, özel not…"></textarea>
                            </div>
                        </div>

                        <div class="not-eylemler">
                            <button type="button" class="not-btn wp" id="not-wp-btn" data-eylem="notWp">${ikon('mesaj')} Kuruma (WP)</button>
                            <button type="button" class="not-btn mail" id="not-mail-btn" data-eylem="notMail">${ikon('mail')} E-posta</button>
                            <button type="button" class="not-btn kopyala" id="not-kopyala-btn" data-eylem="notKopyala">Raporu Kopyala</button>
                        </div>
                        <div class="not-eylemler-alt">
                            <div class="veli-gonder-grup">
                                <button type="button" class="not-btn veli-wp" id="not-veli-wp-btn" data-eylem="veliWp">${ikon('mesaj')} Veliye Özet Gönder (WP)</button>
                                <label class="fiyat-dahil-tik" title="İşaretlerseniz veliye konuşulan ödeme planı da gider">
                                    <input type="checkbox" id="not-veli-fiyat-dahil">
                                    <span>Fiyat dahil</span>
                                </label>
                            </div>
                            <button type="button" class="not-btn kopyala" data-eylem="notTemizle">Yeni Görüşme (Temizle)</button>
                        </div>
                        <p class="not-bilgi">Kurum alıcıları: ${kacis(meta.whatsappGosterim || '')} • ${kacis(meta.eposta || '')}</p>
                    </div>
                </div>
            </aside>
            <div class="web-modal-perde" id="web-modal-perde">
                <div class="web-modal">
                    <div class="web-modal-ust">
                        <div><strong id="web-modal-baslik">prodil.net</strong><span id="web-modal-url"></span></div>
                        <div class="web-modal-eylem">
                            <a id="web-modal-dis" class="web-modal-link" href="#" target="_blank" rel="noopener">${ikon('dis')} Yeni Sekmede Aç</a>
                            <button type="button" class="kapat-btn" data-eylem="webKapat" aria-label="Kapat">${ikon('kapat')}</button>
                        </div>
                    </div>
                    <iframe id="web-modal-iframe" class="web-modal-iframe" title="Canlı önizleme"></iframe>
                </div>
            </div>`;

        durum.programId = programlar()[0]?.id;
        window.KurumsalWpAraci?.kur($('#wp-alan'));
        gorusmeciYukle();
        taslakYukle();
        ciz();
        bostaSayaciniSifirla();
    }

    /* -----------------------------------------------------------------
       Çizim
       ----------------------------------------------------------------- */
    function ciz() {
        temayiUygula();
        const m = marka();
        const p = program();
        const liste = slaytlar();
        if (durum.slayt >= liste.length) durum.slayt = Math.max(0, liste.length - 1);
        const s = liste[durum.slayt];

        const temizEtiket = (x) => x.ad.replace(/^PRODİL\s+/i, '');
        const prodilProg = durum.veri.programlar.filter((x) => x.marka === 'prodil');
        const phProg = durum.veri.programlar.filter((x) => x.marka === 'ph');

        $('#btn-marka-prodil')?.classList.toggle('aktif', durum.marka === 'prodil');
        $('#btn-marka-ph')?.classList.toggle('aktif', durum.marka === 'ph');
        const altProdil = $('#alt-marka-prodil');
        const altPh = $('#alt-marka-ph');
        if (altProdil) altProdil.textContent = durum.marka === 'prodil' ? temizEtiket(p) : 'Sınıf Seç';
        if (altPh) altPh.textContent = durum.marka === 'ph' ? p.kisaEtiket : 'Sınıf Seç';

        const lProdil = $('#liste-prodil');
        if (lProdil) {
            lProdil.innerHTML = prodilProg.map((x) => `
                <button type="button" data-prog-sec="prodil|${x.id}" aria-current="${x.id === p.id}">${kacis(temizEtiket(x))}</button>`).join('');
        }
        const lPh = $('#liste-ph');
        if (lPh) {
            lPh.innerHTML = phProg.map((x) => `
                <button type="button" data-prog-sec="ph|${x.id}" aria-current="${x.id === p.id}">${kacis(x.ad)}</button>`).join('');
        }

        const notProg = $('#not-program');
        if (notProg) notProg.value = programKisaBaslik(m, p);
        notOdemeOnizlemeGuncelle();

        $('#slayt-listesi').innerHTML = slaytlar().map((x, i) => `
            <li><button type="button" data-slayt="${i}" aria-current="${i === durum.slayt}">
                <span class="slayt-no">${x.no}</span><span>${kacis(x.baslik)}</span>
                ${x.kod === 'fiyat' && !durum.fiyatAcik ? `<span class="kilitli-isaret">${ikon('kilit')}</span>` : ''}
            </button></li>`).join('');

        $('#ust-baslik').textContent = `${m.kisaAd} • ${p.ad}`;
        $('#ust-alt').textContent = `Slayt ${durum.slayt + 1} / ${slaytlar().length} — ${s.baslik}`;
        $('#sunum-sayac').textContent = `${durum.slayt + 1} / ${slaytlar().length}`;
        const mSayac = $('#mobil-sayac');
        if (mSayac) mSayac.textContent = `${durum.slayt + 1} / ${slaytlar().length}`;

        const fb = $('#fiyat-btn');
        fb.classList.toggle('aktif', durum.fiyatAcik);
        fb.innerHTML = `<span class="tl-simge">₺</span>${ikon(durum.fiyatAcik ? 'acik' : 'kilit')}`;

        const sahne = $('#sahne');
        sahne.innerHTML = slaytCerceve(s, m, p);
        sayaclariOynat(sahne);
        if (s.kod === 'fiyat' && durum.fiyatAcik) hesapla();
        $('.sahne-alan')?.scrollTo({ top: 0 });
        tvDurumGonder(false);
    }

    function slaytCerceve(s, m, p) {
        const govde = (SLAYTLAR[s.kod] || (() => '<p>Bu slayt tanımlı değil.</p>'))(m, p);
        const kategori = KATEGORILER[s.kod] || s.baslik;
        return `
            <section class="slayt" data-kod="${s.kod}">
                <div class="slayt-ust">
                    <img src="${LOGOLAR[durum.marka]}" alt="${kacis(m.ad)}">
                    <span class="slayt-kategori">${kacis(kategori)}</span>
                </div>
                <div class="slayt-icerik">${govde}</div>
                <div class="slayt-alt">
                    <span class="alt-program-etiket">${kacis(p.ad)}</span>
                    <span>${s.no} / ${slaytlar().length}</span>
                </div>
            </section>`;
    }

    const baslik = (h2, alt = '', sagRozet = '') => `
        <div class="slayt-baslik">
            <div class="slayt-baslik-satir">
                <h2>${h2}</h2>
                ${sagRozet ? `<span class="sezon-rozet">${kacis(sagRozet)}</span>` : ''}
            </div>
            ${alt ? `<p>${alt}</p>` : ''}
        </div>`;

    /* -----------------------------------------------------------------
       SLAYT ŞABLONLARI (13 Slayt)
       ----------------------------------------------------------------- */
    const SLAYTLAR = {
        // 1 — Biz Kimiz?
        kurumsal(m) {
            const yorumlar = m.googleYorumlar || [];
            const ciftYorum = [...yorumlar, ...yorumlar];
            return `
                <div class="kahraman">
                    <div class="kahraman-sol">
                        <span class="rozet">${kacis(m.tecrubeEtiketi)}</span>
                        <h1>Biz Kimiz?</h1>
                        <p class="alt">${kacis(m.altBaslik)}</p>
                        <p class="slogan">“${kacis(m.slogan)}”</p>
                        <div class="mini-istatistikler">
                            ${m.oneCikanKanitlar.map((k, i) => `
                                <div class="mini-stat anim-kart" style="animation-delay:${i * 70}ms">
                                    <div class="deger" ${/^\d/.test(k.deger) && !k.deger.includes(':') ? `data-sayac="${kacis(k.deger)}"` : ''}>${kacis(k.deger)}</div>
                                    <div class="etiket">${kacis(k.etiket)}</div>
                                </div>`).join('')}
                        </div>
                    </div>
                    <div class="yorum-panel anim-kart" style="animation-delay:140ms">
                        <div class="google-serit"></div>
                        <div class="yorum-ust">
                            <strong>Google Yorumları</strong>
                            <span class="yorum-puan"><span class="yildizlar">★★★★★</span> ${kacis(m.googlePuan || '5.0')}</span>
                        </div>
                        <div class="yorum-akis-cerceve">
                            <div class="yorum-akis">
                                ${ciftYorum.map((y) => `
                                    <div class="yorum-kart">
                                        <div class="yorum-kart-ust">
                                            <span class="yorum-yazar">${kacis(y.yazar)}</span>
                                            <span class="yildizlar" style="font-size:.95cqw">★★★★★</span>
                                        </div>
                                        <p class="yorum-metin">“${kacis(y.yorum)}”</p>
                                    </div>`).join('')}
                            </div>
                        </div>
                    </div>
                </div>`;
        },

        // 2 — Başarılarımız (Dengeli dikey boşluklar + eşit boy 3 kategori kartı)
        kazananlar(m) {
            const k = m.kazananlarOzet;
            if (!k) {
                return `
                    ${baslik('Başarılarımız', 'Yıllardır Sakarya’dan Türkiye’nin seçkin üniversitelerine öğrenci gönderiyoruz.')}
                    <div class="izgara izgara-4">
                        ${m.oneCikanKanitlar.map((x, i) => `<div class="kart anim-kart" style="text-align:center;animation-delay:${i * 70}ms"><div style="font-size:2.6cqw;font-weight:900;color:var(--marka)">${kacis(x.deger)}</div><div style="font-size:1cqw;font-weight:700;color:var(--slayt-soluk);margin-top:.4cqw">${kacis(x.etiket)}</div></div>`).join('')}
                    </div>`;
            }
            return `
                <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:1.5cqw;margin-bottom:2.3cqw">
                    <div>
                        <h2 style="margin:0;font-size:2.75cqw;font-weight:900;color:var(--marka-koyu);line-height:1.1">${kacis(k.baslik || 'Başarılarımız')}</h2>
                        <p style="margin:.5cqw 0 0;font-size:1.22cqw;color:var(--slayt-soluk)">${kacis(k.guncelWebListesi)}</p>
                    </div>
                    ${k.webUrl ? `<button type="button" class="canli-btn" data-web-url="${kacis(k.webUrl)}" data-web-baslik="PRODİL — Tüm Kazananlar Listesi">${ikon('dis')} Tüm Listeyi Aç</button>` : ''}
                </div>
                <div class="izgara izgara-3" style="margin-bottom:2.3cqw">
                    ${k.dereceler.map((d, i) => `
                        <div class="kart koyu derece-kompakt anim-kart" style="animation-delay:${i * 65}ms">
                            <div class="sira" style="color:#fff">${kacis(d.derece)}</div>
                            <div class="ad" style="color:#fff">${kacis(d.ogrenci)}</div>
                            <div class="yer" style="color:rgba(255,255,255,.82)">${kacis(d.universite)} • ${kacis(d.bolum)}</div>
                        </div>`).join('')}
                </div>
                <div class="izgara izgara-3" style="align-items:stretch">
                    ${(k.kategoriler || []).map((kat, i) => `
                        <div class="kart kategori-kart anim-kart" style="animation-delay:${(i + 3) * 70}ms">
                            <div class="kat-ust">
                                <div><span class="kat-sayi" data-sayac="${kacis(kat.sayi)}">${kacis(kat.sayi)}</span><span class="kat-birim">öğrenci</span></div>
                                ${kat.oran ? `<span class="kat-oran">%${kat.oran}</span>` : ''}
                            </div>
                            ${kat.oran ? `<div class="kat-bar"><span style="width:${kat.oran}%;animation-delay:${(i + 3) * 90}ms"></span></div>` : ''}
                            <h3>${kacis(kat.baslik)}</h3>
                            <p>${kacis(kat.detay)}</p>
                        </div>`).join('')}
                </div>`;
        },

        // 3 — Haftalık Ders Programı
        program(m, p) {
            const dil = p.branslar.filter((b) => b.ders.startsWith('YDT')).reduce((t, b) => t + b.saat, 0);
            const genel = p.haftalikToplamSaat - dil;
            const ozet = (dil && genel)
                ? `<span><i></i>TYT: ${genel} saat</span><span><i class="k"></i>YDT: ${dil} saat</span>`
                : (dil
                    ? `<span><i class="k"></i>YDT: ${dil} saat</span><span><i></i>${p.branslar.length} modül</span>`
                    : `<span><i></i>${p.branslar.length} branş</span>`);
            return `
                ${baslik('Haftalık Ders Programı')}
                <div class="program-duzen">
                    <div class="kart koyu toplam-kart anim-kart">
                        <div class="buyuk" data-sayac="${p.haftalikToplamSaat}">${p.haftalikToplamSaat}</div>
                        <div class="birim">saat / hafta ders</div>
                        <hr>
                        <div class="bilgi">
                            <strong>+ Her hafta</strong> deneme sınavı<br>
                            Yıllık <strong data-sayac="~${sayiTr(p.yillikTahminiSaat)}">~${sayiTr(p.yillikTahminiSaat)}</strong> saat ders
                        </div>
                    </div>
                    <div>
                        <div class="gunler">
                            ${GUNLER.map((g, i) => {
                                const v = p.gunler[g];
                                const hs = g === 'C.tesi' || g === 'Pazar';
                                if (v === 'Sınav') return `<div class="gun sinav anim-kart" style="animation-delay:${i * 35}ms"><div class="gun-ad">${g}</div><div class="gun-deger">SINAV</div><div class="gun-birim">Deneme</div></div>`;
                                if (!v) return `<div class="gun bos ${hs ? 'haftasonu' : ''} anim-kart" style="animation-delay:${i * 35}ms"><div class="gun-ad">${g}</div><div class="gun-deger">—</div><div class="gun-birim">${hs ? 'H.Sonu' : '&nbsp;'}</div></div>`;
                                return `<div class="gun ${hs ? 'haftasonu' : ''} anim-kart" style="animation-delay:${i * 35}ms"><div class="gun-ad">${g}</div><div class="gun-deger">${v}</div><div class="gun-birim">${hs ? 'saat • H.Sonu' : 'saat'}</div></div>`;
                            }).join('')}
                        </div>
                        <div class="brans-baslik"><h3>Branş Bazlı Dersler</h3><div class="brans-ozet">${ozet}</div></div>
                        <div class="branslar">
                            ${p.branslar.map((b, i) => `
                                <div class="brans-kart ${b.ders.startsWith('YDT') ? 'dil' : ''}" style="animation-delay:${i * 45}ms">
                                    <span class="ad" title="${kacis(b.ders)}">${kacis(b.ders)}</span>
                                    <span class="saat-rozet">${b.saat} saat</span>
                                    <span class="serit-isik" style="animation-delay:${i * 55 + 120}ms"></span>
                                </div>`).join('')}
                        </div>
                    </div>
                </div>`;
        },

        // 4 — Yayınlar ve Sınav Kondisyonu
        yayin_deneme(m, p) {
            const ph = durum.marka === 'ph' || p.alanTipi === 'tyt';
            const yayinlar = p.alanTipi === 'tyt' ? (durum.veri.markalar.ph?.yayinListesi || m.yayinListesi) : m.yayinListesi;
            const kartlar = p.kaynakKartlari || [];
            const denemeList = p.denemeMaddeleri || [];
            return `
                ${baslik('Yayınlar ve Sınav Kondisyonu')}
                <div class="duzen-yayin">
                    <div class="kart anim-kart" style="display:flex;flex-direction:column;gap:1.25cqw">
                        <div>
                            <div class="kart-baslik-satir">
                                <span class="kart-ikon">${ikon('kitap')}</span>
                                <h3>Kaynak Seti İçeriği</h3>
                            </div>
                            <div class="kaynak-izgara ${kartlar.length === 3 ? 'uc' : ''}" style="margin-bottom:0">
                                ${kartlar.map((k, i) => `
                                    <div class="kaynak-kutu anim-kart" style="animation-delay:${i * 65}ms">
                                        <div class="deger">${kacis(k.deger)}</div>
                                        <div class="etiket">${kacis(k.etiket)}</div>
                                    </div>`).join('')}
                            </div>
                        </div>
                        <div>
                            <div style="font-size:.9cqw;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--slayt-soluk);margin-bottom:.55cqw">Kullanılan Seçkin Yayınlar</div>
                            <div class="cipler">${yayinlar.map((y) => `<span class="cip ${ph ? '' : 'dolu'}">${kacis(y)}</span>`).join('')}</div>
                        </div>
                    </div>
                    <div class="izgara" style="gap:1.1cqw">
                        <div class="kart koyu anim-kart" style="animation-delay:100ms">
                            <div class="kart-baslik-satir">
                                <span class="kart-ikon kirmizi">${ikon('hedef')}</span>
                                <h3>Deneme Sistemi</h3>
                            </div>
                            <div class="deneme-etiketler">
                                ${denemeList.map((d, i) => `
                                    <div class="deneme-etiket" style="animation-delay:${i * 75 + 120}ms">
                                        <span class="tik-min">${ikon('tik')}</span>
                                        <span>${kacis(d)}</span>
                                    </div>`).join('')}
                            </div>
                        </div>
                        <div class="kart vurgu-kenar anim-kart" style="animation-delay:220ms">
                            <h3>Neden Önemli?</h3>
                            <p style="font-size:1.12cqw;line-height:1.48">ÖSYM tek bir soru kalıbına bağlı kalmaz. Farklı yayınların seçkin denemeleriyle sınava hazırlanan öğrenci, gerçek sınav atmosferinde zaman baskısını, çeldiricileri ve soru çeşitliliğini önceden ustalıkla yönetir.</p>
                        </div>
                    </div>
                </div>`;
        },

        // 5 — Kişiye Özel Soru Bankası
        kisiye_ozel(m, p) {
            const e = durum.veri.ortakEkosistem.kisiyeOzelSoruBankasi;
            const dilProgrami = durum.marka === 'prodil' && p.alanTipi !== 'tyt';
            return `
                ${baslik('Kişiye Özel Soru Bankası', kacis(e.aciklama))}
                <div class="akis" style="margin-bottom:1.5cqw">
                    <div class="kart adim anim-kart" style="animation-delay:40ms"><div class="no">1</div><h3>1. Dönem Denemeleri</h3><p>Öğrenci düzenli denemelere girer; her soru optik ve dijital olarak kaydedilir.</p></div>
                    <div class="ok">→</div>
                    <div class="kart adim anim-kart" style="animation-delay:120ms"><div class="no">2</div><h3>Yanlış & Eksik Analizi</h3><p>Yapılan her yanlış konu ve kazanım bazında analiz edilip kişisel eksik haritası çıkarılır.</p></div>
                    <div class="ok">→</div>
                    <div class="kart adim koyu anim-kart" style="animation-delay:200ms"><div class="no">3</div><h3>Adına Basılı Soru Bankası</h3><p>2. dönemin başında tamamen kendi yanlışlarından oluşan kitap öğrencinin eline verilir.</p></div>
                </div>
                <div class="izgara izgara-2">
                    <div class="kart vurgu-kenar anim-kart" style="animation-delay:260ms"><h3>Yanlışlar çöpe gitmez</h3><p>Çoğu öğrenci yanlış yaptığı soruya bir daha bakmaz. Sistemimiz her yanlışı öğrenciye geri kazandırır.</p></div>
                    <div class="kart vurgu-kenar anim-kart" style="animation-delay:320ms">${dilProgrami
                        ? '<h3>Soru Bazlı YDT Deneme Analizi</h3><p>PRODİL’de her deneme soru tipi bazında (Vocabulary, Grammar, Reading, Cloze…) analiz edilir; çalışma planı buna göre güncellenir.</p>'
                        : '<h3>K12 ile ölçülebilir gelişim</h3><p>Her deneme konu ve kazanım bazlı ayrıntılı karneye dönüşür; gelişim hem öğrenciye hem veliye şeffaf biçimde yansıtılır.</p>'}</div>
                </div>`;
        },

        // 6 — Kütüphane (Gece Kampüsü): Sol tam boy 22:00 + Orta 4 kart + Sağ dikey fotoğraf
        kutuphane() {
            const k = durum.veri.ortakEkosistem.kutuphane;
            const ikonlar = ['kitap', 'dolap', 'saat', 'kisi'];
            return `
                ${baslik('Kütüphane (Gece Kampüsü)')}
                <div class="duzen-kutuphane">
                    <div class="kart koyu toplam-kart kutuphane-saat-kart anim-kart">
                        <div style="font-size:.95cqw;font-weight:800;letter-spacing:.14em;opacity:.82">HAFTA İÇİ HER AKŞAM</div>
                        <div class="dev-saat">22:00</div>
                        <div class="birim">’a kadar öğretmen eşliğinde</div>
                        <hr>
                        <div class="bilgi">Evde telefon ve dikkat dağınıklığı tartışmasına son.</div>
                    </div>
                    <div class="kutuphane-liste">
                        ${(k.kartlar || []).map((x, i) => `
                            <div class="kart kutuphane-madde anim-kart" style="animation-delay:${(i + 1) * 60}ms">
                                <div class="kart-baslik-satir">
                                    <span class="kart-ikon ${i % 2 ? 'kirmizi' : ''}">${ikon(ikonlar[i] || 'tik')}</span>
                                    <h3>${kacis(x.baslik)}</h3>
                                </div>
                                <p>${kacis(x.aciklama)}</p>
                            </div>`).join('')}
                    </div>
                    <div class="kutuphane-foto-kart anim-kart" style="animation-delay:280ms">
                        <img src="assets/panel/img/kutuphane.webp" alt="Kütüphane Çalışma Ortamı">
                        <div class="kutuphane-foto-etiket">Sessiz &amp; Disiplinli Çalışma Ortamı</div>
                    </div>
                </div>`;
        },

        // 7 — Bireysel Koçluk (İkon + başlık yan yana)
        kocluk() {
            const k = durum.veri.ortakEkosistem.kocluk;
            const ikonlar = ['kisi', 'saat', 'hedef', 'ampul'];
            return `
                ${baslik(kacis(k.baslik), kacis(k.altBaslik))}
                <div class="izgara izgara-2" style="align-content:start">
                    ${k.maddeler.map((m, i) => `
                        <div class="kart anim-kart ${i === 0 ? 'vurgu-kenar' : ''}" style="animation-delay:${i * 75}ms">
                            <div class="kart-baslik-satir">
                                <span class="kart-ikon ${i % 2 ? 'kirmizi' : ''}">${ikon(ikonlar[i])}</span>
                                <h3>${kacis(m.baslik)}</h3>
                            </div>
                            <p style="font-size:1.16cqw">${kacis(m.aciklama)}</p>
                        </div>`).join('')}
                </div>`;
        },

        // 8 — Ayrıntılı Karne (K12)
        karne(m, p) {
            const k = durum.veri.ortakEkosistem.ayrintiliKarne;
            const ornekler = (durum.marka === 'prodil' && p.alanTipi !== 'tyt')
                ? [
                    { ad: 'Vocabulary & Collocations', yuzde: 88, uyari: false },
                    { ad: 'Reading Comprehension', yuzde: 82, uyari: false },
                    { ad: 'Grammar & Cloze Test', yuzde: 76, uyari: false },
                    { ad: 'Restatement & Cümle Tamamlama (Öncelikli Etüt)', yuzde: 54, uyari: true }
                ]
                : [
                    { ad: 'TYT Türkçe & Paragraf', yuzde: 86, uyari: false },
                    { ad: 'TYT Matematik — Temel Kavramlar', yuzde: 80, uyari: false },
                    { ad: 'Geometri — Üçgenler & Açılar', yuzde: 74, uyari: false },
                    { ad: 'Problemler (Öncelikli Etüt & Kişisel Banka)', yuzde: 52, uyari: true }
                ];
            return `
                ${baslik(kacis(k.baslik), kacis(k.altBaslik))}
                <div class="duzen-karne">
                    <div class="izgara" style="grid-template-rows:repeat(3,1fr)">
                        ${k.ozellikler.map((o, i) => `
                            <div class="kart vurgu-kenar anim-kart" style="animation-delay:${i * 75}ms">
                                <h3>${kacis(o.baslik)}</h3>
                                <p>${kacis(o.aciklama)}</p>
                            </div>`).join('')}
                    </div>
                    <div class="kart koyu karne-onizleme anim-kart" style="animation-delay:180ms">
                        <div>
                            <div style="font-size:.92cqw;font-weight:800;letter-spacing:.12em;opacity:.75;margin-bottom:.4cqw">ÖRNEK K12 KAZANIM RAPORU</div>
                            <h3 style="margin-bottom:1.25cqw">Konu Bazlı Başarı & Eksik Tespiti</h3>
                            ${ornekler.map((r, i) => `
                                <div class="karne-satir">
                                    <div class="karne-satir-ust"><span>${kacis(r.ad)}</span><span>%${r.yuzde}</span></div>
                                    <div class="karne-cubuk"><span class="${r.uyari ? 'uyari' : ''}" style="width:${r.yuzde}%;animation-delay:${i * 110 + 180}ms"></span></div>
                                </div>`).join('')}
                        </div>
                        <p style="font-size:1.02cqw;opacity:.85;border-top:1px solid rgba(255,255,255,.15);padding-top:.8cqw">
                            Zayıf görünen kazanımlar anında koçluk planına ve tamamen yanlışlarından oluşan soru bankasına aktarılır.
                        </p>
                    </div>
                </div>`;
        },

        // 9 — Veli Bilgilendirme (İkon+başlık yan yana, alt koyu kartlar kompakt!)
        veli() {
            const v = durum.veri.ortakEkosistem.veliBilgilendirme;
            const prodil = durum.marka === 'prodil';
            const ikonlar = ['grafik', 'mesaj', 'tik'];
            return `
                ${baslik(kacis(v.baslik), kacis(v.altBaslik))}
                <div class="izgara izgara-3" style="margin-bottom:1.25cqw">
                    ${v.kanallar.map((c, i) => `
                        <div class="kart anim-kart" style="animation-delay:${i * 75}ms">
                            <div class="kart-baslik-satir">
                                <span class="kart-ikon ${i === 1 ? 'kirmizi' : ''}">${ikon(ikonlar[i])}</span>
                                <h3>${kacis(c.ad)}</h3>
                            </div>
                            <p style="font-size:1.12cqw">${kacis(c.aciklama)}</p>
                        </div>`).join('')}
                </div>
                ${prodil ? `
                    <div class="izgara izgara-2" style="align-items:start">
                        ${v.prodilEkstra.map((x, i) => `
                            <div class="kart koyu anim-kart" style="animation-delay:${(i + 3) * 75}ms">
                                <div class="kart-baslik-satir">
                                    <span class="kart-ikon kirmizi">${ikon('tik')}</span>
                                    <h3>${kacis(x.baslik)}</h3>
                                </div>
                                <p style="font-size:1.12cqw">${kacis(x.aciklama)}</p>
                            </div>`).join('')}
                    </div>` : `
                    <div class="kart koyu anim-kart" style="animation-delay:240ms">
                        <div class="kart-baslik-satir">
                            <span class="kart-ikon kirmizi">${ikon('tik')}</span>
                            <h3>Şeffaf Süreç, Sıfır Belirsizlik</h3>
                        </div>
                        <p style="font-size:1.15cqw">Öğrencinin yoklama, ödev ve deneme gelişimi düzenli olarak K12, WhatsApp ve SMS üzerinden velimizle paylaşılır; ihtiyaç duyulan her anda birebir veli görüşmesi planlanır.</p>
                    </div>`}`;
        },

        // 10 — Seminerler (İkon + başlık yan yana)
        seminerler() {
            const s = durum.veri.ortakEkosistem.seminerler;
            const ikonlar = ['ampul', 'hedef', 'dunya', 'kisi'];
            return `
                ${baslik(kacis(s.baslik), kacis(s.not))}
                <div class="izgara izgara-2" style="align-content:start">
                    ${s.liste.map((x, i) => `
                        <div class="kart anim-kart" style="animation-delay:${i * 75}ms">
                            <div class="kart-baslik-satir">
                                <span class="kart-ikon ${i % 2 ? 'kirmizi' : ''}">${ikon(ikonlar[i])}</span>
                                <h3>${kacis(x.ad)}</h3>
                            </div>
                            <p style="font-size:1.14cqw">${kacis(x.aciklama)}</p>
                        </div>`).join('')}
                </div>`;
        },

        // 11 — Dijital Çalışma Odası (İkon + başlık yan yana)
        dijital(m, p) {
            const d = durum.veri.ortakEkosistem.dijitalPlatform;
            const araclar = d.araclar.filter((a) => (durum.marka === 'prodil' && p.alanTipi !== 'tyt') || a.kapsam === 'ortak');
            const kolon = araclar.length <= 2 ? 'izgara-2' : 'izgara-3';
            return `
                ${baslik(kacis(d.baslik), 'Kartlara tıklayarak aracı sunum içinde canlı inceleyebilirsiniz.')}
                <div class="izgara ${kolon}" style="align-content:start">
                    ${araclar.map((a, i) => `
                        <button type="button" class="kart dijital-kart anim-kart ${i === 0 && araclar.length <= 2 ? 'koyu' : ''}"
                            style="animation-delay:${i * 60}ms"
                            data-web-url="${kacis(a.url)}" data-web-baslik="${kacis(a.ad)}">
                            <div class="kart-baslik-satir">
                                <span class="kart-ikon ${(i === 0 && araclar.length <= 2) || i % 2 ? 'kirmizi' : ''}">${ikon(['kitap', 'tik', 'hedef', 'grafik', 'saat', 'mesaj'][i % 6])}</span>
                                <h3>${kacis(a.ad)}</h3>
                            </div>
                            <p style="font-size:1.08cqw">${kacis(a.ozet)}</p>
                            <span class="link-satir">${ikon('dis')} ${kacis(a.gosterimUrl)}</span>
                        </button>`).join('')}
                </div>`;
        },

        // 12 — Erken Başlangıç Programı (Sadece 11 ve 12. sınıflar — 3. slayt ile aynı görsel dil)
        erken_baslangic(m, p) {
            const eb = p.erkenBaslangic;
            if (!eb) return '';
            const gunKisa = { 'Pazartesi': 'P.tesi', 'Salı': 'Salı', 'Çarşamba': 'Çar', 'Perşembe': 'Per', 'Cuma': 'Cuma', 'Cumartesi': 'C.tesi', 'Pazar': 'Pazar' };
            const gunSaat = {};
            const branslar = [];
            eb.gunler.forEach((g) => {
                const anahtar = gunKisa[g.gun] || g.gun;
                gunSaat[anahtar] = g.dersler.reduce((t, d) => t + d.saat, 0);
                g.dersler.forEach((d) => branslar.push(d));
            });
            const dil = branslar.filter((b) => b.dil).reduce((t, b) => t + b.saat, 0);
            const genel = eb.haftalikDers - dil;
            const ozet = (dil && genel)
                ? `<span><i></i>TYT: ${genel} saat</span><span><i class="k"></i>DİL: ${dil} saat</span>`
                : (dil
                    ? `<span><i class="k"></i>DİL: ${dil} saat</span>`
                    : `<span><i></i>TYT: ${genel} saat</span><span><i></i>${branslar.length} branş</span>`);
            return `
                ${baslik(kacis(eb.baslik), 'Yeni sezon için erken kayıt yaptıran öğrencilerimiz yazı beklemeden şimdiden tempoya başlar.', eb.tarihAraligi)}
                <div class="program-duzen">
                    <div class="kart koyu toplam-kart anim-kart">
                        <div class="erken-ust-etiket">ERKEN BAŞLANGIÇ</div>
                        <div class="buyuk" data-sayac="${eb.haftalikDers}">${eb.haftalikDers}</div>
                        <div class="birim">saat / hafta ders</div>
                        <hr>
                        <div class="erken-tarih-kutu">
                            <div><span>Başlangıç</span><strong>28 Şubat 2026</strong></div>
                            <div><span>Bitiş</span><strong>25 Haziran 2026</strong></div>
                        </div>
                    </div>
                    <div class="erken-sag">
                        <div>
                            <div class="gunler">
                                ${GUNLER.map((g, i) => {
                                    const v = gunSaat[g];
                                    const hs = g === 'C.tesi' || g === 'Pazar';
                                    if (!v) return `<div class="gun bos ${hs ? 'haftasonu' : ''} anim-kart" style="animation-delay:${i * 35}ms"><div class="gun-ad">${g}</div><div class="gun-deger">—</div><div class="gun-birim">${hs ? 'H.Sonu' : '&nbsp;'}</div></div>`;
                                    return `<div class="gun ${hs ? 'haftasonu' : ''} anim-kart" style="animation-delay:${i * 35}ms"><div class="gun-ad">${g}</div><div class="gun-deger">${v}</div><div class="gun-birim">${hs ? 'saat • H.Sonu' : 'saat'}</div></div>`;
                                }).join('')}
                            </div>
                            <div class="brans-baslik"><h3>Branş Bazlı Dersler</h3><div class="brans-ozet">${ozet}</div></div>
                            <div class="branslar">
                                ${branslar.map((b, i) => `
                                    <div class="brans-kart ${b.dil ? 'dil' : ''}" style="animation-delay:${i * 45}ms">
                                        <span class="ad" title="${kacis(b.ad)}">${kacis(b.ad)}</span>
                                        <span class="saat-rozet">${b.saat} saat</span>
                                        <span class="serit-isik" style="animation-delay:${i * 55 + 120}ms"></span>
                                    </div>`).join('')}
                            </div>
                        </div>
                        <div class="izgara izgara-2">
                            <div class="kart vurgu-kenar anim-kart" style="animation-delay:260ms">
                                <h3>Sezona Aylar Önceden Hazır Başlayın</h3>
                                <p>Temel konular, paragraf hızı ve sınav çalışma disiplini yaz gelmeden oturtulur; yeni döneme önde girilir.</p>
                            </div>
                            <div class="kart vurgu-kenar anim-kart" style="animation-delay:320ms">
                                <h3>Pakete Dahil — Ek Ücret Yok</h3>
                                <p>28 Şubat – 25 Haziran 2026 arası tüm erken başlangıç dersleri gelecek sezon kaydının avantajı olarak ücretsizdir.</p>
                            </div>
                        </div>
                    </div>
                </div>`;
        },

        // 13 — Özet Çıpa (Tüm Ekosistem)
        ozet_cipa(m, p) {
            const prodil = durum.marka === 'prodil';
            const kaynakOge = p.ozetKaynakEtiketi
                ? [p.ozetKaynakEtiketi[0], p.ozetKaynakEtiketi[1] || '', false]
                : (prodil
                    ? ['Tam Dil Seti', '(YDS, DİLKO, ELS, Modern English)', false]
                    : ['2 Takım Soru Bankası', '(26 Seçkin Yayınevi)', false]);
            const ogeler = [
                [`Haftada ${p.haftalikToplamSaat} Saat Ders`, '', false],
                ...(p.erkenBaslangic ? [[p.erkenBaslangic.baslik, p.erkenBaslangic.ozetAlt, true]] : []),
                ['Her Hafta Deneme Sınavı', '', false],
                [p.ozetDenemeEtiketi || 'En Az 80 Adet Deneme Sınavı', '', false],
                kaynakOge,
                ['Kişiye Özel Basılı Soru Bankası', '', true],
                ['Hafta İçi 22:00’a Kadar Kütüphane', '', true],
                ['Kişiye Özel Dolap (Kütüphane)', '', false],
                ['Bireysel Koçluk & Haftalık Takip', '', false],
                ['Ayrıntılı Karne (K12)', '', false],
                ['Veli Bilgilendirme Sistemi', '(K12 • WhatsApp • SMS)', false],
                ['Seminerler', '(En az 4 tane pakete dahil)', true],
                ['Dijital Çalışma Odası (prodil.net)', '', false]
            ];
            if (prodil) {
                ogeler.splice(9, 0,
                    ['Bireysel Veli Toplantıları', '', true],
                    [p.alanTipi === 'tyt' ? 'K12 Konu & Kazanım Analizi' : 'Soru Bazlı Deneme Analizi', '', false]
                );
            }
            return `
                ${baslik('Tüm Ekosistem')}
                <div class="ozet-izgara">
                    ${ogeler.slice(0, 15).map(([ana, alt, ozel], i) => `
                        <div class="ozet-oge ${ozel ? 'ozel' : ''}" style="animation-delay:${i * 40}ms">
                            <span class="tik">${ikon('tik')}</span>
                            <span class="metin-kutu">
                                <span>${kacis(ana)}</span>
                                ${alt ? `<span class="alt-kucuk">${kacis(alt)}</span>` : ''}
                            </span>
                        </div>`).join('')}
                </div>
                <div class="ozet-serit">
                    <div>Yıllık ~${sayiTr(p.yillikTahminiSaat)} saat ders + ~${sayiTr(p.toplamEkosistemSaat || p.yillikTahminiSaat)}+ saat toplam destek</div>
                    <span>Ek ücret yok • Gizli maliyet yok</span>
                </div>`;
        },

        // 13 — Eğitim Yatırımı (Fiyat — Tüm ekosistem saatine göre ~100 ₺ / saat)
        fiyat(m, p) {
            const f = p.fiyat;
            const tasarruf = f.taksitli - f.pesin;
            const toplamSaat = p.toplamEkosistemSaat || p.yillikTahminiSaat;
            const saatlik = f.pesin / toplamSaat;
            const perde = durum.fiyatAcik ? '' : `
                <div class="kilit-perde">
                    <div>
                        <div class="kilit-ikon">${ikon('kilit')}</div>
                        <h3>Eğitim Yatırımı</h3>
                        <p>Ödeme seçenekleri görüşmecimiz tarafından birlikte incelenecektir.</p>
                        <button type="button" class="yalniz-yonetim" data-eylem="fiyat">Ödeme Seçeneklerini Göster</button>
                    </div>
                </div>`;
            return `
                ${perde}
                ${baslik('Ödeme Seçenekleri', '', `${durum.veri.meta.sezon} Sezonu`)}
                <div class="fiyat-duzen">
                    <div class="kart koyu fiyat-kart anim-kart" style="animation-delay:40ms">
                        <span class="serit">Önerilen</span>
                        <div class="baslik">Peşin Ödeme</div>
                        <div class="tutar">${tl(f.pesin)}</div>
                        <div class="tasarruf">${tl(tasarruf)} avantaj</div>
                    </div>
                    <div class="kart fiyat-kart anim-kart" style="animation-delay:110ms">
                        <div class="baslik">${f.taksitSayisi} Taksit</div>
                        <div class="tutar">${tl(f.taksitli)}</div>
                        <div class="not">${f.taksitSayisi} × ${tl(f.taksitli / f.taksitSayisi)}</div>
                    </div>
                    <div class="kart fiyat-kart vurgu-kenar anim-kart" style="animation-delay:180ms">
                        <div class="baslik">Toplam Destek Saati Başına</div>
                        <div class="tutar" style="color:var(--vurgu)">~${tl(saatlik)}</div>
                        <div class="not">${sayiTr(p.yillikTahminiSaat)} saat ders + 22:00 kütüphane, deneme, koçluk & seminer (~${sayiTr(toplamSaat)}+ saat)</div>
                    </div>
                </div>
                <div class="hesaplayici anim-kart" style="animation-delay:240ms">
                    <div class="kart">
                        <div class="hesap-form" id="hesap-form">
                            <div>
                                <label for="h-tip">Ödeme Tipi</label>
                                <select id="h-tip">
                                    <option value="pesin" ${durum.hesap.tip === 'pesin' ? 'selected' : ''}>Peşin</option>
                                    <option value="taksit" ${durum.hesap.tip === 'taksit' ? 'selected' : ''}>Taksitli</option>
                                </select>
                            </div>
                            <div class="hesap-alan" data-taksit-gerektirir>
                                <label for="h-taksit">Taksit Sayısı</label>
                                <select id="h-taksit" ${durum.hesap.tip === 'pesin' ? 'disabled' : ''}>
                                    ${Array.from({ length: f.taksitSayisi - 1 }, (_, i) => i + 2).map((n) => `<option value="${n}" ${durum.hesap.taksit === n ? 'selected' : ''}>${n} Taksit</option>`).join('')}
                                </select>
                                ${durum.hesap.tip === 'pesin' ? '<span class="kilitli-katman" data-uyari-taksit title="Ödeme tipini Taksitli seçin"></span>' : ''}
                            </div>
                            <div class="hesap-alan" data-taksit-gerektirir>
                                <label for="h-pesinat">Peşinat (₺)</label>
                                <input id="h-pesinat" type="number" min="0" step="1000" value="${durum.hesap.pesinat || ''}" placeholder="0" ${durum.hesap.tip === 'pesin' ? 'disabled' : ''}>
                                ${durum.hesap.tip === 'pesin' ? '<span class="kilitli-katman" data-uyari-taksit title="Ödeme tipini Taksitli seçin"></span>' : ''}
                                <div class="hesap-uyari" id="hesap-uyari" role="status" aria-live="polite">Ödeme tipini <strong>Taksitli</strong> seçin</div>
                            </div>
                            <div class="hesap-burs">
                                <label for="h-indirim">Burs İndirimi: <span class="aralik-deger" id="h-indirim-deger">%${durum.hesap.indirim}</span></label>
                                <input id="h-indirim" type="range" min="0" max="50" step="5" value="${durum.hesap.indirim}">
                            </div>
                            <div>
                                <label for="h-ozel">Özel İndirim (₺)</label>
                                <input id="h-ozel" type="number" min="0" step="1000" value="${durum.hesap.ozelIndirim || ''}" placeholder="0">
                            </div>
                        </div>
                    </div>
                    <div class="kart koyu hesap-sonuc" id="hesap-sonuc"></div>
                </div>`;
        }
    };

    /* -----------------------------------------------------------------
       Ödeme hesaplayıcı
       ----------------------------------------------------------------- */
    function hesapla() {
        const sonuc = $('#hesap-sonuc');
        if (!sonuc) return;
        const f = program().fiyat;
        const h = durum.hesap;
        const taban = h.tip === 'pesin' ? f.pesin : f.taksitli;
        const bursIndirim = taban * (h.indirim / 100);
        const bursSonrasi = Math.max(0, taban - bursIndirim);
        const ozelIndirim = Math.min(Math.max(0, Number(h.ozelIndirim) || 0), bursSonrasi);
        const toplam = Math.max(0, bursSonrasi - ozelIndirim);
        let satirlar = `
            <div class="satir"><span>Liste fiyatı (${h.tip === 'pesin' ? 'peşin' : 'taksitli'})</span><strong>${tl(taban)}</strong></div>
            ${h.indirim ? `<div class="satir"><span>Burs indirimi (%${h.indirim})</span><strong>− ${tl(bursIndirim)}</strong></div>` : ''}
            ${ozelIndirim ? `<div class="satir"><span>Özel indirim</span><strong>− ${tl(ozelIndirim)}</strong></div>` : ''}`;
        if (h.tip === 'taksit') {
            const pesinat = Math.min(Math.max(0, Number(h.pesinat) || 0), toplam);
            const aylik = (toplam - pesinat) / h.taksit;
            satirlar += `
                ${pesinat ? `<div class="satir"><span>Peşinat</span><strong>${tl(pesinat)}</strong></div>` : ''}
                <div class="satir"><span>Aylık taksit</span><strong>${h.taksit} × ${tl(aylik)}</strong></div>`;
        }
        satirlar += `<div class="satir toplam"><span>Toplam Yatırım</span><span>${tl(toplam)}</span></div>`;
        sonuc.innerHTML = satirlar;
        if (!TV_MODU) {
            notOdemeOnizlemeGuncelle();
            tvDurumGonder(false);
        }
    }

    /* -----------------------------------------------------------------
       Gezinme & Modlar
       ----------------------------------------------------------------- */
    function slaytaGit(i) {
        if (durum.wpModu) {
            durum.wpModu = false;
            document.body.classList.remove('wp-modu');
            const wpAlan = $('#wp-alan');
            if (wpAlan) wpAlan.hidden = true;
            window.KurumsalWpAraci?.tumModallariKapat();
            wpButonDurumuGuncelle();
        }
        if (durum.kelimeModu) {
            kelimePanelKapat(true);
        }
        const toplam = slaytlar().length;
        durum.slayt = Math.max(0, Math.min(toplam - 1, i));
        ciz();
    }

    function wpButonDurumuGuncelle() {
        const acik = durum.wpModu;
        const yanBtn = $('#yan-wp-btn');
        if (yanBtn) yanBtn.setAttribute('aria-current', acik ? 'true' : 'false');
        const ustBtn = $('#wp-btn');
        if (ustBtn) {
            ustBtn.classList.toggle('wp-aktif', acik);
            const yazi = ustBtn.querySelector('.yazi');
            if (yazi) yazi.textContent = acik ? 'Sunuma Dön' : 'WhatsApp';
        }
    }

    function wpPanelAc() {
        if (!durum.veri) return;
        if (durum.kelimeModu) kelimePanelKapat(true);
        sunumModundanCik();
        durum.wpModu = true;
        document.body.classList.add('wp-modu');
        document.body.classList.remove('menu-acik');
        const wpAlan = $('#wp-alan');
        if (wpAlan) {
            if (!window.KurumsalWpAraci?.hazirMi()) window.KurumsalWpAraci?.kur(wpAlan);
            wpAlan.hidden = false;
        }
        document.querySelectorAll('#slayt-listesi button[aria-current="true"]').forEach((b) => b.setAttribute('aria-current', 'false'));
        $('#ust-baslik').textContent = 'WhatsApp & Arama Takip Paneli';
        $('#ust-alt').textContent = 'Sakarya Pratik Hafıza & PRODİL — Çift Mesaj, Arama Takibi, SMS & Yedekleme';
        wpButonDurumuGuncelle();
    }

    function wpPanelKapat() {
        if (!durum.wpModu) return;
        durum.wpModu = false;
        document.body.classList.remove('wp-modu');
        const wpAlan = $('#wp-alan');
        if (wpAlan) wpAlan.hidden = true;
        window.KurumsalWpAraci?.tumModallariKapat();
        wpButonDurumuGuncelle();
        ciz();
    }

    function wpPanelDegistir() {
        durum.wpModu ? wpPanelKapat() : wpPanelAc();
    }

    function kelimePanelAc() {
        if (!durum.veri) return;
        if (durum.wpModu) {
            durum.wpModu = false;
            const wpAlan = $('#wp-alan');
            if (wpAlan) wpAlan.hidden = true;
            window.KurumsalWpAraci?.tumModallariKapat();
            wpButonDurumuGuncelle();
        }
        sunumModundanCik();
        durum.kelimeModu = true;
        document.body.classList.add('wp-modu');
        document.body.classList.remove('menu-acik');
        const kAlan = $('#kelime-alan');
        if (kAlan) {
            kAlan.hidden = false;
            window.ProdilKelimeAdmin?.mount(kAlan);
        }
        const kBtn = $('#yan-kelime-btn');
        if (kBtn) kBtn.setAttribute('aria-current', 'true');
        document.querySelectorAll('#slayt-listesi button[aria-current="true"]').forEach((b) => b.setAttribute('aria-current', 'false'));
        $('#ust-baslik').textContent = 'Eğitim Portalı Yönetimi';
        $('#ust-alt').textContent = 'Öğrenci kilitleri, roller, onay kutulu yetkiler ve Tam Röntgen takibi';
    }

    function kelimePanelKapat(sessiz) {
        if (!durum.kelimeModu) return;
        durum.kelimeModu = false;
        if (!durum.wpModu) document.body.classList.remove('wp-modu');
        const kAlan = $('#kelime-alan');
        if (kAlan) kAlan.hidden = true;
        const kBtn = $('#yan-kelime-btn');
        if (kBtn) kBtn.setAttribute('aria-current', 'false');
        if (!sessiz) ciz();
    }

    function kelimePanelDegistir() {
        durum.kelimeModu ? kelimePanelKapat(false) : kelimePanelAc();
    }

    function sunumModunaGir() {
        document.body.classList.add('sunum-modu');
        document.body.classList.remove('cekmece-acik', 'not-acik', 'menu-acik');
        document.documentElement.requestFullscreen?.().catch(() => {});
    }

    function sunumModundanCik() {
        document.body.classList.remove('sunum-modu', 'fare-hareketli');
        if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    }

    function sunumModuDegistir() {
        document.body.classList.contains('sunum-modu') ? sunumModundanCik() : sunumModunaGir();
    }

    function fiyatKilidiDegistir() {
        durum.fiyatAcik = !durum.fiyatAcik;
        ciz();
    }

    function cekmeceAc(sinif) {
        if (document.body.classList.contains('sunum-modu')) return;
        const acikti = document.body.classList.contains(sinif);
        document.body.classList.remove('cekmece-acik', 'not-acik');
        if (!acikti) document.body.classList.add(sinif);
    }

    function cekmeceKapat() {
        document.body.classList.remove('cekmece-acik', 'not-acik');
    }

    /* -----------------------------------------------------------------
       Olay dinleyicileri
       ----------------------------------------------------------------- */
    function olaylariBagla() {
        $('#giris-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const sifre = $('#sifre').value;
            if (sifre) girisYap(sifre);
        });

        $('#sifre-goster').addEventListener('click', () => {
            const g = $('#sifre');
            const gizli = g.type === 'password';
            g.type = gizli ? 'text' : 'password';
            $('#sifre-goster').textContent = gizli ? 'Gizle' : 'Göster';
        });

        // Form & seçim değişiklikleri
        document.addEventListener('change', (e) => {
            if (!durum.veri) return;
            if (e.target.id === 'not-kaynak') {
                const kat = KAYNAK_AGACI[e.target.value];
                const altEl = $('#not-kaynak-alt');
                const detayEl = $('#not-kaynak-detay');
                yerindeDigerKapat(altEl, 'kutu-kaynak-alt-diger');
                if (kat && kat.alt.length) {
                    altEl.innerHTML =
                        '<option value="" disabled selected hidden>Alt seçenek seçiniz…</option>' +
                        kat.alt.map((x) => `<option value="${kacis(x)}">${kacis(x)}</option>`).join('') +
                        '<option value="__diger__" class="opt-diger">Diğer (Yaz…)</option>';
                    altEl.value = '';
                    altEl.hidden = false;
                    altEl.classList.add('secim-bekliyor');
                } else {
                    altEl.innerHTML = '';
                    altEl.hidden = true;
                    altEl.classList.remove('secim-bekliyor');
                }
                if (kat && kat.detay) {
                    detayEl.placeholder = kat.detay;
                    detayEl.hidden = false;
                    if (e.target.value === 'Diğer') detayEl.focus();
                } else {
                    detayEl.value = '';
                    detayEl.hidden = true;
                }
            } else if (e.target.id === 'not-kaynak-alt') {
                const altEl = e.target;
                altEl.classList.toggle('secim-bekliyor', !altEl.value);
                if (altEl.value === '__diger__') {
                    yerindeDigerAc(altEl, 'kutu-kaynak-alt-diger');
                }
            // Çoklu katılımcı checkbox mantığı (Anne/Baba/Diğer <-> Veli akıllı geçiş)
            } else if (e.target.closest('#katilimci-liste') && e.target.type === 'checkbox') {
                const val = e.target.value;
                if (e.target.checked && ['Anne', 'Baba', '__diger__'].includes(val)) {
                    const veliCb = $('#katilimci-liste input[value="Veli"]');
                    if (veliCb) veliCb.checked = false;
                } else if (e.target.checked && val === 'Veli') {
                    ['Anne', 'Baba'].forEach((k) => {
                        const cb = $(`#katilimci-liste input[value="${k}"]`);
                        if (cb) cb.checked = false;
                    });
                }
                if (val === '__diger__') {
                    const kutu = $('#katilimci-diger-kutu');
                    kutu.hidden = !e.target.checked;
                    if (e.target.checked) $('#not-katilimci-diger')?.focus();
                    else if ($('#not-katilimci-diger')) $('#not-katilimci-diger').value = '';
                }
                katilimciOzetGuncelle();
            } else if (e.target.id === 'not-kardes') {
                if (e.target.value === '__diger__') yerindeDigerAc(e.target, 'kutu-kardes-diger');
            } else if (e.target.id === 'not-gorusmeci') {
                if (e.target.value === '__diger__') yerindeDigerAc(e.target, 'kutu-gorusmeci-diger');
                gorusmeciKaydet();
            } else if (e.target.id === 'not-sonuc') {
                if (e.target.value === '__diger__') yerindeDigerAc(e.target, 'kutu-sonuc-diger');
            } else if (e.target.id === 'not-cekince') {
                const rakip = $('#not-cekince-rakip');
                if (e.target.value === '__diger__') {
                    if (rakip) { rakip.hidden = true; rakip.value = ''; }
                    yerindeDigerAc(e.target, 'kutu-cekince-diger');
                } else if (e.target.value === 'Başka Kurum Kıyaslıyor') {
                    if (rakip) { rakip.hidden = false; rakip.focus(); }
                } else if (rakip) {
                    rakip.hidden = true;
                    rakip.value = '';
                }
            }
            if (e.target.closest('#cekmece-not')) taslakKaydet();
        });

        document.addEventListener('click', (e) => {
            if (!durum.veri) return;
            // Klavye kısayolları dışarı tıklayınca kapansın
            if (!e.target.closest('details.kisayollar')) {
                document.querySelectorAll('details.kisayollar[open]').forEach((d) => d.removeAttribute('open'));
            }
            // Yan menüdeki kurum açılır listeleri
            if (!e.target.closest('.kurum-menu')) {
                document.querySelectorAll('.kurum-menu.acik').forEach((m) => m.classList.remove('acik'));
            }
            const kurumAc = e.target.closest('[data-kurum-ac]');
            if (kurumAc) {
                const hedefMenu = $(`#menu-${kurumAc.dataset.kurumAc}`);
                const acikti = hedefMenu?.classList.contains('acik');
                document.querySelectorAll('.kurum-menu.acik').forEach((m) => m.classList.remove('acik'));
                if (!acikti) hedefMenu?.classList.add('acik');
                return;
            }
            const progSec = e.target.closest('[data-prog-sec]');
            if (progSec) {
                const [yeniMarka, yeniProg] = progSec.dataset.progSec.split('|');
                if (yeniMarka !== durum.marka || yeniProg !== durum.programId) {
                    durum.fiyatAcik = false;
                    durum.hesap = varsayilanHesap();
                }
                durum.marka = yeniMarka;
                durum.programId = yeniProg;
                if (durum.wpModu) {
                    durum.wpModu = false;
                    document.body.classList.remove('wp-modu');
                    const wpAlan = $('#wp-alan');
                    if (wpAlan) wpAlan.hidden = true;
                    wpButonDurumuGuncelle();
                }
                document.querySelectorAll('.kurum-menu.acik').forEach((m) => m.classList.remove('acik'));
                document.body.classList.remove('menu-acik');
                ciz();
                return;
            }
            if (!e.target.closest('#katilimci-secici')) {
                $('#katilimci-secici')?.classList.remove('acik');
            }
            // Özel okul seçici dışına tıklanınca kapat
            if (!e.target.closest('#okul-secici')) {
                $('#okul-secici')?.classList.remove('acik');
            }
            const kanalBtn = e.target.closest('[data-kanal]');
            if (kanalBtn) {
                document.querySelectorAll('#kanal-secici .kanal-btn').forEach((b) => b.classList.toggle('aktif', b === kanalBtn));
                taslakKaydet();
                return;
            }
            const geriBtn = e.target.closest('[data-geri]');
            if (geriBtn) {
                const [secId, varsayilan, kutuId] = geriBtn.dataset.geri.split('|');
                const secEl = $(`#${secId}`);
                yerindeDigerKapat(secEl, kutuId);
                if (secId === 'okul-secici') {
                    $('#not-okul').value = '';
                    $('#not-okul-yazi').textContent = 'Seçiniz…';
                } else if (secEl) {
                    secEl.value = varsayilan;
                    if (secId === 'not-kaynak-alt') secEl.classList.add('secim-bekliyor');
                    if (secId === 'not-gorusmeci') gorusmeciKaydet();
                }
                taslakKaydet();
                return;
            }
            const okulOge = e.target.closest('[data-okul-sec]');
            if (okulOge) {
                const deger = okulOge.dataset.okulSec;
                $('#not-okul').value = deger;
                const yazi = $('#not-okul-yazi');
                if (deger === '__diger__') {
                    yazi.textContent = 'Diğer…';
                    yerindeDigerAc($('#okul-secici'), 'kutu-okul-diger');
                } else {
                    yazi.innerHTML = okulBicimliHtml(deger);
                }
                $('#okul-secici')?.classList.remove('acik');
                taslakKaydet();
                return;
            }
            // Modal arka planına tıklama
            if (e.target.id === 'web-modal-perde') {
                webModalKapat();
                return;
            }
            if (e.target.closest('[data-uyari-taksit]')) {
                const uyari = $('#hesap-uyari');
                const tipEl = $('#h-tip');
                if (uyari) {
                    uyari.classList.add('goster');
                    clearTimeout(uyari._t);
                    uyari._t = setTimeout(() => uyari.classList.remove('goster'), 2800);
                }
                if (tipEl) {
                    tipEl.classList.remove('dikkat-parla');
                    void tipEl.offsetWidth;
                    tipEl.classList.add('dikkat-parla');
                }
                return;
            }
            const webHedef = e.target.closest('[data-web-url]');
            if (webHedef) {
                webModalAc(webHedef.dataset.webUrl, webHedef.dataset.webBaslik);
                return;
            }
            const hedef = e.target.closest('[data-slayt],[data-eylem]');
            if (!hedef) return;
            if (hedef.dataset.slayt) {
                slaytaGit(Number(hedef.dataset.slayt));
                document.body.classList.remove('menu-acik');
            } else {
                ({
                    fiyat: fiyatKilidiDegistir,
                    itiraz: () => cekmeceAc('cekmece-acik'),
                    not: () => cekmeceAc('not-acik'),
                    cekmeceKapat,
                    notWp: () => notGonder('wp'),
                    notMail: () => notGonder('mail'),
                    notKopyala: () => notGonder('kopyala'),
                    notTemizle: notFormunuTemizle,
                    veliWp: veliyeOzetGonder,
                    takvim: googleTakvimeEkle,
                    okulAc: () => {
                        const sec = $('#okul-secici');
                        if (!sec) return;
                        const aciliyor = !sec.classList.contains('acik');
                        sec.classList.toggle('acik', aciliyor);
                        if (aciliyor) {
                            const ara = $('#okul-ara');
                            if (ara) {
                                ara.value = '';
                                document.querySelectorAll('#okul-secici .ozel-secici-oge').forEach((b) => { b.hidden = false; });
                                setTimeout(() => ara.focus(), 20);
                            }
                        }
                    },
                    katilimciAc: () => $('#katilimci-secici')?.classList.toggle('acik'),
                    wpPanel: wpPanelDegistir,
                    kelimePanel: kelimePanelDegistir,
                    tvAc: tvPencereAc,
                    sunum: sunumModuDegistir,
                    kilitle,
                    webKapat: webModalKapat,
                    geri: () => slaytaGit(durum.slayt - 1),
                    ileri: () => slaytaGit(durum.slayt + 1),
                    menu: () => document.body.classList.toggle('menu-acik')
                })[hedef.dataset.eylem]?.();
            }
        });

        document.addEventListener('blur', (e) => {
            if (e.target.id === 'not-ogrenci' || e.target.id === 'not-veli') {
                const yeni = trBasHarfBuyut(e.target.value);
                if (yeni !== e.target.value) {
                    e.target.value = yeni;
                    taslakKaydet();
                }
            }
        }, true);

        document.addEventListener('input', (e) => {
            if (e.target.id === 'okul-ara') {
                const q = e.target.value.trim().toLocaleLowerCase('tr-TR');
                document.querySelectorAll('#okul-secici .ozel-secici-oge').forEach((b) => {
                    if (b.dataset.okulSec === '__diger__') { b.hidden = false; return; }
                    b.hidden = Boolean(q) && !b.dataset.okulSec.toLocaleLowerCase('tr-TR').includes(q);
                });
                return;
            }
            if (e.target.id === 'not-tel-ogrenci' || e.target.id === 'not-tel-veli') {
                e.target.value = trTelefonGosterim(e.target.value);
                taslakKaydet();
                return;
            }
            if (e.target.id === 'not-katilimci-diger') { katilimciOzetGuncelle(); taslakKaydet(); return; }
            if (e.target.id === 'not-gorusmeci-diger') { gorusmeciKaydet(); return; }
            if (e.target.closest('#cekmece-not')) { taslakKaydet(); return; }
            if (!e.target.closest('#hesap-form')) return;
            const h = durum.hesap;
            if (e.target.id === 'h-tip') {
                h.tip = e.target.value;
                const pesinMi = h.tip === 'pesin';
                $('#h-taksit').disabled = pesinMi;
                $('#h-pesinat').disabled = pesinMi;
                document.querySelectorAll('[data-taksit-gerektirir]').forEach((kutu) => {
                    const katman = kutu.querySelector('.kilitli-katman');
                    if (pesinMi && !katman) {
                        const s = document.createElement('span');
                        s.className = 'kilitli-katman';
                        s.dataset.uyariTaksit = '';
                        s.title = 'Ödeme tipini Taksitli seçin';
                        kutu.appendChild(s);
                    } else if (!pesinMi && katman) {
                        katman.remove();
                    }
                });
                $('#hesap-uyari')?.classList.remove('goster');
            }
            if (e.target.id === 'h-taksit') h.taksit = Number(e.target.value);
            if (e.target.id === 'h-pesinat') h.pesinat = Number(e.target.value) || 0;
            if (e.target.id === 'h-indirim') {
                h.indirim = Number(e.target.value);
                $('#h-indirim-deger').textContent = `%${h.indirim}`;
            }
            if (e.target.id === 'h-ozel') h.ozelIndirim = Number(e.target.value) || 0;
            hesapla();
        });

        document.addEventListener('keydown', (e) => {
            if (!durum.veri) return;
            if (e.key === 'Enter' && e.target.id === 'not-katilimci-diger') {
                e.preventDefault();
                $('#katilimci-secici')?.classList.remove('acik');
                return;
            }
            if (e.key === 'Escape') {
                if (window.KurumsalWpAraci?.tumModallariKapat()) return;
                if (document.body.classList.contains('web-modal-acik')) { webModalKapat(); return; }
                sunumModundanCik();
                cekmeceKapat();
                document.body.classList.remove('menu-acik');
                return;
            }
            if (document.body.classList.contains('web-modal-acik')) return;
            if (document.body.classList.contains('cekmece-acik') || document.body.classList.contains('not-acik')) return;
            if (e.target.matches('input, select, textarea')) return;
            const t = e.key.toLocaleLowerCase('tr-TR');
            if (t === 'w') { wpPanelDegistir(); return; }
            if (durum.wpModu) {
                if (t === 'l') kilitle();
                return;
            }
            if (['arrowright', 'pagedown', ' '].includes(t)) { e.preventDefault(); slaytaGit(durum.slayt + 1); }
            else if (['arrowleft', 'pageup'].includes(t)) { e.preventDefault(); slaytaGit(durum.slayt - 1); }
            else if (t === 'home') slaytaGit(0);
            else if (t === 'end') slaytaGit(slaytlar().length - 1);
            else if (t === 'f') sunumModuDegistir();
            else if (t === 't') tvPencereAc();
            else if (t === 'p') fiyatKilidiDegistir();
            else if (t === 'i' || t === 'ı' || t === 'i̇') cekmeceAc('cekmece-acik');
            else if (t === 'n') cekmeceAc('not-acik');
            else if (t === 'l') kilitle();
        });

        document.addEventListener('fullscreenchange', () => {
            if (!document.fullscreenElement) document.body.classList.remove('sunum-modu', 'fare-hareketli');
        });

        document.addEventListener('mousemove', () => {
            bostaSayaciniSifirla();
            if (!document.body.classList.contains('sunum-modu')) return;
            document.body.classList.add('fare-hareketli');
            clearTimeout(fareZamanlayici);
            fareZamanlayici = setTimeout(() => document.body.classList.remove('fare-hareketli'), 2200);
        });
        ['keydown', 'click', 'touchstart'].forEach((o) => document.addEventListener(o, bostaSayaciniSifirla, { passive: true }));

        let dokunX = null;
        document.addEventListener('touchstart', (e) => { if (e.target.closest('#sahne')) dokunX = e.touches[0].clientX; }, { passive: true });
        document.addEventListener('touchend', (e) => {
            if (dokunX === null || !durum.veri) return;
            const fark = e.changedTouches[0].clientX - dokunX;
            if (Math.abs(fark) > 70) slaytaGit(durum.slayt + (fark < 0 ? 1 : -1));
            dokunX = null;
        });
        const anaTvMesaj = (m) => {
            if (!m || typeof m !== 'object') return;
            if (m.tip === 'TV_HAZIR') {
                tvDurumGonder(true);
                tvButonGuncelle();
            } else if (m.tip === 'TV_KAPANDI') {
                tvPencere = null;
                tvButonGuncelle();
            }
        };
        window.addEventListener('message', (e) => anaTvMesaj(e.data));
        if (tvKanal) tvKanal.onmessage = (e) => anaTvMesaj(e.data);
    }

    document.addEventListener('DOMContentLoaded', () => {
        if (TV_MODU) {
            tvModunuBaslat();
            return;
        }
        olaylariBagla();
        const kayitli = sessionStorage.getItem(OTURUM_ANAHTARI);
        if (kayitli) girisYap(kayitli, true);
    });
})();
