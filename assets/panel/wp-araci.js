/* =====================================================================
   Kurumsal Hızlı WhatsApp & Arama Takip Paneli — Modüler JS
   kurumsal-giris.html şifreli kurumsal paneli içine tam entegre modül.
   ===================================================================== */
(() => {
    'use strict';

    // ==================== VARSAYILAN ŞABLONLAR (Şablonlar.docx Son Hali) ====================
    const VARSAYILAN_SABLONLAR = [
        {
            id: 'prodil_11_ogr_1',
            grup: 'PRODİL — 11. Sınıf Bursluluk (Çift Mesaj & Veli)',
            ad: 'PRODİL 11. Sınıf — 1. Mesaj (Kayıtlı Öğrenciye)',
            metin:
`Merhaba, PRODİL 11. Sınıflar YDT Bursluluk Sınavı (16 Ocak 2027 Cumartesi) kaydın tamamlandı! 🎉

Sınava katılan 11. sınıf öğrencilerimize özel 20 adet deneme sınavı ücretsiz hediyemiz! (Hediye denemelerin takvimi sınav sonrasında paylaşılacak olup, 20 ücretsiz deneme kaydını sınavın ardından kurumumuza şahsen başvurarak kolayca tamamlayabilirsin.)

Sınav günü tek başına kalma; hemen alttaki mesajı dil sınıfı grubuna veya YDT'ye hazırlanan 11. sınıf arkadaşlarına tek tıkla ilet, kontenjan dolmadan 20 ücretsiz denemeyi birlikte kapın 👇`
        },
        {
            id: 'prodil_11_ogr_2',
            grup: 'PRODİL — 11. Sınıf Bursluluk (Çift Mesaj & Veli)',
            ad: 'PRODİL 11. Sınıf — 2. Mesaj (Arkadaşına İletmesi İçin)',
            metin:
`Selam, PRODİL 16 Ocak 2027 Cumartesi günü 11. sınıflara YDT Bursluluk Sınavı yapıyor. Sınava giren tüm 11. sınıf öğrencilerine 20 tane deneme sınavı ücretsiz hediye ediyorlarmış! Ben başvurdum, kontenjan dolmadan sen de kayıt ol beraber girelim 👇
🔗 Ücretsiz Başvuru: https://www.masterogretim.com/Basvuru/4u49bhh6`
        },
        {
            id: 'prodil_11_veli',
            grup: 'PRODİL — 11. Sınıf Bursluluk (Çift Mesaj & Veli)',
            ad: 'PRODİL 11. Sınıf — Veliye Özel Mesaj',
            metin:
`Değerli 11. Sınıf Velilerimiz,

PRODİL Language Center tarafından 16 Ocak 2027 Cumartesi günü düzenlenecek YDT Bursluluk Sınavı’na katılan tüm 11. sınıf öğrencilerimize, yabancı dil sınavı hazırlık süreçlerini desteklemek amacıyla 20 adet deneme sınavı ücretsiz olarak hediye edilmektedir.

Öğrencilerimiz hem gerçek YDT formatında seviyelerini görüp burs imkânı yakalayacak hem de 20 denemelik ücretsiz sınav pratiği desteğinden yararlanacaktır.

Bursluluk sınavının ardından 20 ücretsiz deneme kaydı ve bilgilendirme işlemleri kurumumuza şahsen başvurularak kolayca tamamlanacaktır.

Çevrenizdeki 11. sınıf dil bölümü öğrenci ve velileriyle bu duyuruyu paylaşarak kontenjan dolmadan faydalanmalarına destek olabilirsiniz.

📅 Sınav Tarihi: 16 Ocak 2027 Cumartesi
🔗 Ücretsiz Başvuru: https://www.masterogretim.com/Basvuru/4u49bhh6
☎️ 0264 281 81 77   📱 0530 403 90 01
🌐 www.prodil.net`
        },
        {
            id: 'ph_11_ogr_1',
            grup: 'PRATİK HAFIZA — 11. Sınıf Bursluluk (Çift Mesaj & Veli)',
            ad: 'Pratik Hafıza 11. Sınıf — 1. Mesaj (Kayıtlı Öğrenciye)',
            metin:
`Merhaba, Sakarya Pratik Hafıza 11. Sınıflar Bursluluk Sınavı (16–17 Ocak 2027) kaydın tamamlandı! 🎉

Sınava katılan 11. sınıf öğrencilerimize Özdebir (TG), Bilgi Sarmal, Orijinal, Apotemi, 4K (3D Grubu), Limit ve Paraf gibi Türkiye'nin lider yayınlarından oluşan 20 adet kurumsal deneme sınavı ücretsiz hediyemiz! Sınavın ardından 20 ücretsiz deneme kaydını kurumumuza şahsen başvurarak kolayca tamamlayabilirsin. 📅 Hediye 11. Sınıf Deneme Takvimi: https://prodil.net/?takvim=11

Sınav günü tek başına kalma; hemen alttaki mesajı 11. sınıftaki arkadaşlarına veya sınıf grubuna tek tıkla ilet, kontenjan dolmadan onlar da 20 ücretsiz deneme fırsatını yakalasın 👇`
        },
        {
            id: 'ph_11_ogr_2',
            grup: 'PRATİK HAFIZA — 11. Sınıf Bursluluk (Çift Mesaj & Veli)',
            ad: 'Pratik Hafıza 11. Sınıf — 2. Mesaj (Arkadaşına İletmesi İçin)',
            metin:
`Selam, Sakarya Pratik Hafıza 16–17 Ocak 2027'de 11. sınıflara özel bursluluk sınavı yapıyor. Sınava giren tüm 11'lere Özdebir, Bilgi Sarmal, Orijinal, Apotemi, Limit, Paraf gibi yayınlardan 20 tane kurumsal deneme sınavı ücretsiz hediye ediyorlarmış! Ben başvurdum, kontenjan dolmadan sen de kayıt ol beraber girelim 👇
📅 20 Deneme Takvimi: https://prodil.net/?takvim=11 🔗 Ücretsiz Başvuru: https://www.masterogretim.com/Basvuru/4u49bhh6`
        },
        {
            id: 'ph_11_veli',
            grup: 'PRATİK HAFIZA — 11. Sınıf Bursluluk (Çift Mesaj & Veli)',
            ad: 'Pratik Hafıza 11. Sınıf — Veliye Özel Mesaj',
            metin:
`Değerli 11. Sınıf Velilerimiz,

Sakarya Pratik Hafıza Eğitim Kurumları tarafından 16–17 Ocak 2027 (Cumartesi – Pazar) tarihlerinde düzenlenecek Bursluluk Sınavı’na katılan tüm 11. sınıf öğrencilerimize, YKS hazırlık süreçlerini güçlü bir şekilde desteklemek amacıyla 20 adet kurumsal deneme sınavı ücretsiz olarak hediye edilmektedir.

Takvimimizde Özdebir (Türkiye Geneli), Bilgi Sarmal, Orijinal, Apotemi, 4K (3D Grubu), Limit, Paraf, Çap, Hız ve Renk, Toprak, Aydın ve Miray gibi seçkin yayınlar yer almaktadır.

Bursluluk sınavının ardından 20 ücretsiz deneme kaydı ve bilgilendirme işlemleri kurumumuza şahsen başvurularak kolayca tamamlanacaktır.

Çevrenizdeki 11. sınıf veli ve öğrencileriyle bu duyuruyu paylaşarak kontenjan dolmadan hem burs imkânından hem de 20 ücretsiz deneme fırsatından faydalanmalarına destek olabilirsiniz.

📅 Sınav Tarihi: 16–17 Ocak 2027
📋 11. Sınıf Deneme Takvimi: https://prodil.net/?takvim=11
🔗 Ücretsiz Başvuru: https://www.masterogretim.com/Basvuru/4u49bhh6
☎️ 0264 777 25 97   📱 0530 403 90 01
🌐 www.pratikhafiza.com`
        },
        {
            id: 'ph_bursluluk',
            grup: 'Meta Form Ön Başvuru Karşılama',
            ad: 'Sakarya Pratik Hafıza — Ön Başvuru (Linkli)',
            metin:
`Merhaba {HITAP}, Sakarya Pratik Hafıza Eğitim Kurumları'ndan yazıyorum. 16–17 Ocak 2027 Bursluluk Sınavı için ön başvurunuz bize ulaştı, ilginiz için teşekkür ederiz.

Öğrencimizin sınav oturumunu seçip giriş belgesini oluşturabilmeniz için resmi kayıt linkimizi paylaşıyorum:
https://www.masterogretim.com/Basvuru/4u49bhh6

Dilerseniz telefonda kaydınızı biz de tamamlayabiliriz. İyi günler dileriz.`
        },
        {
            id: 'prodil_bursluluk',
            grup: 'Meta Form Ön Başvuru Karşılama',
            ad: 'PRODİL — Ön Başvuru (Linkli)',
            metin:
`Merhaba {HITAP}, PRODİL Language Center Sakarya'dan yazıyorum. 16 Ocak 2027 YDT Bursluluk Sınavı için ön başvurunuz bize ulaştı, ilginiz için teşekkür ederiz.

Öğrencimizin sınav oturumunu seçip giriş belgesini oluşturabilmeniz için resmi kayıt linkimizi paylaşıyorum:
https://www.masterogretim.com/Basvuru/4u49bhh6

Dilerseniz telefonda kaydınızı biz de tamamlayabiliriz. İyi günler dileriz.`
        },
        {
            id: 'takip',
            grup: 'Meta Form Ön Başvuru Karşılama',
            ad: 'Nazik Hatırlatma (Ertesi Gün)',
            metin:
`Merhaba {HITAP}, dün Bursluluk Sınavı için ön başvurunuzu almıştık. Sınav giriş belgeniz için oturum seçiminizi yapabildiniz mi? Dilerseniz linki tekrar paylaşabilir veya telefonda yardımcı olabilirim.`
        }
    ];

    const SMS_SABLONLARI = {
        prodil_1sms: 'PRODIL 11. sinif YDT! 16 Ocak bursluluga girene 20 DENEME HEDIYE. Dilci arkadasinla paylas, o da katilsin: https://www.masterogretim.com/Basvuru/4u49bhh6',
        prodil_2sms: 'PRODİL 11. Sınıf YDT Bursluluk kaydınız tamam! 16 Ocak Cumartesi sınava giren herkese 20 DENEME SINAVI HEDİYE. Dilci arkadaşlarınla paylaş, birlikte katılın: https://www.masterogretim.com/Basvuru/4u49bhh6',
        ph_1sms: 'Pratik Hafiza 11. sinif! 16-17 Ocak bursluluga girene 20 DENEME HEDIYE. Arkadasinla paylas, o da katilsin: https://www.masterogretim.com/Basvuru/4u49bhh6',
        ph_2sms: 'Sakarya Pratik Hafıza 11. Sınıf Bursluluk kaydınız tamam! 16–17 Ocak’ta sınava giren herkese 20 seçkin yayın denemesi HEDİYE. Arkadaşlarınla paylaş, birlikte katılın: https://www.masterogretim.com/Basvuru/4u49bhh6'
    };

    const LS_KISILER = 'wp_kurumsal_kisiler_v2';
    const LS_SABLONLAR = 'wp_kurumsal_ozel_sablonlar_v2';
    const LS_NOTLAR = 'wp_kurumsal_genel_notlar_v2';

    let kisiler = [];
    let ozelSablonlar = [];
    let mukerrerSayisi = 0;
    let beklemeSayaci = null;
    let kalanSaniye = 0;
    let seciliAfisBlob = null;
    let baslatildi = false;

    const el = (id) => document.getElementById(id);

    function htmlEscape(s) {
        return String(s || '').replace(/[&<>"']/g, (m) => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        }[m]));
    }

    function toastGoster(msg) {
        const t = el('wp-toast');
        if (!t) return;
        t.textContent = msg;
        t.classList.add('show');
        clearTimeout(t._timer);
        t._timer = setTimeout(() => t.classList.remove('show'), 2600);
    }

    function simdiStr() {
        const d = new Date();
        return d.toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit' }) + ' ' +
            d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
    }

    function telefonTemizle(raw) {
        let digits = (raw || '').replace(/\D/g, '');
        if (digits.startsWith('0090')) digits = digits.slice(2);
        if (digits.startsWith('0') && digits.length === 11) digits = '9' + digits;
        if (digits.startsWith('5') && digits.length === 10) digits = '90' + digits;
        return digits;
    }

    function sinifAlgila(metin) {
        const m = (metin || '').toLowerCase();
        if (/\b11\b|11\.\s*s[ıi]n[ıi]f/.test(m)) return '11';
        if (/\b10\b|10\.\s*s[ıi]n[ıi]f/.test(m)) return '10';
        if (/\b9\b|9\.\s*s[ıi]n[ıi]f/.test(m)) return '9';
        if (/\b12\b|12\.\s*s[ıi]n[ıi]f|mezun/.test(m)) return '12';
        return 'belirsiz';
    }

    function rozetGuncelle() {
        const rozet = el('yan-wp-rozet');
        if (!rozet) return;
        const bekleyen = kisiler.filter((k) => k.durum === 'Bekliyor').length;
        if (bekleyen > 0) {
            rozet.textContent = String(bekleyen);
            rozet.hidden = false;
        } else {
            rozet.hidden = true;
        }
    }

    function sekmeAc(ad, btn) {
        document.querySelectorAll('.wp-modul .wp-tab-panel').forEach((p) => p.classList.remove('active'));
        document.querySelectorAll('.wp-modul .wp-tab-btn').forEach((b) => b.classList.remove('active'));
        const hedef = el('wp-tab-' + ad);
        if (hedef) hedef.classList.add('active');
        if (btn) btn.classList.add('active');
    }

    // ==================== ŞABLON YÖNETİMİ ====================
    function tumSablonlar() {
        return [...VARSAYILAN_SABLONLAR, ...ozelSablonlar];
    }

    function sablonSelectDoldur() {
        const gruplar = {};
        tumSablonlar().forEach((s) => {
            if (!gruplar[s.grup]) gruplar[s.grup] = [];
            gruplar[s.grup].push(s);
        });
        let html = '<option value="">— Bir şablon seçin —</option>';
        Object.keys(gruplar).forEach((g) => {
            html += `<optgroup label="${htmlEscape(g)}">`;
            gruplar[g].forEach((s) => {
                html += `<option value="${htmlEscape(s.id)}">${htmlEscape(s.ad)}</option>`;
            });
            html += '</optgroup>';
        });

        ['wp-sablonSec', 'wp-sablonSec2'].forEach((elId) => {
            const sel = el(elId);
            if (!sel) return;
            const onceki = sel.value;
            sel.innerHTML = html;
            if (onceki) sel.value = onceki;
        });
        ozelSablonlariListele();
    }

    function sablonYukle() {
        const id = el('wp-sablonSec').value;
        const bulunan = tumSablonlar().find((s) => s.id === id);
        el('wp-mesajMetni').value = bulunan ? bulunan.metin : '';
        if (id === 'prodil_11_ogr_1' || id === 'ph_11_ogr_1') {
            el('wp-ciftMesajModu').checked = true;
            el('wp-ikinciMesajAlani').style.display = 'block';
            const hedef2 = id === 'prodil_11_ogr_1' ? 'prodil_11_ogr_2' : 'ph_11_ogr_2';
            el('wp-sablonSec2').value = hedef2;
            sablon2Yukle();
        } else {
            el('wp-ciftMesajModu').checked = false;
            el('wp-ikinciMesajAlani').style.display = 'none';
        }
        tabloyuCiz();
        onizlemeGuncelle();
    }

    function sablon2Yukle() {
        const id = el('wp-sablonSec2').value;
        const bulunan = tumSablonlar().find((s) => s.id === id);
        el('wp-mesajMetni2').value = bulunan ? bulunan.metin : '';
        onizlemeGuncelle();
    }

    function ciftMesajDegisti() {
        const acik = el('wp-ciftMesajModu').checked;
        el('wp-ikinciMesajAlani').style.display = acik ? 'block' : 'none';
        tabloyuCiz();
        onizlemeGuncelle();
    }

    function ozelSablonEkle() {
        const grup = el('wp-yeniSablonGrup').value;
        const ad = el('wp-yeniSablonAd').value.trim();
        const metin = el('wp-yeniSablonMetin').value.trim();
        if (!ad || !metin) {
            alert('Lütfen şablon adı ve mesaj içeriğini doldurun.');
            return;
        }
        ozelSablonlar.push({ id: 'ozel_' + Date.now(), grup, ad, metin });
        localStorage.setItem(LS_SABLONLAR, JSON.stringify(ozelSablonlar));
        el('wp-yeniSablonAd').value = '';
        el('wp-yeniSablonMetin').value = '';
        sablonSelectDoldur();
        toastGoster('Yeni şablon kaydedildi!');
    }

    function ozelSablonSil(id) {
        if (!confirm('Bu özel şablon silinsin mi?')) return;
        ozelSablonlar = ozelSablonlar.filter((s) => s.id !== id);
        localStorage.setItem(LS_SABLONLAR, JSON.stringify(ozelSablonlar));
        sablonSelectDoldur();
        toastGoster('Şablon silindi.');
    }

    function ozelSablonlariListele() {
        const alan = el('wp-ozelSablonListesi');
        if (!alan) return;
        if (!ozelSablonlar.length) {
            alan.innerHTML = '<div class="wp-hint">Henüz kendi eklediğiniz özel şablon yok.</div>';
            return;
        }
        let html = '<label>Kayıtlı Özel Şablonlarınız</label>';
        ozelSablonlar.forEach((s) => {
            html += `
                <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:8px 10px; border:1px solid var(--wp-border); border-radius:8px; margin-top:6px; background:#f8fafc;">
                    <div><strong>${htmlEscape(s.ad)}</strong> <span class="wp-hint">(${htmlEscape(s.grup)})</span></div>
                    <button type="button" class="wp-btn wp-btn-red wp-btn-xs" data-wp-sil-sablon="${htmlEscape(s.id)}">Sil</button>
                </div>`;
        });
        alan.innerHTML = html;
    }

    function linkSecimdenEkle() {
        const sel = el('wp-linkEkleSec');
        if (!sel || !sel.value) return;
        const box = el('wp-mesajMetni');
        const url = sel.value;
        const ek = (box.value && !box.value.endsWith('\n') && !box.value.endsWith(' ')) ? '\n' + url : url;
        box.value += ek;
        sel.value = '';
        onizlemeGuncelle();
        toastGoster('Bağlantı mesaja eklendi.');
    }

    function metniKopyala() {
        const txt = el('wp-mesajMetni').value.trim();
        if (!txt) { alert('Kopyalanacak mesaj yok.'); return; }
        navigator.clipboard.writeText(txt).then(() => toastGoster('Mesaj metni kopyalandı!'));
    }

    function modalAc(id) {
        const m = el(id);
        if (m) m.classList.add('open');
    }

    function modalKapat(id) {
        const m = el(id);
        if (m) m.classList.remove('open');
    }

    function tumModallariKapat() {
        let acikVardi = false;
        ['wp-ipucuModal', 'wp-smsModal', 'wp-rehberModal'].forEach((id) => {
            const m = el(id);
            if (m && m.classList.contains('open')) {
                m.classList.remove('open');
                acikVardi = true;
            }
        });
        return acikVardi;
    }

    function baloncukHtml(raw) {
        let safe = htmlEscape(raw);
        safe = safe.replace(/\*([^*]+)\*/g, '<strong>$1</strong>');
        safe = safe.replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener" style="color:#027eb5;">$1</a>');
        const saat = new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
        return `<div class="wp-bubble" style="margin-bottom:8px;">${safe}<span class="wp-time">${saat} ✓✓</span></div>`;
    }

    function onizlemeGuncelle() {
        const raw1 = el('wp-mesajMetni')?.value || '';
        const raw2 = el('wp-mesajMetni2')?.value || '';
        const cift = el('wp-ciftMesajModu')?.checked || false;
        const alan = el('wp-waOnizlemeAlani');
        if (!alan) return;

        if (!raw1.trim() && (!cift || !raw2.trim())) {
            alan.innerHTML = '<div class="wp-bubble">Mesaj yazdığınızda veya şablon seçtiğinizde burada görünecek...<span class="wp-time">14:30 ✓✓</span></div>';
            return;
        }

        let html = '';
        if (raw1.trim()) html += baloncukHtml(raw1);
        if (cift && raw2.trim()) html += baloncukHtml(raw2);
        alan.innerHTML = html;
    }

    // ==================== WHATSAPP GÖNDERİM ====================
    function mesajHazirla(ad, ozelMetin) {
        const ham = (ozelMetin !== undefined) ? ozelMetin : el('wp-mesajMetni').value;
        const temizAd = (ad || '').trim();
        const hitap = temizAd ? temizAd : 'efendim';
        return ham.replace(/\{HITAP\}/g, hitap).replace(/\{AD\}/g, hitap);
    }

    function waAc(tel, ad, ozelMetin) {
        const ham = (ozelMetin !== undefined) ? ozelMetin : el('wp-mesajMetni').value;
        if (!ham.trim()) {
            alert('Önce yukarıdan bir şablon seçin veya mesajınızı yazın.');
            return false;
        }
        const num = telefonTemizle(tel);
        if (num.length < 12) {
            alert('Geçerli bir cep telefonu numarası girin (ör. 05XX XXX XX XX).');
            return false;
        }
        const metin = encodeURIComponent(mesajHazirla(ad, ham));
        const kanal = el('wp-kanalSec').value;
        if (kanal === 'app') {
            window.location.href = `whatsapp://send?phone=${num}&text=${metin}`;
        } else {
            window.open(`https://web.whatsapp.com/send?phone=${num}&text=${metin}`, 'wp_kurumsal_sekme');
        }
        guvenliGeriSayimBaslat(6);
        return true;
    }

    function guvenliGeriSayimBaslat(sn) {
        clearInterval(beklemeSayaci);
        kalanSaniye = sn;
        const guncelle = () => {
            const btn = el('wp-siradakiBtn');
            const info = el('wp-geriSayimBilgi');
            if (!btn || !info) {
                clearInterval(beklemeSayaci);
                return;
            }
            if (kalanSaniye > 0) {
                btn.disabled = true;
                btn.textContent = `Güvenli Bekleme (${kalanSaniye} sn)...`;
                info.textContent = `Hat güvenliği için ${kalanSaniye} sn bekleyin...`;
                kalanSaniye--;
            } else {
                clearInterval(beklemeSayaci);
                btn.disabled = false;
                btn.textContent = 'Sıradaki Bekleyeni Aç';
                info.textContent = 'Sıradaki kişi için hazır ✓';
            }
        };
        guncelle();
        beklemeSayaci = setInterval(guncelle, 1000);
    }

    function tekliGonder() {
        waAc(el('wp-tekTel').value, el('wp-tekAd').value);
    }

    function tekliTemizle() {
        el('wp-tekAd').value = '';
        el('wp-tekTel').value = '';
    }

    function tekliListeyeEkle() {
        const ad = el('wp-tekAd').value.trim();
        const tel = telefonTemizle(el('wp-tekTel').value);
        if (tel.length < 12) { alert('Geçerli bir telefon numarası girin.'); return; }
        if (kisiler.some((k) => k.tel === tel)) {
            toastGoster('Bu numara zaten listede var!');
            return;
        }
        kisiler.unshift({
            id: 'k_' + Date.now(),
            ad,
            tel,
            sinif: 'belirsiz',
            m1: false,
            m2: false,
            durum: 'Bekliyor',
            not: '',
            sonIslem: simdiStr()
        });
        veriyiKaydet();
        tabloyuCiz();
        tekliTemizle();
        toastGoster('Kişi takip listesine eklendi.');
    }

    // ==================== TOPLU LİSTE & CSV ====================
    function metindenKisileriCoz(hamMetin) {
        const satirlar = hamMetin.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
        let eklenen = 0;
        let tekrar = 0;
        const mevcutTeller = new Set(kisiler.map((k) => k.tel));

        satirlar.forEach((satir, idx) => {
            const telEslesme = satir.match(/(?:\+?90|0)?\s*5\d{2}[\s\-()]*\d{3}[\s\-()]*\d{2}[\s\-()]*\d{2}/);
            if (!telEslesme) return;
            const hamTel = telEslesme[0];
            const tel = telefonTemizle(hamTel);
            if (tel.length < 12) return;
            if (mevcutTeller.has(tel)) {
                tekrar++;
                return;
            }
            mevcutTeller.add(tel);
            const sinif = sinifAlgila(satir);
            const ad = satir
                .replace(hamTel, '')
                .replace(/p:\+?\d+/gi, '')
                .replace(/\b(9|10|11|12)\.\s*s[ıi]n[ıi]f\b/gi, '')
                .replace(/[,\t;|"]+/g, ' ')
                .replace(/\s+/g, ' ')
                .trim();

            kisiler.push({
                id: 'k_' + Date.now() + '_' + idx,
                ad,
                tel,
                sinif,
                m1: false,
                m2: false,
                durum: 'Bekliyor',
                not: '',
                sonIslem: ''
            });
            eklenen++;
        });

        mukerrerSayisi += tekrar;
        veriyiKaydet();
        tabloyuCiz();
        toastGoster(`${eklenen} kişi eklendi` + (tekrar ? ` (${tekrar} mükerrer temizlendi)` : ''));
    }

    function listeyeEkleYapilandan() {
        const txt = el('wp-topluVeri').value.trim();
        if (!txt) { alert('Önce yukarıdaki kutuya en az bir numara yapıştırın.'); return; }
        metindenKisileriCoz(txt);
        el('wp-topluVeri').value = '';
    }

    function csvDosyaOku(ev) {
        const file = ev.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (e) => metindenKisileriCoz(e.target.result);
        reader.readAsText(file, 'UTF-8');
        ev.target.value = '';
    }

    function ornekTestDoldur() {
        const ornek =
`Ahmet Yılmaz, 11. Sınıf, 05001112233
Ayşe Demir, 10. Sınıf, +905004445566
Mehmet Kaya, 11. Sınıf, 05007778899
Ahmet Yılmaz, 11. Sınıf, 05001112233`;
        metindenKisileriCoz(ornek);
    }

    function tumListeyiTemizle() {
        if (!kisiler.length) return;
        if (!confirm('Listedeki tüm kişiler ve notlar silinecek (önce Excel/JSON yedek almanız önerilir). Devam edilsin mi?')) return;
        kisiler = [];
        mukerrerSayisi = 0;
        veriyiKaydet();
        tabloyuCiz();
        toastGoster('Liste temizlendi.');
    }

    function filtreleriSifirla() {
        el('wp-aramaKutusu').value = '';
        el('wp-filtreSinif').value = '';
        el('wp-filtreDurum').value = '';
        tabloyuCiz();
    }

    function satirMesajGonder(id, hangi) {
        const k = kisiler.find((x) => x.id === id);
        if (!k) return;
        let ok = false;
        if (hangi === 1) {
            ok = waAc(k.tel, k.ad);
            if (ok) {
                k.m1 = true;
                if (k.durum === 'Bekliyor') k.durum = 'Mesaj Atıldı';
                k.sonIslem = simdiStr();
            }
        } else {
            ok = waAc(k.tel, k.ad, el('wp-mesajMetni2').value);
            if (ok) {
                k.m2 = true;
                if (k.durum === 'Bekliyor') k.durum = 'Mesaj Atıldı';
                k.sonIslem = simdiStr();
            }
        }
        if (ok) {
            veriyiKaydet();
            tabloyuCiz();
        }
    }

    function siradakiniAc() {
        const bekleyen = filtrelenmisKisiler().find((k) => !k.m1 && k.durum === 'Bekliyor');
        if (!bekleyen) {
            toastGoster('Bekleyen kişi kalmadı!');
            return;
        }
        satirMesajGonder(bekleyen.id, 1);
    }

    function durumDegistir(id, yeniDurum) {
        const k = kisiler.find((x) => x.id === id);
        if (!k) return;
        k.durum = yeniDurum;
        k.sonIslem = simdiStr();
        veriyiKaydet();
        tabloyuCiz();
    }

    function notDegistir(id, yeniNot) {
        const k = kisiler.find((x) => x.id === id);
        if (!k) return;
        k.not = yeniNot;
        k.sonIslem = simdiStr();
        veriyiKaydet();
    }

    function kisiSil(id) {
        kisiler = kisiler.filter((x) => x.id !== id);
        veriyiKaydet();
        tabloyuCiz();
    }

    function filtrelenmisKisiler() {
        const ara = (el('wp-aramaKutusu')?.value || '').trim().toLowerCase();
        const sinif = el('wp-filtreSinif')?.value || '';
        const durum = el('wp-filtreDurum')?.value || '';
        return kisiler.filter((k) => {
            if (sinif && k.sinif !== sinif) return false;
            if (durum && k.durum !== durum) return false;
            if (ara) {
                const birlesik = `${k.ad} ${k.tel} ${k.not}`.toLowerCase();
                if (!birlesik.includes(ara)) return false;
            }
            return true;
        });
    }

    function ozetGuncelle() {
        if (!el('wp-stToplam')) return;
        el('wp-stToplam').textContent = kisiler.length;
        el('wp-stGonderilen').textContent = kisiler.filter((k) => k.m1 || k.durum === 'Mesaj Atıldı').length;
        el('wp-stBekleyen').textContent = kisiler.filter((k) => k.durum === 'Bekliyor').length;
        el('wp-stAranacak').textContent = kisiler.filter((k) => k.durum === 'Aranacak' || k.durum === 'Tekrar Ara').length;
        el('wp-stKayit').textContent = kisiler.filter((k) => k.durum === 'Kesin Kayıt').length;
        const mWrap = el('wp-stMukerrerWrap');
        if (mWrap) {
            if (mukerrerSayisi > 0) {
                mWrap.style.display = 'inline-block';
                el('wp-stMukerrer').textContent = mukerrerSayisi;
            } else {
                mWrap.style.display = 'none';
            }
        }
        rozetGuncelle();
    }

    function tabloyuCiz() {
        ozetGuncelle();
        const alan = el('wp-listeAlani');
        if (!alan) return;
        const liste = filtrelenmisKisiler();
        const ciftMod = el('wp-ciftMesajModu')?.checked || false;

        if (!liste.length) {
            alan.innerHTML = '<div class="wp-hint" style="padding:14px 0;">Gösterilecek kayıt yok. Yukarıdan liste yapıştırabilir veya <strong>Örnek Liste Ekle (Test)</strong> butonunu deneyebilirsiniz.</div>';
            return;
        }

        const durumlar = ['Bekliyor', 'Mesaj Atıldı', 'Aranacak', 'Tekrar Ara', 'Kesin Kayıt', 'Ulaşılamadı', 'WhatsApp Yok'];

        let html = `<div class="wp-table-wrap"><table><thead><tr>
            <th>#</th>
            <th>Ad Soyad / Sınıf</th>
            <th>Telefon</th>
            <th>WhatsApp &amp; Arama</th>
            <th>Durum</th>
            <th>Görüşme / Arama Notu</th>
            <th></th>
        </tr></thead><tbody>`;

        liste.forEach((k, i) => {
            let rowClass = '';
            if (k.durum === 'Kesin Kayıt') rowClass = 'row-kayit';
            else if (k.durum === 'Aranacak' || k.durum === 'Tekrar Ara') rowClass = 'row-aranacak';
            else if (k.durum === 'Ulaşılamadı' || k.durum === 'WhatsApp Yok') rowClass = 'row-sorun';
            else if (k.m1 || k.durum === 'Mesaj Atıldı') rowClass = 'row-done';

            const sinifEtiket = k.sinif !== 'belirsiz'
                ? `<span class="wp-stat-pill blue" style="font-size:10.5px; padding:2px 7px; margin-left:4px;">${htmlEscape(k.sinif)}. Sınıf</span>`
                : '';

            const durumSecenekleri = durumlar
                .map((d) => `<option value="${d}" ${k.durum === d ? 'selected' : ''}>${d}</option>`)
                .join('');

            const m1BtnLabel = k.m1 ? (ciftMod ? '1. Mesaj ✓' : 'Açıldı ✓') : (ciftMod ? '1. Mesaj' : "WhatsApp'ı Aç");
            const m2Btn = ciftMod
                ? `<button type="button" class="wp-btn wp-btn-wa2 wp-btn-xs" data-wp-satir-m2="${htmlEscape(k.id)}">${k.m2 ? '2. Mesaj ✓' : '2. Mesaj'}</button>`
                : '';

            html += `<tr class="${rowClass}">
                <td>${i + 1}</td>
                <td>
                    <strong>${k.ad ? htmlEscape(k.ad) : '<span class="wp-hint">(İsimsiz)</span>'}</strong>
                    ${sinifEtiket}
                    ${k.sonIslem ? `<span class="wp-mini-time">Son işlem: ${htmlEscape(k.sonIslem)}</span>` : ''}
                </td>
                <td style="white-space:nowrap;">+${htmlEscape(k.tel)}</td>
                <td>
                    <div class="wp-actions-cell">
                        <button type="button" class="wp-btn wp-btn-wa wp-btn-xs" data-wp-satir-m1="${htmlEscape(k.id)}">${m1BtnLabel}</button>
                        ${m2Btn}
                        <a class="wp-btn wp-btn-light wp-btn-xs" href="tel:+${htmlEscape(k.tel)}" title="Telefonla Ara">📞 Ara</a>
                    </div>
                </td>
                <td>
                    <select class="wp-status-select" data-wp-durum="${htmlEscape(k.id)}">${durumSecenekleri}</select>
                </td>
                <td>
                    <input type="text" class="wp-note-input" value="${htmlEscape(k.not)}" placeholder="Arama / veli notu yaz..." data-wp-not="${htmlEscape(k.id)}" />
                </td>
                <td>
                    <button type="button" class="wp-btn wp-btn-light wp-btn-xs" data-wp-sil-kisi="${htmlEscape(k.id)}" title="Satırı Sil">✕</button>
                </td>
            </tr>`;
        });

        html += '</tbody></table></div>';
        alan.innerHTML = html;
    }

    // ==================== AFİŞ KOPYALA ====================
    function afisYukle(ev) {
        const file = ev.target.files[0];
        if (!file) return;
        seciliAfisBlob = file;
        const url = URL.createObjectURL(file);
        el('wp-afisImg').src = url;
        el('wp-afisOnizlemeAlani').style.display = 'block';
        el('wp-afisKopyalaBtn').style.display = 'inline-flex';
        el('wp-afisSilBtn').style.display = 'inline-flex';
    }

    async function afisiPanoyaKopyala() {
        if (!seciliAfisBlob) return;
        try {
            const img = el('wp-afisImg');
            const canvas = document.createElement('canvas');
            canvas.width = img.naturalWidth;
            canvas.height = img.naturalHeight;
            canvas.getContext('2d').drawImage(img, 0, 0);
            const pngBlob = await new Promise((res) => canvas.toBlob(res, 'image/png'));
            await navigator.clipboard.write([new ClipboardItem({ 'image/png': pngBlob })]);
            toastGoster("Afiş panoya kopyalandı! WhatsApp'ta Ctrl+V yapın.");
        } catch (_) {
            alert("Tarayıcı yerel dosyada tek tıkla resim kopyalamayı kısıtlıyor. Yukarıdaki resme sağ tıklayıp 'Resmi kopyala' dedikten sonra WhatsApp'ta Ctrl+V yapabilirsiniz. (Canlı sitede tek tıkla çalışır.)");
        }
    }

    function afisTemizle() {
        seciliAfisBlob = null;
        el('wp-afisInput').value = '';
        el('wp-afisOnizlemeAlani').style.display = 'none';
        el('wp-afisKopyalaBtn').style.display = 'none';
        el('wp-afisSilBtn').style.display = 'none';
    }

    // ==================== SMS ARACI ====================
    function smsYukle() {
        const k = el('wp-smsSec').value;
        el('wp-smsMetin').value = k ? (SMS_SABLONLARI[k] || '') : '';
        smsSayacGuncelle();
    }

    function smsSayacGuncelle() {
        const txt = el('wp-smsMetin').value;
        const len = txt.length;
        const trVar = /[çğıİöşüÇĞÖŞÜ]/.test(txt);
        const limit = trVar ? 70 : 155;
        const adet = len === 0 ? 0 : Math.ceil(len / limit);
        el('wp-smsKar').textContent = len;
        el('wp-smsAdet').textContent = `${adet} SMS` + (trVar ? ' (Türkçe harfli)' : ' (Ekonomik)');
    }

    function turkceKarakterTemizle() {
        const map = { 'ç': 'c', 'Ç': 'C', 'ğ': 'g', 'Ğ': 'G', 'ı': 'i', 'İ': 'I', 'ö': 'o', 'Ö': 'O', 'ş': 's', 'Ş': 'S', 'ü': 'u', 'Ü': 'U', '’': "'", '–': '-' };
        const box = el('wp-smsMetin');
        box.value = box.value.replace(/[çÇğĞıİöÖşŞüÜ’–]/g, (m) => map[m] || m);
        smsSayacGuncelle();
        toastGoster('Türkçe karakterler sadeleştirildi!');
    }

    function smsKopyala() {
        const txt = el('wp-smsMetin').value.trim();
        if (!txt) return;
        navigator.clipboard.writeText(txt).then(() => toastGoster('SMS metni kopyalandı!'));
    }

    // ==================== KAYIT, EXCEL & JSON YEDEK ====================
    function veriyiKaydet() {
        localStorage.setItem(LS_KISILER, JSON.stringify(kisiler));
    }

    function genelNotKaydet() {
        localStorage.setItem(LS_NOTLAR, el('wp-genelNotlar').value);
    }

    function dosyaIndir(icerik, ad, tip) {
        const blob = new Blob([icerik], { type: tip });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = ad;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    }

    function genelNotuIndir() {
        const txt = el('wp-genelNotlar').value;
        const tarih = new Date().toISOString().slice(0, 10);
        dosyaIndir(txt, `Kurumsal_Gunluk_Notlar_${tarih}.txt`, 'text/plain;charset=utf-8');
    }

    function excelIndir() {
        if (!kisiler.length) { alert('İndirilecek kayıt yok.'); return; }
        const baslik = ['Ad Soyad', 'Telefon', 'Sınıf', '1. Mesaj', '2. Mesaj', 'Durum', 'Görüşme / Arama Notu', 'Son İşlem'];
        const esc = (v) => `"${String(v || '').replace(/"/g, '""')}"`;
        const satirlar = [baslik.map(esc).join(';')];
        kisiler.forEach((k) => {
            satirlar.push([
                k.ad,
                '+' + k.tel,
                k.sinif === 'belirsiz' ? '' : k.sinif + '. Sınıf',
                k.m1 ? 'Açıldı' : 'Hayır',
                k.m2 ? 'Açıldı' : 'Hayır',
                k.durum,
                k.not,
                k.sonIslem
            ].map(esc).join(';'));
        });
        const tarih = new Date().toISOString().slice(0, 10);
        dosyaIndir('\uFEFF' + satirlar.join('\r\n'), `WhatsApp_ve_Arama_Takip_${tarih}.csv`, 'text/csv;charset=utf-8');
        toastGoster('Excel (CSV) dosyası indirildi!');
    }

    function tumYedegiIndir() {
        const yedek = {
            tarih: new Date().toISOString(),
            kisiler,
            ozelSablonlar,
            genelNotlar: el('wp-genelNotlar')?.value || ''
        };
        const tarih = new Date().toISOString().slice(0, 10);
        dosyaIndir(JSON.stringify(yedek, null, 2), `Kurumsal_Panel_Yedek_${tarih}.json`, 'application/json;charset=utf-8');
        toastGoster('Tüm liste, notlar ve şablonlar yedeklendi!');
    }

    function yedektenGeriYukle(ev) {
        const file = ev.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);
                if (Array.isArray(data.kisiler)) kisiler = data.kisiler;
                if (Array.isArray(data.ozelSablonlar)) ozelSablonlar = data.ozelSablonlar;
                if (typeof data.genelNotlar === 'string') {
                    el('wp-genelNotlar').value = data.genelNotlar;
                    genelNotKaydet();
                }
                localStorage.setItem(LS_KISILER, JSON.stringify(kisiler));
                localStorage.setItem(LS_SABLONLAR, JSON.stringify(ozelSablonlar));
                sablonSelectDoldur();
                tabloyuCiz();
                toastGoster('Yedek başarıyla geri yüklendi!');
            } catch (_) {
                alert('Geçersiz yedek dosyası.');
            }
        };
        reader.readAsText(file, 'UTF-8');
        ev.target.value = '';
    }

    // ==================== HTML ŞABLONU ====================
    function govdeHtml() {
        return `
        <div class="wp-modul" id="wp-modul-kok">
            <div class="wp-tabs-bar">
                <div class="wp-tabs">
                    <button type="button" class="wp-tab-btn active" data-wp-sekme="ana">1. WhatsApp Gönderim &amp; Arama Takibi</button>
                    <button type="button" class="wp-tab-btn" data-wp-sekme="yonetim">2. Şablon &amp; Yedek Yönetimi</button>
                </div>
                <div class="wp-bar-right">
                    <div class="wp-channel-inline">
                        <label for="wp-kanalSec">Kanal:</label>
                        <select id="wp-kanalSec">
                            <option value="web">WhatsApp Web (Tarayıcı — Her Bilgisayarda)</option>
                            <option value="app">WhatsApp Masaüstü Uygulaması (En Hızlı)</option>
                        </select>
                    </div>
                    <button type="button" class="wp-btn wp-btn-navy wp-btn-xs" data-wp-modal-ac="wp-smsModal">💬 SMS Metinleri &amp; Sayaç</button>
                    <button type="button" class="wp-btn wp-btn-amber wp-btn-xs" data-wp-modal-ac="wp-rehberModal">📖 Nasıl Kullanılır?</button>
                    <button type="button" class="wp-btn wp-btn-light wp-btn-xs" data-wp-eylem="tumYedek">Yedekle (.json)</button>
                </div>
            </div>

            <div class="wp-container">
                <!-- ==================== TAB 1: ANA EKRAN ==================== -->
                <div id="wp-tab-ana" class="wp-tab-panel active">
                    <div class="wp-grid-2">
                        <!-- SOL: ŞABLON + LİNKLER + CANLI ÖNİZLEME -->
                        <div class="wp-card">
                            <h2>
                                <span>1. Gönderilecek Mesaj Şablonu</span>
                                <label class="wp-chk-inline" title="Açıkken listede 11. sınıf 1. ve 2. Mesaj yan yana görünür">
                                    <input type="checkbox" id="wp-ciftMesajModu" />
                                    Çift Mesaj Modu (1. + 2. Mesaj)
                                </label>
                            </h2>

                            <label for="wp-sablonSec">Hazır Şablon Seçin</label>
                            <select id="wp-sablonSec"></select>

                            <label for="wp-mesajMetni">Mesaj Metni (Düzenleyebilirsiniz)</label>
                            <textarea id="wp-mesajMetni" placeholder="Yukarıdan bir şablon seçin veya kendi mesajınızı buraya yazın..."></textarea>

                            <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap; margin-top:10px;">
                                <select id="wp-linkEkleSec" style="width:auto; min-width:170px; padding:6px 9px; font-size:12.5px;">
                                    <option value="">+ Bağlantı Ekle...</option>
                                    <option value="www.prodil.net">prodil.net</option>
                                    <option value="www.pratikhafiza.com">pratikhafiza.com</option>
                                    <option value="https://www.google.com/maps/search/?api=1&query=Semerciler+Mh.+Çınar+Sk.+No:6+Adapazarı+Sakarya">Konum Linki</option>
                                    <option value="https://www.masterogretim.com/Basvuru/4u49bhh6">Bursluluk Linki</option>
                                    <option value="https://prodil.net/?takvim=9">9. Sınıf Deneme Takvimi</option>
                                    <option value="https://prodil.net/?takvim=10">10. Sınıf Deneme Takvimi</option>
                                    <option value="https://prodil.net/?takvim=11">11. Sınıf Deneme Takvimi</option>
                                    <option value="https://prodil.net/?takvim=12">12 ve Mezun Deneme Takvimi</option>
                                </select>
                                <button type="button" class="wp-btn wp-btn-light wp-btn-xs" data-wp-eylem="metniKopyala">Metni Kopyala</button>
                                <div style="display:flex; gap:6px; align-items:center; margin-left:auto; flex-wrap:wrap;">
                                    <label for="wp-afisInput" class="wp-btn wp-btn-light wp-btn-xs" style="margin:0; cursor:pointer;" title="Görsel / Afiş Seç (WhatsApp'ta Ctrl+V ile yapıştır)">📎 Görsel / Afiş Ekle</label>
                                    <input type="file" id="wp-afisInput" accept="image/png,image/jpeg,image/webp" style="display:none;" />
                                    <button type="button" class="wp-btn wp-btn-navy wp-btn-xs" id="wp-afisKopyalaBtn" style="display:none;" data-wp-eylem="afisKopyala">Afişi Kopyala</button>
                                    <button type="button" class="wp-btn wp-btn-light wp-btn-xs" id="wp-afisSilBtn" style="display:none;" data-wp-eylem="afisTemizle">✕</button>
                                    <button type="button" class="wp-btn wp-btn-light wp-btn-xs" data-wp-modal-ac="wp-ipucuModal" title="Kullanım İpuçları">💡 İpuçları</button>
                                </div>
                            </div>

                            <div class="wp-img-preview-box" id="wp-afisOnizlemeAlani" style="display:none;">
                                <img id="wp-afisImg" alt="Seçilen Afiş" />
                                <div class="wp-hint" style="margin-top:4px;">WhatsApp açılınca <strong>Ctrl+V</strong> yapın (yerel dosyada tek tık çalışmazsa resme <strong>sağ tık → Resmi kopyala</strong> deyin).</div>
                            </div>

                            <div id="wp-ikinciMesajAlani" style="display:none; margin-top:12px; padding:12px; background:#f0fdfa; border:1px solid #99f6e4; border-radius:8px;">
                                <label for="wp-sablonSec2" style="margin-top:0; color:#0f766e;">2. Mesaj Şablonu (Arkadaşına İletmesi İçin)</label>
                                <select id="wp-sablonSec2"></select>
                                <label for="wp-mesajMetni2" style="color:#0f766e;">2. Mesaj Metni (Düzenleyebilirsiniz)</label>
                                <textarea id="wp-mesajMetni2" style="min-height:90px;" placeholder="2. baloncuk olarak gönderilecek mesajı seçin veya yazın..."></textarea>
                            </div>

                            <div class="wp-preview-wrap" id="wp-waOnizlemeAlani">
                                <div class="wp-bubble">Mesaj yazdığınızda veya şablon seçtiğinizde burada görünecek...<span class="wp-time">14:30 ✓✓</span></div>
                            </div>
                        </div>

                        <!-- SAĞ: TEKLİ GÖNDER + GÜNLÜK GENEL NOTLAR -->
                        <div style="display:flex; flex-direction:column; gap:16px;">
                            <div class="wp-card">
                                <h2>2. Tek Kişiye Hızlı Gönder / Ara</h2>
                                <div class="wp-row">
                                    <div>
                                        <label for="wp-tekAd">Ad Soyad (İsteğe Bağlı)</label>
                                        <input id="wp-tekAd" type="text" placeholder="Örn: Yeşim Hanım" />
                                    </div>
                                    <div>
                                        <label for="wp-tekTel">Telefon Numarası</label>
                                        <input id="wp-tekTel" type="text" placeholder="05XX XXX XX XX" />
                                    </div>
                                </div>

                                <div style="margin-top:14px; display:flex; gap:8px; flex-wrap:wrap;">
                                    <button type="button" class="wp-btn wp-btn-wa" data-wp-eylem="tekliGonder">WhatsApp'ı Aç</button>
                                    <button type="button" class="wp-btn wp-btn-navy" data-wp-eylem="tekliListeyeEkle">Takip Listesine Ekle</button>
                                    <button type="button" class="wp-btn wp-btn-light" data-wp-eylem="tekliTemizle">Temizle</button>
                                </div>
                                <div class="wp-hint">Bilgisayarınızda WhatsApp açık olsun. Butona basınca sohbet mesaj hazır açılır, sadece <strong>Enter</strong>'a basın.</div>
                            </div>

                            <div class="wp-card" style="flex:1; display:flex; flex-direction:column;">
                                <h2>
                                    <span>Hızlı Günlük Notlar &amp; Hatırlatmalar</span>
                                    <button type="button" class="wp-btn wp-btn-light wp-btn-xs" data-wp-eylem="genelNotuIndir">Notu İndir (.txt)</button>
                                </h2>
                                <textarea id="wp-genelNotlar" style="flex:1; min-height:170px;" placeholder="Örn:&#10;- Bugün saat 16:00'da Melih Bey tekrar aranacak&#10;- 11. sınıf 2. oturum kontenjanı kontrol edilecek&#10;- Yarın akşam SMS gönderilecek..."></textarea>
                                <div class="wp-hint">Otomatik kaydedilir. Tarayıcı temizliğine karşı gün sonunda üstten <strong>Yedekle (.json)</strong> ile bilgisayarınıza kaydedebilirsiniz.</div>
                            </div>
                        </div>
                    </div>

                    <!-- ALT: TOPLU LİSTE & ARAMA TAKİP SİSTEMİ -->
                    <div class="wp-card">
                        <h2>
                            <span>3. Toplu Liste, Çift Mesaj &amp; Arama Takip Panosu</span>
                            <div style="display:flex; gap:8px; flex-wrap:wrap;">
                                <button type="button" class="wp-btn wp-btn-wa wp-btn-sm" id="wp-siradakiBtn" data-wp-eylem="siradakiniAc">Sıradaki Bekleyeni Aç</button>
                                <button type="button" class="wp-btn wp-btn-navy wp-btn-sm" data-wp-eylem="excelIndir">Listeyi &amp; Notları Excel İndir (.csv)</button>
                            </div>
                        </h2>

                        <div class="wp-row" style="align-items:stretch;">
                            <div style="flex:2;">
                                <label for="wp-topluVeri">İsim, Sınıf ve Numaraları Alt Alta Yapıştırın (Meta veya Masteröğretim listesi)</label>
                                <textarea id="wp-topluVeri" style="height:102px; min-height:102px;" placeholder="Örnek:&#10;Yeşim Kayraklıoğlu, 11. Sınıf, 05061032322&#10;Melih Antik	10. Sınıf	+905301112233&#10;05442223344"></textarea>
                            </div>
                            <div style="flex:1; display:flex; flex-direction:column;">
                                <label>Veya Dosyadan Yükle (CSV / TXT)</label>
                                <div class="wp-dropzone" id="wp-csvDropzone" style="height:102px; display:flex; flex-direction:column; justify-content:center; align-items:center;">
                                    <strong>CSV / TXT Dosyası Yükle</strong>
                                    <span>Buraya sürükleyin veya tıklayıp seçin</span>
                                    <span style="font-size:11px;">(Meta Potansiyel Müşteri Merkezi çıktısını otomatik tanır)</span>
                                </div>
                                <input type="file" id="wp-csvDosyaInput" accept=".csv,.txt" style="display:none;" />
                            </div>
                        </div>

                        <div style="margin-top:10px; display:flex; gap:8px; flex-wrap:wrap; align-items:center; justify-content:space-between;">
                            <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
                                <button type="button" class="wp-btn wp-btn-navy wp-btn-sm" data-wp-eylem="listeyeEkle">Listeye Ekle (Mükerreri Temizle)</button>
                                <button type="button" class="wp-btn wp-btn-light wp-btn-sm" data-wp-eylem="ornekTest">Örnek Liste Ekle (Test)</button>
                                <button type="button" class="wp-btn wp-btn-light wp-btn-sm" data-wp-eylem="tumListeyiTemizle">Tüm Listeyi Sıfırla</button>
                            </div>
                            <div class="wp-stat-group" style="margin-left:auto;">
                                <span class="wp-stat-pill">Toplam: <strong id="wp-stToplam">0</strong></span>
                                <span class="wp-stat-pill green">Mesaj Açıldı: <strong id="wp-stGonderilen">0</strong></span>
                                <span class="wp-stat-pill blue">Bekliyor: <strong id="wp-stBekleyen">0</strong></span>
                                <span class="wp-stat-pill amber">Aranacak: <strong id="wp-stAranacak">0</strong></span>
                                <span class="wp-stat-pill green">Kesin Kayıt: <strong id="wp-stKayit">0</strong></span>
                                <span class="wp-stat-pill red" id="wp-stMukerrerWrap" style="display:none;">Mükerrer Temizlendi: <strong id="wp-stMukerrer">0</strong></span>
                                <span class="wp-hint" id="wp-geriSayimBilgi" style="margin:0 0 0 4px; font-weight:700; color:#013257;"></span>
                            </div>
                        </div>

                        <div class="wp-toolbar">
                            <input type="search" id="wp-aramaKutusu" placeholder="İsim, telefon veya not ara..." />
                            <select id="wp-filtreSinif">
                                <option value="">Tüm Sınıflar</option>
                                <option value="9">9. Sınıf</option>
                                <option value="10">10. Sınıf</option>
                                <option value="11">11. Sınıf</option>
                                <option value="12">12. Sınıf / Mezun</option>
                                <option value="belirsiz">Sınıfı Belirsiz</option>
                            </select>
                            <select id="wp-filtreDurum">
                                <option value="">Tüm Durumlar</option>
                                <option value="Bekliyor">Bekliyor</option>
                                <option value="Mesaj Atıldı">Mesaj Atıldı</option>
                                <option value="Aranacak">Aranacak</option>
                                <option value="Tekrar Ara">Tekrar Ara</option>
                                <option value="Kesin Kayıt">Kesin Kayıt</option>
                                <option value="Ulaşılamadı">Ulaşılamadı</option>
                                <option value="WhatsApp Yok">WhatsApp Yok</option>
                            </select>
                            <button type="button" class="wp-btn wp-btn-light wp-btn-xs" data-wp-eylem="filtreSifirla">Filtreleri Temizle</button>
                        </div>

                        <div id="wp-listeAlani"></div>
                    </div>

                    <div class="wp-safety-box">
                        <strong>⚠️ DİKKAT — Güvenli Gönderim Kuralları (Hat Güvenliği İçin Her Zaman Uyun):</strong>
                        <ul>
                            <li>Sadece kendi isteğiyle bursluluk veya kayıt başvurusu yapmış veli ve öğrencilere mesaj gönderin.</li>
                            <li>Her mesajı insan eliyle gönderin; kişiler arasında en az <strong>5–10 saniye</strong> bekleyin (paneldeki 6 saniyelik geri sayım sayacı sizi yönlendirir).</li>
                            <li>Tek oturuşta <strong>30–40 kişiyi</strong> geçmeyin; daha kalabalık listeleri sabah / öğleden sonra olarak gün içine bölün.</li>
                            <li>Tüm liste ve arama notları tarayıcıda otomatik saklanır; ancak veri kaybı riskini sıfırlamak için gün sonunda <strong>"Listeyi &amp; Notları Excel İndir"</strong> veya üstten <strong>"Yedekle (.json)"</strong> butonunu kullanın.</li>
                        </ul>
                    </div>
                </div>

                <!-- ==================== TAB 2: ŞABLON & YEDEK YÖNETİMİ ==================== -->
                <div id="wp-tab-yonetim" class="wp-tab-panel">
                    <div class="wp-grid-equal">
                        <div class="wp-card">
                            <h2>Kendi Yeni Şablonunu Ekle</h2>
                            <label for="wp-yeniSablonGrup">Grup / Kurum</label>
                            <select id="wp-yeniSablonGrup">
                                <option value="Özel Şablonlarım">Özel Şablonlarım</option>
                                <option value="PRODİL — Özel">PRODİL — Özel</option>
                                <option value="PRATİK HAFIZA — Özel">PRATİK HAFIZA — Özel</option>
                            </select>

                            <label for="wp-yeniSablonAd">Şablon Adı</label>
                            <input type="text" id="wp-yeniSablonAd" placeholder="Örn: Sınav Yarın Hatırlatma Mesajı" />

                            <label for="wp-yeniSablonMetin">Mesaj İçeriği</label>
                            <textarea id="wp-yeniSablonMetin" style="min-height:130px;" placeholder="Yeni mesaj şablonunuzu buraya yazın..."></textarea>

                            <div style="margin-top:12px;">
                                <button type="button" class="wp-btn wp-btn-navy" data-wp-eylem="ozelSablonEkle">Şablonu Kaydet</button>
                            </div>

                            <div id="wp-ozelSablonListesi" style="margin-top:16px;"></div>
                        </div>

                        <div class="wp-card">
                            <h2>Veri Güvenliği: Yedekle &amp; Başka Bilgisayara Taşı</h2>
                            <p class="wp-hint" style="margin-top:0;">
                                Tüm takip listeniz, arama notlarınız, günlük notlarınız ve kendi eklediğiniz özel şablonlar tarayıcınızda saklanır. Tarayıcı geçmişi temizlenirse verilerin kaybolmaması veya başka bir bilgisayara aktarmak için tek tıkla yedek alabilirsiniz.
                            </p>

                            <div style="display:flex; flex-direction:column; gap:10px; margin-top:14px;">
                                <button type="button" class="wp-btn wp-btn-navy" data-wp-eylem="tumYedek">1. Tüm Veriyi Bilgisayara Yedekle (.json)</button>
                                <button type="button" class="wp-btn wp-btn-light" data-wp-eylem="yedekYukleTetik">2. Yedek Dosyasından Geri Yükle (.json)</button>
                                <input type="file" id="wp-jsonYukleInput" accept=".json" style="display:none;" />
                                <button type="button" class="wp-btn wp-btn-wa" data-wp-eylem="excelIndir">3. Sadece Takip Listesi ve Notları Excel İndir (.csv)</button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <!-- MODAL 1: KULLANIM İPUÇLARI -->
        <div class="wp-modal-backdrop" id="wp-ipucuModal" data-wp-modal-perde="wp-ipucuModal">
            <div class="wp-modal-box">
                <div class="wp-modal-header">
                    <h3>💡 Panel Kullanım İpuçları &amp; Pratik Bilgiler</h3>
                    <button type="button" class="wp-modal-close" data-wp-modal-kapat="wp-ipucuModal">✕</button>
                </div>
                <ul class="wp-tips-list">
                    <li><strong>{HITAP} Değişkeni:</strong> Ön başvuru şablonlarında <code>{HITAP}</code> yazan yere listedeki kişinin adı otomatik gelir; isim yoksa <em>"efendim"</em> yazar. (11. sınıf kesin kayıt şablonlarında nickname riski olmaması için isim kullanılmamıştır.)</li>
                    <li><strong>Resim + Yazıyı Tek Baloncukta Gönderme:</strong> <em>Görsel / Afiş Ekle</em> ile afişi seçip kopyalayın. Listeden <em>WhatsApp'ı Aç</em> dediğinizde yazı zaten kutuda hazır gelir; sadece <strong>Ctrl + V</strong> yapıp <strong>Enter</strong>'a basın — üstte resim, altta yazı tek mesajda gider.</li>
                    <li><strong>Çift Mesaj Taktiği (11. Sınıflar):</strong> 11. sınıf öğrenci şablonu seçildiğinde listede <em>1. Mesaj</em> ve <em>2. Mesaj</em> butonları yan yana açılır. Öğrenci 2. mesajı hiçbir yerini silmeden sınıf grubuna tek tıkla iletebilir.</li>
                    <li><strong>En Hızlı Gönderim (Sayfa Yenilemeden):</strong> Bilgisayarda ücretsiz <em>WhatsApp Masaüstü Uygulaması</em> yüklüyse üst çubuktan onu seçin; tarayıcı her seferinde yeni sayfa yüklemeden yarım saniyede sohbeti açar.</li>
                    <li><strong>Veri Kaybını Önleme:</strong> Arama notları ve işaretler tarayıcıda otomatik saklanır; gün sonunda mutlaka <strong>Excel İndir (.csv)</strong> veya üstten <strong>Yedekle (.json)</strong> alın.</li>
                </ul>
            </div>
        </div>

        <!-- MODAL 2: SMS METİNLERİ & KARAKTER SAYACI -->
        <div class="wp-modal-backdrop" id="wp-smsModal" data-wp-modal-perde="wp-smsModal">
            <div class="wp-modal-box">
                <div class="wp-modal-header">
                    <h3>💬 Hazır SMS Metinleri &amp; Karakter Sayacı</h3>
                    <button type="button" class="wp-modal-close" data-wp-modal-kapat="wp-smsModal">✕</button>
                </div>
                <label for="wp-smsSec" style="margin-top:0;">Hazır SMS Şablonu Seçin</label>
                <select id="wp-smsSec">
                    <option value="">— SMS şablonu seçin —</option>
                    <option value="prodil_1sms">PRODİL 11. Sınıf — 1 SMS (Türkçe Karaktersiz)</option>
                    <option value="prodil_2sms">PRODİL 11. Sınıf — 2 SMS (Standart)</option>
                    <option value="ph_1sms">Pratik Hafıza 11. Sınıf — 1 SMS (Türkçe Karaktersiz)</option>
                    <option value="ph_2sms">Pratik Hafıza 11. Sınıf — 2 SMS (Standart)</option>
                </select>

                <label for="wp-smsMetin">SMS Metni</label>
                <textarea id="wp-smsMetin" style="min-height:110px;" placeholder="Yukarıdan SMS şablonu seçin veya yazın..."></textarea>

                <div class="wp-stats-bar" style="margin-top:10px;">
                    <div class="wp-stat-group">
                        <span class="wp-stat-pill">Karakter: <strong id="wp-smsKar">0</strong></span>
                        <span class="wp-stat-pill blue">Tahmini: <strong id="wp-smsAdet">0 SMS</strong></span>
                    </div>
                    <div style="display:flex; gap:6px; flex-wrap:wrap;">
                        <button type="button" class="wp-btn wp-btn-light wp-btn-xs" data-wp-eylem="trTemizle">Türkçe Karakterleri Sadeleştir</button>
                        <button type="button" class="wp-btn wp-btn-navy wp-btn-xs" data-wp-eylem="smsKopyala">SMS Metnini Kopyala</button>
                    </div>
                </div>
                <div class="wp-hint">Türkçe karakter (ş, ğ, ı, İ, ç, ö, ü) olmayan metinlerde 1 SMS sınırı 155–160 karakterdir.</div>
            </div>
        </div>

        <!-- MODAL 3: HİÇ BİLMEYENLER İÇİN ADIM ADIM KULLANIM REHBERİ -->
        <div class="wp-modal-backdrop" id="wp-rehberModal" data-wp-modal-perde="wp-rehberModal">
            <div class="wp-modal-box wp-guide-modal-box">
                <div class="wp-modal-header">
                    <h3>📖 Adım Adım Kullanım Rehberi (Hiç Bilmeyenler İçin)</h3>
                    <button type="button" class="wp-modal-close" data-wp-modal-kapat="wp-rehberModal">✕</button>
                </div>

                <p style="margin:0 0 12px; font-size:13px; color:#64748b;">
                    Bu panelle kişileri telefona tek tek kaydetmeden hızlıca WhatsApp mesajı atabilir, aramalarınızı ve görüşme notlarınızı tek yerden takip edebilirsiniz. Sırayla şu 6 adımı izlemeniz yeterli:
                </p>

                <div class="wp-guide-flow">
                    <div class="wp-guide-flow-step"><span>1</span><br/>WhatsApp'ı Aç</div>
                    <div class="wp-guide-flow-step"><span>2</span><br/>Şablon Seç</div>
                    <div class="wp-guide-flow-step"><span>3</span><br/>Listeyi Yükle</div>
                    <div class="wp-guide-flow-step"><span>4</span><br/>Tıkla &amp; Enter</div>
                    <div class="wp-guide-flow-step"><span>5</span><br/>Durum &amp; Not</div>
                    <div class="wp-guide-flow-step"><span>6</span><br/>Excel / Yedek</div>
                </div>

                <div class="wp-guide-card">
                    <h4>1. Adım — Önce WhatsApp'ınızı Hazırlayın</h4>
                    <p>Bilgisayarınızda <strong>WhatsApp Web</strong>'i (veya yüklüyse <strong>WhatsApp Masaüstü Uygulamasını</strong>) açık tutun.</p>
                    <p>Üst çubuktaki <strong>Kanal</strong> kutusundan hangisini kullanıyorsanız onu seçin:
                        <span class="wp-guide-mock">Kanal: WhatsApp Web / Masaüstü Uygulaması ▾</span>
                    </p>
                    <p style="color:#64748b; font-size:12px;">İpucu: Masaüstü uygulaması yüklüyse onu seçin; tarayıcı her seferinde yeni sayfa yüklemeden yarım saniyede açılır.</p>
                </div>

                <div class="wp-guide-card">
                    <h4>2. Adım — Göndereceğiniz Mesajı Seçin (İsterseniz Link veya Afiş Ekleyin)</h4>
                    <p>Sol üstteki <strong>1. Gönderilecek Mesaj Şablonu</strong> kutusundan atacağınız hazır mesajı seçin (ör. <em>PRODİL 11. Sınıf — Veliye Özel Mesaj</em>). Metni isterseniz elle değiştirebilirsiniz; alttaki yeşil baloncukta karşıdakinin ne göreceği anlık görünür.</p>
                    <p><strong>Çift Mesaj Taktiği (11. Sınıflar):</strong> <em>1. Mesaj</em> seçildiğinde altta otomatik olarak <strong>2. Mesaj</strong> (arkadaşına ileteceği mesaj) kutusu da açılır ve listede her öğrencinin yanında <span class="wp-guide-mock" style="background:#25D366; color:#fff; border:none;">1. Mesaj</span> <span class="wp-guide-mock" style="background:#0d9488; color:#fff; border:none;">2. Mesaj</span> butonları yan yana çıkar.</p>
                    <p><strong>Resim / Afiş de Göndermek İsterseniz:</strong> <span class="wp-guide-mock">📎 Görsel / Afiş Ekle</span> ile afişi seçip <strong>Afişi Kopyala</strong> deyin (çalışmazsa resme sağ tık → <em>Resmi kopyala</em>). WhatsApp açılınca önce <span class="wp-kbd">Ctrl</span> + <span class="wp-kbd">V</span>, sonra <span class="wp-kbd">Enter</span> yapın — resim ve yazı tek mesajda gider!</p>
                </div>

                <div class="wp-guide-card">
                    <h4>3. Adım — Kişileri Ekleyin (Tek Kişi veya Toplu Liste)</h4>
                    <p><strong>Tek kişiye atacaksanız:</strong> Sağ üstteki <strong>2. Tek Kişiye Hızlı Gönder</strong> kutusuna telefon numarasını yazıp yeşil <strong>WhatsApp'ı Aç</strong> butonuna basın.</p>
                    <p><strong>Toplu liste atacaksanız:</strong> Meta Potansiyel Müşteri Merkezi'nden veya Excel'den isim ve numaraları kopyalayıp alttaki <strong>3. Toplu Liste</strong> kutusuna yapıştırın (veya inen <strong>.csv</strong> dosyasını sağdaki kesikli kutuya sürükleyip bırakın) → <strong>Listeye Ekle</strong> butonuna basın.</p>
                    <p style="color:#64748b; font-size:12px;">Aynı numara listede 2 kez varsa sistem otomatik olarak teke düşürür; aynı veliye yanlışlıkla 2 kez mesaj gitmez.</p>
                </div>

                <div class="wp-guide-card green">
                    <h4>4. Adım — Mesajları Güvenle Gönderin</h4>
                    <p>Listede her kişinin yanındaki yeşil <span class="wp-guide-mock" style="background:#25D366; color:#fff; border:none;">WhatsApp'ı Aç</span> butonuna (veya üstteki <strong>Sıradaki Bekleyeni Aç</strong> tuşuna) basın.</p>
                    <p>WhatsApp penceresi <strong>mesajınız kutuya yazılmış halde</strong> açılır — sizin tek yapacağınız klavyeden <span class="wp-kbd">Enter</span> tuşuna basmak! Gönderdiğiniz satır otomatik <strong>yeşil "Açıldı ✓"</strong> olur.</p>
                    <p><strong>⚠️ Hat Güvenliği:</strong> WhatsApp hattımızın kapanmaması için her gönderimden sonra ekranda <strong>6 saniyelik geri sayım</strong> başlar. Acele etmeyin ve tek oturuşta <strong>30–40 kişiyi</strong> geçmeyin (büyük listeleri gün içine bölün).</p>
                </div>

                <div class="wp-guide-card">
                    <h4>5. Adım — Telefonla Arayın &amp; Görüşme Notunuzu Tutun</h4>
                    <p>Tablodaki her satırda <span class="wp-guide-mock">📞 Ara</span> tuşu, <strong>Durum</strong> menüsü (<em>Bekliyor, Mesaj Atıldı, Aranacak, Tekrar Ara, Kesin Kayıt, Ulaşılamadı</em>) ve <strong>Görüşme / Arama Notu</strong> kutusu vardır.</p>
                    <p>Üstteki <strong>Sınıf</strong> ve <strong>Durum</strong> filtrelerinden örneğin sadece <em>"Aranacak"</em> olanları veya sadece <em>"11. Sınıfları"</em> tek tıkla süzebilirsiniz. Genel hatırlatmalarınız için sağdaki <strong>Hızlı Günlük Notlar</strong> kutusunu kullanın.</p>
                </div>

                <div class="wp-guide-card warn">
                    <h4>6. Adım — Gün Sonunda Mutlaka Yedek / Excel İndirin!</h4>
                    <p>Yazdığınız tüm notlar ve işaretler bilgisayarınızdaki tarayıcı hafızasında otomatik saklanır. Ancak tarayıcı geçmişi temizlenirse veya başka bilgisayara geçerseniz verilerin kaybolmaması için gün sonunda:</p>
                    <p>• <strong>Rapor için:</strong> Tablonun üstündeki <span class="wp-guide-mock" style="background:#013257; color:#fff; border:none;">Listeyi &amp; Notları Excel İndir (.csv)</span> tuşuna basın.</p>
                    <p>• <strong>Tam yedek için:</strong> Üstteki <span class="wp-guide-mock">Yedekle (.json)</span> tuşuna basın. Başka bilgisayarda <em>2. Şablon &amp; Yedek Yönetimi</em> sekmesinden bu dosyayı yükleyerek kaldığınız yerden devam edebilirsiniz.</p>
                </div>

                <div style="text-align:right; margin-top:12px;">
                    <button type="button" class="wp-btn wp-btn-navy wp-btn-sm" data-wp-modal-kapat="wp-rehberModal">Anladım, Kapat</button>
                </div>
            </div>
        </div>

        <div class="wp-toast" id="wp-toast"></div>`;
    }

    // ==================== OLAY BAĞLAMA & BAŞLATMA ====================
    function olaylariBagla(kap) {
        kap.addEventListener('click', (e) => {
            const perde = e.target.getAttribute && e.target.getAttribute('data-wp-modal-perde');
            if (perde && e.target.id === perde) {
                modalKapat(perde);
                return;
            }
            const modalAcBtn = e.target.closest('[data-wp-modal-ac]');
            if (modalAcBtn) {
                modalAc(modalAcBtn.dataset.wpModalAc);
                return;
            }
            const modalKapatBtn = e.target.closest('[data-wp-modal-kapat]');
            if (modalKapatBtn) {
                modalKapat(modalKapatBtn.dataset.wpModalKapat);
                return;
            }
            const sekmeBtn = e.target.closest('[data-wp-sekme]');
            if (sekmeBtn) {
                sekmeAc(sekmeBtn.dataset.wpSekme, sekmeBtn);
                return;
            }
            const m1Btn = e.target.closest('[data-wp-satir-m1]');
            if (m1Btn) {
                satirMesajGonder(m1Btn.dataset.wpSatirM1, 1);
                return;
            }
            const m2Btn = e.target.closest('[data-wp-satir-m2]');
            if (m2Btn) {
                satirMesajGonder(m2Btn.dataset.wpSatirM2, 2);
                return;
            }
            const silKisiBtn = e.target.closest('[data-wp-sil-kisi]');
            if (silKisiBtn) {
                kisiSil(silKisiBtn.dataset.wpSilKisi);
                return;
            }
            const silSablonBtn = e.target.closest('[data-wp-sil-sablon]');
            if (silSablonBtn) {
                ozelSablonSil(silSablonBtn.dataset.wpSilSablon);
                return;
            }
            if (e.target.closest('#wp-csvDropzone')) {
                el('wp-csvDosyaInput')?.click();
                return;
            }
            const eylemBtn = e.target.closest('[data-wp-eylem]');
            if (!eylemBtn) return;
            ({
                tumYedek: tumYedegiIndir,
                metniKopyala,
                afisKopyala: afisiPanoyaKopyala,
                afisTemizle,
                tekliGonder,
                tekliListeyeEkle,
                tekliTemizle,
                genelNotuIndir,
                siradakiniAc,
                excelIndir,
                listeyeEkle: listeyeEkleYapilandan,
                ornekTest: ornekTestDoldur,
                tumListeyiTemizle,
                filtreSifirla: filtreleriSifirla,
                ozelSablonEkle,
                yedekYukleTetik: () => el('wp-jsonYukleInput')?.click(),
                trTemizle: turkceKarakterTemizle,
                smsKopyala
            })[eylemBtn.dataset.wpEylem]?.();
        });

        kap.addEventListener('change', (e) => {
            const t = e.target;
            if (t.id === 'wp-kanalSec') {
                localStorage.setItem('wp_kanal', t.value);
            } else if (t.id === 'wp-sablonSec') {
                sablonYukle();
            } else if (t.id === 'wp-sablonSec2') {
                sablon2Yukle();
            } else if (t.id === 'wp-ciftMesajModu') {
                ciftMesajDegisti();
            } else if (t.id === 'wp-linkEkleSec') {
                linkSecimdenEkle();
            } else if (t.id === 'wp-afisInput') {
                afisYukle(e);
            } else if (t.id === 'wp-csvDosyaInput') {
                csvDosyaOku(e);
            } else if (t.id === 'wp-jsonYukleInput') {
                yedektenGeriYukle(e);
            } else if (t.id === 'wp-filtreSinif' || t.id === 'wp-filtreDurum') {
                tabloyuCiz();
            } else if (t.id === 'wp-smsSec') {
                smsYukle();
            } else if (t.dataset.wpDurum) {
                durumDegistir(t.dataset.wpDurum, t.value);
            } else if (t.dataset.wpNot) {
                notDegistir(t.dataset.wpNot, t.value);
            }
        });

        kap.addEventListener('input', (e) => {
            const t = e.target;
            if (t.id === 'wp-mesajMetni' || t.id === 'wp-mesajMetni2') {
                onizlemeGuncelle();
            } else if (t.id === 'wp-genelNotlar') {
                genelNotKaydet();
            } else if (t.id === 'wp-aramaKutusu') {
                tabloyuCiz();
            } else if (t.id === 'wp-smsMetin') {
                smsSayacGuncelle();
            }
        });

        const dz = el('wp-csvDropzone');
        if (dz) {
            dz.addEventListener('dragover', (e) => { e.preventDefault(); dz.classList.add('dragover'); });
            dz.addEventListener('dragleave', () => dz.classList.remove('dragover'));
            dz.addEventListener('drop', (e) => {
                e.preventDefault();
                dz.classList.remove('dragover');
                const file = e.dataTransfer.files[0];
                if (file) {
                    const reader = new FileReader();
                    reader.onload = (ev) => metindenKisileriCoz(ev.target.result);
                    reader.readAsText(file, 'UTF-8');
                }
            });
        }
    }

    function kur(konteyner) {
        if (!konteyner) return;
        clearInterval(beklemeSayaci);
        seciliAfisBlob = null;
        mukerrerSayisi = 0;

        konteyner.innerHTML = govdeHtml();

        const k = localStorage.getItem('wp_kanal');
        if (k && el('wp-kanalSec')) el('wp-kanalSec').value = k;
        try { kisiler = JSON.parse(localStorage.getItem(LS_KISILER) || '[]'); } catch (_) { kisiler = []; }
        try { ozelSablonlar = JSON.parse(localStorage.getItem(LS_SABLONLAR) || '[]'); } catch (_) { ozelSablonlar = []; }
        const n = localStorage.getItem(LS_NOTLAR);
        if (n && el('wp-genelNotlar')) el('wp-genelNotlar').value = n;

        sablonSelectDoldur();
        onizlemeGuncelle();
        tabloyuCiz();

        if (!konteyner.dataset.wpBagli) {
            olaylariBagla(konteyner);
            konteyner.dataset.wpBagli = '1';
        }
        baslatildi = true;
    }

    function sifirla() {
        clearInterval(beklemeSayaci);
        tumModallariKapat();
        baslatildi = false;
    }

    window.KurumsalWpAraci = {
        kur,
        sifirla,
        tumModallariKapat,
        rozetGuncelle,
        hazirMi: () => baslatildi
    };
})();
