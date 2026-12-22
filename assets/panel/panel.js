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
        ozet_cipa: 'Tek Bakışta',
        fiyat: 'Eğitim Yatırımı'
    };

    const OTURUM_ANAHTARI = 'ks_oturum';
    const BOSTA_KILIT_DK = 45;
    const GUNLER = ['P.tesi', 'Salı', 'Çar', 'Per', 'Cuma', 'C.tesi', 'Pazar'];

    const durum = {
        veri: null,
        marka: 'prodil',
        programId: null,
        slayt: 0,
        fiyatAcik: false,
        hesap: { tip: 'pesin', taksit: 10, indirim: 0, pesinat: 0 }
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
        kapat: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>'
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
        sessionStorage.removeItem(OTURUM_ANAHTARI);
        durum.veri = null;
        durum.fiyatAcik = false;
        webModalKapat();
        sunumModundanCik();
        document.body.classList.remove('cekmece-acik', 'not-acik', 'menu-acik');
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
    const slaytlar = () => durum.veri.slaytSirasi;

    function temayiUygula() {
        const r = marka().renkler;
        const kok = document.documentElement.style;
        kok.setProperty('--marka', r.ana);
        kok.setProperty('--marka-koyu', r.koyu);
        kok.setProperty('--vurgu', r.vurgu);
    }

    /* -----------------------------------------------------------------
       Canlı Web Penceresi (Modal — X + dışarı + Esc tam çalışır)
       ----------------------------------------------------------------- */
    function webModalAc(url, baslikMetin) {
        const modal = $('#web-modal-perde');
        if (!modal) return;
        $('#web-modal-baslik').textContent = baslikMetin || 'prodil.net';
        $('#web-modal-url').textContent = url.replace(/^https?:\/\//, '');
        $('#web-modal-dis').href = url;
        $('#web-modal-iframe').src = url;
        document.body.classList.add('web-modal-acik');
    }

    function webModalKapat() {
        document.body.classList.remove('web-modal-acik');
        const ifr = $('#web-modal-iframe');
        if (ifr) ifr.src = 'about:blank';
    }

    /* -----------------------------------------------------------------
       Görüşme Notu Raporu (WhatsApp / E-posta / Kopyala)
       ----------------------------------------------------------------- */
    function gorusmeRaporMetni() {
        const tarih = new Date().toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' });
        const veli = ($('#not-veli')?.value || '').trim() || 'Belirtilmedi';
        const tel = ($('#not-tel')?.value || '').trim() || 'Belirtilmedi';
        const gorusmeci = ($('#not-gorusmeci')?.value || '').trim() || 'Belirtilmedi';
        const sonuc = $('#not-sonuc')?.value || 'Değerlendirecek';
        const aciklama = ($('#not-metin')?.value || '').trim() || '—';
        return [
            `📋 VELİ GÖRÜŞME NOTU (${tarih})`,
            `• Kurum / Program: ${marka().kisaAd} — ${program().ad}`,
            `• Veli / Öğrenci: ${veli}`,
            `• Telefon: ${tel}`,
            `• Görüşmeci: ${gorusmeci}`,
            `• Durum: ${sonuc}`,
            `• Notlar: ${aciklama}`
        ].join('\n');
    }

    function notGonder(kanal) {
        const metin = gorusmeRaporMetni();
        const meta = durum.veri.meta;
        if (kanal === 'wp') {
            const no = (meta.whatsapp || '').replace(/\D/g, '');
            window.open(`https://wa.me/${no}?text=${encodeURIComponent(metin)}`, '_blank', 'noopener');
        } else if (kanal === 'mail') {
            const adres = meta.eposta || '';
            const konu = `Veli Görüşme Notu — ${marka().kisaAd} (${program().kisaEtiket})`;
            window.location.href = `mailto:${adres}?subject=${encodeURIComponent(konu)}&body=${encodeURIComponent(metin)}`;
        } else if (kanal === 'kopyala') {
            navigator.clipboard?.writeText(metin).then(() => {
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
                <div class="yan-seciciler">
                    <div class="secici-grup">
                        <label for="sec-marka">Kurum</label>
                        <select id="sec-marka">
                            <option value="prodil">PRODİL Language Center</option>
                            <option value="ph">Sakarya Pratik Hafıza</option>
                        </select>
                    </div>
                    <div class="secici-grup">
                        <label for="sec-program">Sınıf / Program</label>
                        <select id="sec-program"></select>
                    </div>
                </div>
                <div class="yan-kaydir">
                    <div class="yan-baslik">Sunum Akışı</div>
                    <ol class="slayt-listesi" id="slayt-listesi"></ol>
                </div>
                <div class="kisayollar">
                    <div><kbd>←</kbd><kbd>→</kbd> Slayt &nbsp; <kbd>F</kbd> Sunum</div>
                    <div><kbd>P</kbd> ₺ kilidi &nbsp; <kbd>İ</kbd> İtiraz &nbsp; <kbd>N</kbd> Not</div>
                </div>
            </aside>
            <header class="ust">
                <button type="button" class="ust-btn menu-btn" data-eylem="menu" aria-label="Menü">${ikon('menu')}</button>
                <div class="ust-baslik"><strong id="ust-baslik"></strong><span id="ust-alt"></span></div>
                <button type="button" class="ust-btn gizli-simge" id="fiyat-btn" data-eylem="fiyat" title="Fiyat kilidi (P)" aria-label="Fiyat kilidi"></button>
                <button type="button" class="ust-btn gizli-simge" data-eylem="itiraz" title="Görüşmeci hazırlık kartları (İ)" aria-label="Görüşmeci notları">İ</button>
                <button type="button" class="ust-btn gizli-simge" data-eylem="not" title="Görüşme notu al / gönder (N)" aria-label="Görüşme notu">${ikon('kalem')}</button>
                <button type="button" class="ust-btn birincil" data-eylem="sunum">${ikon('ekran')}<span class="yazi">Sunum Modu</span></button>
                <button type="button" class="ust-btn" data-eylem="kilitle" title="Oturumu kilitle">${ikon('cikis')}<span class="yazi">Kilitle</span></button>
            </header>
            <main class="sahne-alan">
                <div class="sahne" id="sahne" aria-live="polite"></div>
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
                    <div><h3>Görüşme Notu</h3><p>Görüşme sonrası WhatsApp veya e-posta ile anında iletin.</p></div>
                    <button type="button" class="kapat-btn" data-eylem="cekmeceKapat" aria-label="Kapat">${ikon('kapat')}</button>
                </div>
                <div class="cekmece-govde">
                    <div class="not-form">
                        <div>
                            <label>Görüşülen Program (Otomatik)</label>
                            <input id="not-program" type="text" readonly>
                        </div>
                        <div>
                            <label for="not-veli">Veli / Öğrenci Adı</label>
                            <input id="not-veli" type="text" placeholder="Örn. Ayşe Yılmaz (12. Sınıf)">
                        </div>
                        <div>
                            <label for="not-tel">Veli Telefon</label>
                            <input id="not-tel" type="tel" placeholder="05XX XXX XX XX">
                        </div>
                        <div>
                            <label for="not-gorusmeci">Görüşmeyi Yapan</label>
                            <input id="not-gorusmeci" type="text" placeholder="Adınız">
                        </div>
                        <div>
                            <label for="not-sonuc">Görüşme Durumu</label>
                            <select id="not-sonuc">
                                <option value="Kayıt Olacak (Çok Sıcak)">Kayıt Olacak (Çok Sıcak)</option>
                                <option value="Aileyle Görüşüp Dönecek" selected>Aileyle Görüşüp Dönecek</option>
                                <option value="Bursluluk / Deneme Sonrası">Bursluluk / Deneme Sonrası</option>
                                <option value="Bilgi Aldı">Sadece Bilgi Aldı</option>
                            </select>
                        </div>
                        <div>
                            <label for="not-metin">Kısa Görüşme Notu</label>
                            <textarea id="not-metin" placeholder="Öne çıkan soru, beklenti, takip tarihi…"></textarea>
                        </div>
                        <div class="not-eylemler">
                            <button type="button" class="not-btn wp" data-eylem="notWp">${ikon('mesaj')} WhatsApp</button>
                            <button type="button" class="not-btn mail" data-eylem="notMail">${ikon('mail')} E-posta</button>
                            <button type="button" class="not-btn kopyala" id="not-kopyala-btn" data-eylem="notKopyala">Rapor Metnini Kopyala</button>
                        </div>
                        <p class="not-bilgi">Alıcılar: ${kacis(meta.whatsappGosterim || '')} • ${kacis(meta.eposta || '')}</p>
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
        const s = slaytlar()[durum.slayt];

        const secMarka = $('#sec-marka');
        if (secMarka) secMarka.value = durum.marka;

        const secProgram = $('#sec-program');
        if (secProgram) {
            secProgram.innerHTML = programlar().map((x) => `<option value="${x.id}">${kacis(x.ad)}</option>`).join('');
            secProgram.value = p.id;
        }

        const notProg = $('#not-program');
        if (notProg) notProg.value = `${m.kisaAd} — ${p.ad}`;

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
            const ozet = dil
                ? `<span><i></i>TYT: ${genel} saat</span><span><i class="k"></i>YDT: ${dil} saat</span>`
                : `<span><i></i>${p.branslar.length} branş</span>`;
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
            const ph = durum.marka === 'ph';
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
                            <div class="cipler">${m.yayinListesi.map((y) => `<span class="cip ${ph ? '' : 'dolu'}">${kacis(y)}</span>`).join('')}</div>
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
        kisiye_ozel() {
            const e = durum.veri.ortakEkosistem.kisiyeOzelSoruBankasi;
            const prodil = durum.marka === 'prodil';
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
                    <div class="kart vurgu-kenar anim-kart" style="animation-delay:320ms">${prodil
                        ? '<h3>Soru Bazlı YDT & TYT Deneme Analizi</h3><p>PRODİL’de her deneme soru tipi bazında (Vocabulary, Grammar, Reading, Cloze…) analiz edilir; çalışma planı buna göre güncellenir.</p>'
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
        karne() {
            const k = durum.veri.ortakEkosistem.ayrintiliKarne;
            const ornekler = durum.marka === 'prodil'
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
        dijital() {
            const d = durum.veri.ortakEkosistem.dijitalPlatform;
            const araclar = d.araclar.filter((a) => durum.marka === 'prodil' || a.kapsam === 'ortak');
            const kolon = araclar.length <= 2 ? 'izgara-2' : 'izgara-3';
            return `
                ${baslik(kacis(d.baslik), 'Kartlara tıklayarak aracı sunum içinde canlı inceleyebilirsiniz.')}
                <div class="izgara ${kolon}" style="align-content:start">
                    ${araclar.map((a, i) => `
                        <button type="button" class="kart dijital-kart anim-kart ${i === 0 && araclar.length <= 2 ? 'koyu' : ''}"
                            style="animation-delay:${i * 60}ms"
                            data-web-url="${kacis(a.url)}" data-web-baslik="${kacis(a.ad)}">
                            <div class="kart-baslik-satir">
                                <span class="kart-ikon ${i % 2 ? 'kirmizi' : ''}">${ikon(['kitap', 'tik', 'hedef', 'grafik', 'saat', 'mesaj'][i % 6])}</span>
                                <h3>${kacis(a.ad)}</h3>
                            </div>
                            <p style="font-size:1.08cqw">${kacis(a.ozet)}</p>
                            <span class="link-satir">${ikon('dis')} ${kacis(a.gosterimUrl)}</span>
                        </button>`).join('')}
                </div>`;
        },

        // 12 — Özet Çıpa
        ozet_cipa(m, p) {
            const prodil = durum.marka === 'prodil';
            const ogeler = [
                [`Haftada ${p.haftalikToplamSaat} Saat Ders`, '', false],
                ['Her Hafta Deneme Sınavı', '', false],
                [p.ozetDenemeEtiketi || 'En Az 80 Adet Deneme Sınavı', '', false],
                prodil
                    ? ['Tam Dil Seti', '(YDS, DİLKO, ELS, Modern English)', false]
                    : ['2 Takım Soru Bankası', '(26 Seçkin Yayınevi)', false],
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
                    ['Soru Bazlı Deneme Analizi', '', false]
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
                            <div>
                                <label for="h-taksit">Taksit Sayısı</label>
                                <select id="h-taksit" ${durum.hesap.tip === 'pesin' ? 'disabled' : ''}>
                                    ${Array.from({ length: f.taksitSayisi - 1 }, (_, i) => i + 2).map((n) => `<option value="${n}" ${durum.hesap.taksit === n ? 'selected' : ''}>${n} Taksit</option>`).join('')}
                                </select>
                            </div>
                            <div>
                                <label for="h-pesinat">Peşinat (₺)</label>
                                <input id="h-pesinat" type="number" min="0" step="1000" value="${durum.hesap.pesinat || ''}" placeholder="0" ${durum.hesap.tip === 'pesin' ? 'disabled' : ''}>
                            </div>
                            <div style="grid-column:1 / -1">
                                <label for="h-indirim">Burs / Özel İndirim: <span class="aralik-deger" id="h-indirim-deger">%${durum.hesap.indirim}</span></label>
                                <input id="h-indirim" type="range" min="0" max="50" step="5" value="${durum.hesap.indirim}">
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
        const indirim = taban * (h.indirim / 100);
        const toplam = taban - indirim;
        let satirlar = `
            <div class="satir"><span>Liste fiyatı (${h.tip === 'pesin' ? 'peşin' : 'taksitli'})</span><strong>${tl(taban)}</strong></div>
            ${h.indirim ? `<div class="satir"><span>Burs / indirim (%${h.indirim})</span><strong>− ${tl(indirim)}</strong></div>` : ''}`;
        if (h.tip === 'taksit') {
            const pesinat = Math.min(Math.max(0, Number(h.pesinat) || 0), toplam);
            const aylik = (toplam - pesinat) / h.taksit;
            satirlar += `
                ${pesinat ? `<div class="satir"><span>Peşinat</span><strong>${tl(pesinat)}</strong></div>` : ''}
                <div class="satir"><span>Aylık taksit</span><strong>${h.taksit} × ${tl(aylik)}</strong></div>`;
        }
        satirlar += `<div class="satir toplam"><span>Toplam Yatırım</span><span>${tl(toplam)}</span></div>`;
        sonuc.innerHTML = satirlar;
    }

    /* -----------------------------------------------------------------
       Gezinme & Modlar
       ----------------------------------------------------------------- */
    function slaytaGit(i) {
        const toplam = slaytlar().length;
        durum.slayt = Math.max(0, Math.min(toplam - 1, i));
        ciz();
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

        // Açılır menüler (Kurum & Sınıf)
        document.addEventListener('change', (e) => {
            if (!durum.veri) return;
            if (e.target.id === 'sec-marka') {
                durum.marka = e.target.value;
                durum.programId = programlar()[0]?.id;
                durum.fiyatAcik = false;
                ciz();
            } else if (e.target.id === 'sec-program') {
                durum.programId = e.target.value;
                ciz();
                document.body.classList.remove('menu-acik');
            }
        });

        document.addEventListener('click', (e) => {
            if (!durum.veri) return;
            // Modal arka planına tıklama
            if (e.target.id === 'web-modal-perde') {
                webModalKapat();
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
                    sunum: sunumModuDegistir,
                    kilitle,
                    webKapat: webModalKapat,
                    geri: () => slaytaGit(durum.slayt - 1),
                    ileri: () => slaytaGit(durum.slayt + 1),
                    menu: () => document.body.classList.toggle('menu-acik')
                })[hedef.dataset.eylem]?.();
            }
        });

        document.addEventListener('input', (e) => {
            if (!e.target.closest('#hesap-form')) return;
            const h = durum.hesap;
            if (e.target.id === 'h-tip') {
                h.tip = e.target.value;
                $('#h-taksit').disabled = h.tip === 'pesin';
                $('#h-pesinat').disabled = h.tip === 'pesin';
            }
            if (e.target.id === 'h-taksit') h.taksit = Number(e.target.value);
            if (e.target.id === 'h-pesinat') h.pesinat = Number(e.target.value) || 0;
            if (e.target.id === 'h-indirim') {
                h.indirim = Number(e.target.value);
                $('#h-indirim-deger').textContent = `%${h.indirim}`;
            }
            hesapla();
        });

        document.addEventListener('keydown', (e) => {
            if (!durum.veri) return;
            if (e.key === 'Escape') {
                if (document.body.classList.contains('web-modal-acik')) { webModalKapat(); return; }
                sunumModundanCik();
                cekmeceKapat();
                document.body.classList.remove('menu-acik');
                return;
            }
            if (document.body.classList.contains('web-modal-acik')) return;
            if (e.target.matches('input, select, textarea')) return;
            const t = e.key.toLocaleLowerCase('tr-TR');
            if (['arrowright', 'pagedown', ' '].includes(t)) { e.preventDefault(); slaytaGit(durum.slayt + 1); }
            else if (['arrowleft', 'pageup'].includes(t)) { e.preventDefault(); slaytaGit(durum.slayt - 1); }
            else if (t === 'home') slaytaGit(0);
            else if (t === 'end') slaytaGit(slaytlar().length - 1);
            else if (t === 'f') sunumModuDegistir();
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
    }

    document.addEventListener('DOMContentLoaded', () => {
        olaylariBagla();
        const kayitli = sessionStorage.getItem(OTURUM_ANAHTARI);
        if (kayitli) girisYap(kayitli, true);
    });
})();
