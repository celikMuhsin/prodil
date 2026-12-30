/* =====================================================================
   Kurumsal Hızlı WhatsApp & Arama Takip Paneli — Modüler JS (v3)
   - Doğrudan .xlsx (Masteröğretim) + CSV/TXT + metin yapıştırma desteği
   - Öğrenci (GSM) / Veli (Tel) ayrımı, akıllı şablon eşleştirme & ayrı takip
   - Eksik numara, aynı numara, kardeş ve YDT çapraz fırsat algılama
   - Oturum kontenjan & okul bazlı yoğunluk analizi + tek tık SMS numara kopyala
   ===================================================================== */
(() => {
    'use strict';

    // ==================== VARSAYILAN ŞABLONLAR ====================
    const VARSAYILAN_SABLONLAR = [
        {
            id: 'prodil_11_ogr_1',
            hedef: 'ogrenci',
            grup: 'PRODİL — 11. Sınıf Bursluluk (Çift Mesaj & Veli)',
            ad: 'PRODİL 11. Sınıf — 1. Mesaj (Kayıtlı Öğrenciye)',
            metin:
`Merhaba, PRODİL 11. Sınıflar YDT Bursluluk Sınavı (16 Ocak 2027 Cumartesi) kaydın tamamlandı! 🎉

Sınava katılan 11. sınıf öğrencilerimize özel 20 adet deneme sınavı ücretsiz hediyemiz! (Hediye denemelerin takvimi sınav sonrasında paylaşılacak olup, 20 ücretsiz deneme kaydını sınavın ardından kurumumuza şahsen başvurarak kolayca tamamlayabilirsin.)

Sınav günü tek başına kalma; hemen alttaki mesajı dil sınıfı grubuna veya YDT'ye hazırlanan 11. sınıf arkadaşlarına tek tıkla ilet, kontenjan dolmadan 20 ücretsiz denemeyi birlikte kapın 👇`
        },
        {
            id: 'prodil_11_ogr_2',
            hedef: 'ogrenci',
            grup: 'PRODİL — 11. Sınıf Bursluluk (Çift Mesaj & Veli)',
            ad: 'PRODİL 11. Sınıf — 2. Mesaj (Arkadaşına İletmesi İçin)',
            metin:
`Selam, PRODİL 16 Ocak 2027 Cumartesi günü 11. sınıflara YDT Bursluluk Sınavı yapıyor. Sınava giren tüm 11. sınıf öğrencilerine 20 tane deneme sınavı ücretsiz hediye ediyorlarmış! Ben başvurdum, kontenjan dolmadan sen de kayıt ol beraber girelim 👇
🔗 Ücretsiz Başvuru: https://www.masterogretim.com/Basvuru/4u49bhh6`
        },
        {
            id: 'prodil_11_veli',
            hedef: 'veli',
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
            hedef: 'ogrenci',
            grup: 'PRATİK HAFIZA — 11. Sınıf Bursluluk (Çift Mesaj & Veli)',
            ad: 'Pratik Hafıza 11. Sınıf — 1. Mesaj (Kayıtlı Öğrenciye)',
            metin:
`Merhaba, Sakarya Pratik Hafıza 11. Sınıflar Bursluluk Sınavı (16–17 Ocak 2027) kaydın tamamlandı! 🎉

Sınava katılan 11. sınıf öğrencilerimize Özdebir (TG), Bilgi Sarmal, Orijinal, Apotemi, 4K (3D Grubu), Limit ve Paraf gibi Türkiye'nin lider yayınlarından oluşan 20 adet kurumsal deneme sınavı ücretsiz hediyemiz! Sınavın ardından 20 ücretsiz deneme kaydını kurumumuza şahsen başvurarak kolayca tamamlayabilirsin. 📅 Hediye 11. Sınıf Deneme Takvimi: https://prodil.net/?takvim=11

Sınav günü tek başına kalma; hemen alttaki mesajı 11. sınıftaki arkadaşlarına veya sınıf grubuna tek tıkla ilet, kontenjan dolmadan onlar da 20 ücretsiz deneme fırsatını yakalasın 👇`
        },
        {
            id: 'ph_11_ogr_2',
            hedef: 'ogrenci',
            grup: 'PRATİK HAFIZA — 11. Sınıf Bursluluk (Çift Mesaj & Veli)',
            ad: 'Pratik Hafıza 11. Sınıf — 2. Mesaj (Arkadaşına İletmesi İçin)',
            metin:
`Selam, Sakarya Pratik Hafıza 16–17 Ocak 2027'de 11. sınıflara özel bursluluk sınavı yapıyor. Sınava giren tüm 11'lere Özdebir, Bilgi Sarmal, Orijinal, Apotemi, Limit, Paraf gibi yayınlardan 20 tane kurumsal deneme sınavı ücretsiz hediye ediyorlarmış! Ben başvurdum, kontenjan dolmadan sen de kayıt ol beraber girelim 👇
📅 20 Deneme Takvimi: https://prodil.net/?takvim=11 🔗 Ücretsiz Başvuru: https://www.masterogretim.com/Basvuru/4u49bhh6`
        },
        {
            id: 'ph_11_veli',
            hedef: 'veli',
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
            id: 'sinav_hatirlatma_ogr',
            hedef: 'ogrenci',
            grup: 'Sınav Günü Hatırlatma (Kişiye Özel Otomatik)',
            ad: 'Öğrenciye — Sınav Saati & Salon Hatırlatma',
            metin:
`Merhaba {OGRENCI}, {OTURUM} sınavın yaklaşıyor! 📚

⏰ Sınav Saati: {SAAT}
🏫 Salon: {SALON}
📍 Adres: Semerciler Mh. Çınar Sk. No:6 Adapazarı / Sakarya
🗺️ Konum: https://www.google.com/maps/search/?api=1&query=Semerciler+Mh.+Çınar+Sk.+No:6+Adapazarı+Sakarya

Sınavdan en az 15 dakika önce kurumumuzda olmanı rica eder, başarılar dileriz!`
        },
        {
            id: 'sinav_hatirlatma_veli',
            hedef: 'veli',
            grup: 'Sınav Günü Hatırlatma (Kişiye Özel Otomatik)',
            ad: 'Veliye — Sınav Saati & Salon Hatırlatma',
            metin:
`Sayın {VELI}, öğrencimiz {OGRENCI}'in {OTURUM} oturumu hatırlatmasıdır.

⏰ Sınav Saati: {SAAT}
🏫 Salon: {SALON}
📍 Adres: Semerciler Mh. Çınar Sk. No:6 Adapazarı / Sakarya
🗺️ Konum: https://www.google.com/maps/search/?api=1&query=Semerciler+Mh.+Çınar+Sk.+No:6+Adapazarı+Sakarya

Öğrencimizin sınav saatinden 15 dakika önce kurumumuzda hazır bulunmasını rica eder, başarılar dileriz.`
        },
        {
            id: 'ph_bursluluk',
            hedef: 'veli',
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
            hedef: 'veli',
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
            hedef: 'veli',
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
    const LS_OTURUMLAR = 'wp_kurumsal_oturumlar_v2';
    const LS_KUNYE = 'wp_kurumsal_liste_kunye_v2';

    let kisiler = [];
    let ozelSablonlar = [];
    let oturumOzeti = [];
    let listeKunye = null; // { kaynak, tarih, isoGun }
    let oturumdaYuklendi = false;
    let hedefTip = 'ogrenci'; // 'ogrenci' | 'veli'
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

    function trBasHarf(metin) {
        const temiz = String(metin || '').trim().replace(/\s+/g, ' ');
        if (!temiz) return '';
        return temiz.split(' ').map((k) => {
            if (!k) return '';
            return k[0].toLocaleUpperCase('tr-TR') + k.slice(1).toLocaleLowerCase('tr-TR');
        }).join(' ');
    }

    function toastGoster(msg) {
        const t = el('wp-toast');
        if (!t) return;
        t.textContent = msg;
        t.classList.add('show');
        clearTimeout(t._timer);
        t._timer = setTimeout(() => t.classList.remove('show'), 2800);
    }

    function simdiStr() {
        const d = new Date();
        return d.toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit' }) + ' ' +
            d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
    }

    function bugunIso() {
        return new Date().toISOString().slice(0, 10);
    }

    function kunyeGuncelle(kaynakAdi) {
        const d = new Date();
        listeKunye = {
            kaynak: kaynakAdi || 'Manuel Liste',
            tarih: d.toLocaleDateString('tr-TR') + ' ' + d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
            isoGun: bugunIso()
        };
        oturumdaYuklendi = true;
        localStorage.setItem(LS_KUNYE, JSON.stringify(listeKunye));
    }

    function telefonTemizle(raw) {
        let digits = String(raw || '').replace(/\D/g, '');
        if (!digits) return '';
        if (digits.startsWith('0090')) digits = digits.slice(2);
        if (digits.startsWith('0') && digits.length === 11) digits = '9' + digits;
        if (digits.startsWith('5') && digits.length === 10) digits = '90' + digits;
        return digits;
    }

    function telefonGecerliMi(temizTel) {
        return /^905\d{9}$/.test(String(temizTel || ''));
    }

    function telefonGosterim(temizTel, hamTel) {
        const d = String(temizTel || '');
        if (/^905\d{9}$/.test(d)) {
            return `0${d.slice(2, 5)} ${d.slice(5, 8)} ${d.slice(8, 10)} ${d.slice(10, 12)}`;
        }
        return String(hamTel || d || '');
    }

    function sinifAlgila(metin) {
        const m = String(metin || '').toLocaleLowerCase('tr-TR');
        if (/(?<!\d)11(?:\s*\.?\s*(?:s[ıi]?n[ıi]?f?|snf)|\.?(?=\s|,|;|\t|$))/.test(m)) return '11';
        if (/(?<!\d)10(?:\s*\.?\s*(?:s[ıi]?n[ıi]?f?|snf)|\.?(?=\s|,|;|\t|$))/.test(m)) return '10';
        if (/(?<!\d)12(?:\s*\.?\s*(?:s[ıi]?n[ıi]?f?|snf)|\.?(?=\s|,|;|\t|$))|mezun/.test(m)) return '12';
        if (/(?<!\d)9(?:\s*\.?\s*(?:s[ıi]?n[ıi]?f?|snf)|\.?(?=\s|,|;|\t|$))/.test(m)) return '9';
        return 'belirsiz';
    }

    function alanNorm(ham) {
        const m = String(ham || '').trim().toLocaleLowerCase('tr-TR');
        if (!m) return '';
        if (m.includes('dil') || m.includes('ydt')) return 'Yabancı Dil';
        if (m.includes('sayısal') || m.includes('sayisal')) return 'Sayısal';
        if (m.includes('eşit') || m.includes('esit')) return 'Eşit Ağırlık';
        if (m.includes('sözel') || m.includes('sozel')) return 'Sözel';
        if (m.includes('temel yeterlilik') || m === 'tyt') return 'TYT';
        return trBasHarf(ham);
    }

    function kurumAlgila(oturum) {
        const m = String(oturum || '').toLocaleLowerCase('tr-TR');
        if (m.includes('prodil') || m.includes('prodİl') || m.includes('ydt')) return 'PRODİL';
        if (m) return 'Pratik Hafıza';
        return '';
    }

    // ==================== YERLEŞİK SIFIR-BAĞIMLILIK .XLSX OKUYUCU ====================
    async function zipDosyalariniAc(arrayBuffer) {
        const bytes = new Uint8Array(arrayBuffer);
        const view = new DataView(arrayBuffer);
        // End of Central Directory (0x06054b50) sondan geriye ara
        let eocd = -1;
        for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65558); i--) {
            if (view.getUint32(i, true) === 0x06054b50) {
                eocd = i;
                break;
            }
        }
        if (eocd === -1) throw new Error('Geçerli bir Excel (.xlsx) arşivi değil.');

        const cdSize = view.getUint32(eocd + 12, true);
        const cdOffset = view.getUint32(eocd + 16, true);
        const dec = new TextDecoder('utf-8');
        const dosyalar = {};

        let pos = cdOffset;
        const son = cdOffset + cdSize;
        while (pos < son) {
            if (view.getUint32(pos, true) !== 0x02014b50) break;
            const method = view.getUint16(pos + 10, true);
            const compSize = view.getUint32(pos + 20, true);
            const nameLen = view.getUint16(pos + 28, true);
            const extraLen = view.getUint16(pos + 30, true);
            const commentLen = view.getUint16(pos + 32, true);
            const localHeaderOffset = view.getUint32(pos + 42, true);
            const name = dec.decode(bytes.subarray(pos + 46, pos + 46 + nameLen));
            pos += 46 + nameLen + extraLen + commentLen;

            if (!name.endsWith('.xml') && !name.endsWith('.rels')) continue;
            const lhNameLen = view.getUint16(localHeaderOffset + 26, true);
            const lhExtraLen = view.getUint16(localHeaderOffset + 28, true);
            const dataStart = localHeaderOffset + 30 + lhNameLen + lhExtraLen;
            const compressed = bytes.subarray(dataStart, dataStart + compSize);

            if (method === 0) {
                dosyalar[name] = dec.decode(compressed);
            } else if (method === 8) {
                const ds = new DecompressionStream('deflate-raw');
                const writer = ds.writable.getWriter();
                writer.write(compressed);
                writer.close();
                const outBuf = await new Response(ds.readable).arrayBuffer();
                dosyalar[name] = dec.decode(outBuf);
            }
        }
        return dosyalar;
    }

    function sutunHarfiniIndekseCevir(ref) {
        const m = String(ref || '').match(/^([A-Z]+)/i);
        if (!m) return 0;
        const letters = m[1].toUpperCase();
        let idx = 0;
        for (let i = 0; i < letters.length; i++) {
            idx = idx * 26 + (letters.charCodeAt(i) - 64);
        }
        return idx - 1;
    }

    function xmlTags(node, localName) {
        return node.getElementsByTagNameNS('*', localName);
    }

    function xmlSayfaSatirlariniCoz(xmlText, sharedStrings) {
        const parser = new DOMParser();
        const doc = parser.parseFromString(xmlText, 'application/xml');
        const rows = [];
        const rowNodes = xmlTags(doc, 'row');
        for (let r = 0; r < rowNodes.length; r++) {
            const cells = xmlTags(rowNodes[r], 'c');
            const satir = [];
            for (let c = 0; c < cells.length; c++) {
                const cell = cells[c];
                const colIdx = sutunHarfiniIndekseCevir(cell.getAttribute('r'));
                const t = cell.getAttribute('t');
                let val = '';
                if (t === 's') {
                    const vNode = xmlTags(cell, 'v')[0];
                    const si = vNode ? parseInt(vNode.textContent, 10) : -1;
                    val = sharedStrings[si] ?? '';
                } else if (t === 'inlineStr') {
                    const tNodes = xmlTags(cell, 't');
                    for (let k = 0; k < tNodes.length; k++) val += tNodes[k].textContent || '';
                } else {
                    const vNode = xmlTags(cell, 'v')[0];
                    val = vNode ? (vNode.textContent || '') : '';
                }
                satir[colIdx] = String(val).trim();
            }
            if (satir.some((x) => x !== undefined && x !== '')) {
                rows.push(satir);
            }
        }
        return rows;
    }

    async function xlsxOku(arrayBuffer) {
        const files = await zipDosyalariniAc(arrayBuffer);
        const parser = new DOMParser();

        // Shared Strings
        const sharedStrings = [];
        if (files['xl/sharedStrings.xml']) {
            const ssDoc = parser.parseFromString(files['xl/sharedStrings.xml'], 'application/xml');
            const siNodes = xmlTags(ssDoc, 'si');
            for (let i = 0; i < siNodes.length; i++) {
                const tNodes = xmlTags(siNodes[i], 't');
                let txt = '';
                for (let j = 0; j < tNodes.length; j++) txt += tNodes[j].textContent || '';
                sharedStrings.push(txt);
            }
        }

        // Workbook + Rels -> sayfa adlarını XML yollarıyla eşleştir
        const relMap = {};
        if (files['xl/_rels/workbook.xml.rels']) {
            const relDoc = parser.parseFromString(files['xl/_rels/workbook.xml.rels'], 'application/xml');
            const rels = xmlTags(relDoc, 'Relationship');
            for (let i = 0; i < rels.length; i++) {
                const id = rels[i].getAttribute('Id');
                let target = rels[i].getAttribute('Target') || '';
                target = target.replace(/^\/+/, '');
                if (!target.startsWith('xl/')) target = 'xl/' + target;
                relMap[id] = target;
            }
        }

        const sayfalar = {};
        if (files['xl/workbook.xml']) {
            const wbDoc = parser.parseFromString(files['xl/workbook.xml'], 'application/xml');
            const sheets = xmlTags(wbDoc, 'sheet');
            for (let i = 0; i < sheets.length; i++) {
                const name = sheets[i].getAttribute('name') || `Sheet${i + 1}`;
                const rId = sheets[i].getAttribute('r:id') || sheets[i].getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id') || sheets[i].getAttribute('id');
                const path = relMap[rId] || `xl/worksheets/sheet${i + 1}.xml`;
                if (files[path]) {
                    sayfalar[name] = xmlSayfaSatirlariniCoz(files[path], sharedStrings);
                }
            }
        } else if (files['xl/worksheets/sheet1.xml']) {
            sayfalar.Sheet1 = xmlSayfaSatirlariniCoz(files['xl/worksheets/sheet1.xml'], sharedStrings);
        }

        return sayfalar;
    }

    function baslikIndeksBul(basliklar, arananlar, haricler = []) {
        const norm = basliklar.map((h) => String(h || '').trim().toLocaleLowerCase('tr-TR'));
        const uygunMu = (h) => h && !haricler.some((x) => h.includes(x));
        for (const a of arananlar) {
            const idx = norm.findIndex((h) => uygunMu(h) && h === a);
            if (idx !== -1) return idx;
        }
        for (const a of arananlar) {
            const idx = norm.findIndex((h) => uygunMu(h) && h.includes(a));
            if (idx !== -1) return idx;
        }
        return -1;
    }

    function tabloSatirlariniIceAktar(rows, dosyaAdi, sinifSayfasiRows) {
        if (kisiler.length > 0) {
            const yerineYukle = confirm(
                `Tabloda zaten ${kisiler.length} kayıt var.\n\n` +
                `• TAMAM: Eski listeyi silip yerine SADECE bu yeni dosyayı (${dosyaAdi || 'Excel'}) yükle\n` +
                `• İPTAL: Eski listenin üzerine ekle (mükerrerleri atla)`
            );
            if (yerineYukle) {
                kisiler = [];
                oturumOzeti = [];
                mukerrerSayisi = 0;
            }
        }

        // 1) Siniflar (Oturum / Kontenjan) sayfası varsa oku
        if (Array.isArray(sinifSayfasiRows) && sinifSayfasiRows.length > 1) {
            const sh = sinifSayfasiRows[0];
            const siOturum = baslikIndeksBul(sh, ['oturum adı', 'oturum adi', 'oturum']);
            const siTarih = baslikIndeksBul(sh, ['tarih']);
            const siSaat = baslikIndeksBul(sh, ['saat']);
            const siSalon = baslikIndeksBul(sh, ['sınıf', 'sinif', 'salon']);
            const siKont = baslikIndeksBul(sh, ['kontenjan']);
            const siDolu = baslikIndeksBul(sh, ['dolu']);
            const siBos = baslikIndeksBul(sh, ['boş', 'bos']);
            oturumOzeti = sinifSayfasiRows.slice(1).map((r) => ({
                oturum: r[siOturum] || '',
                kurum: kurumAlgila(r[siOturum] || ''),
                tarih: r[siTarih] || '',
                saat: r[siSaat] || '',
                salon: r[siSalon] || '',
                kontenjan: parseInt(r[siKont], 10) || 0,
                dolu: parseInt(r[siDolu], 10) || 0,
                bos: parseInt(r[siBos], 10) || 0
            })).filter((o) => o.oturum);
            localStorage.setItem(LS_OTURUMLAR, JSON.stringify(oturumOzeti));
        }

        if (!rows || !rows.length) {
            toastGoster('Dosyada öğrenci kaydı bulunamadı.');
            return;
        }

        // Evrensel başlık algılama (sütun sırasından %100 bağımsız!)
        const h = rows[0];
        const iOturum = baslikIndeksBul(h, ['oturum adı', 'oturum adi', 'oturum']);
        const iKurum = baslikIndeksBul(h, ['kurum', 'marka']);
        const iSaat = baslikIndeksBul(h, ['saat']);
        const iSalon = baslikIndeksBul(h, ['salon', 'derslik']);
        const iSinifSutun = baslikIndeksBul(h, ['sınav türü', 'sinav turu', 'sınıf düzeyi', 'sınıf', 'sinif', 'düzey', 'sinav']);
        const iAd = baslikIndeksBul(h, ['öğrenci adı soyadı', 'ogrenci adi soyadi', 'öğrenci adı', 'ogrenci adi', 'ad soyad', 'full_name', 'full name', 'adı', 'adi', 'öğrenci', 'ogrenci', 'isim', 'ad'], ['veli', 'okul', 'oturum', 'soyad']);
        const iSoyad = baslikIndeksBul(h, ['soyadı', 'soyadi', 'soyad', 'last_name', 'last name'], ['veli']);
        const iGsm = baslikIndeksBul(h, ['öğrenci gsm', 'ogrenci gsm', 'öğrenci tel', 'ogrenci tel', 'gsm', 'cep telefonu', 'cep tel', 'phone_number', 'phone', 'telefon', 'tel', 'numara', 'cep'], ['veli']);
        const iAlan = baslikIndeksBul(h, ['alan', 'bölüm', 'bolum']);
        const iOkul = baslikIndeksBul(h, ['okul adı', 'okul adi', 'okul', 'lise']);
        const iVeliAd = baslikIndeksBul(h, ['veli adı soyadı', 'veli adi soyadi', 'veli adı', 'veli adi', 'veli isim', 'veli'], ['tel', 'gsm', 'posta', 'mail', 'numara']);
        const iVeliTel = baslikIndeksBul(h, ['veli telefon', 'veli tel', 'veli gsm', 'veli cep', 'veli numara', 'anne tel', 'baba tel']);

        // Masteröğretim'de "Sınıf" sütunu salon no (101, 202), "Sınav Türü" sınıf düzeyi (11. SINIF) taşır
        const iMasterSinif = baslikIndeksBul(h, ['sınıf', 'sinif']);
        const iSinavTuru = baslikIndeksBul(h, ['sınav türü', 'sinav turu']);
        const gercekSalonIdx = iSalon >= 0 ? iSalon : (iSinavTuru >= 0 && iMasterSinif >= 0 ? iMasterSinif : -1);
        const gercekSinifIdx = iSinavTuru >= 0 ? iSinavTuru : iSinifSutun;

        // Eğer 1. satırda hiçbir telefon/isim başlığı tanınmadıysa (başlıksız düz Excel!), satırları akıllı metin çözücüye aktar
        if (iGsm === -1 && iVeliTel === -1 && iAd === -1) {
            const duzMetin = rows.map((r) => r.filter(Boolean).join(', ')).join('\n');
            metindenKisileriCoz(duzMetin, dosyaAdi || 'Excel Dosyası');
            return;
        }

        const mevcutAnahtarlar = new Set(kisiler.map((k) => `${(k.ad || '').toLowerCase()}|${k.tel}|${k.veliTel || ''}|${k.oturum || ''}`));
        let eklenen = 0;
        let tekrar = 0;
        let eksikNoSay = 0;

        rows.slice(1).forEach((r, idx) => {
            const oturum = iOturum >= 0 ? (r[iOturum] || '') : '';
            const kurumHam = iKurum >= 0 ? (r[iKurum] || '') : '';
            const saat = iSaat >= 0 ? (r[iSaat] || '') : '';
            const salon = gercekSalonIdx >= 0 ? (r[gercekSalonIdx] || '') : '';
            const sinifHam = gercekSinifIdx >= 0 ? (r[gercekSinifIdx] || '') : '';
            const adHam = iAd >= 0 ? (r[iAd] || '') : '';
            const soyadHam = (iSoyad >= 0 && iSoyad !== iAd) ? (r[iSoyad] || '') : '';
            const tamAd = trBasHarf(`${adHam} ${soyadHam}`);

            const hamGsm = iGsm >= 0 ? (r[iGsm] || '') : '';
            const tel = telefonTemizle(hamGsm);
            const hamVeliTel = iVeliTel >= 0 ? (r[iVeliTel] || '') : '';
            const veliTel = telefonTemizle(hamVeliTel);

            if (!tamAd && !tel && !veliTel) return;

            const anahtar = `${tamAd.toLowerCase()}|${tel}|${veliTel}|${oturum}`;
            if (mevcutAnahtarlar.has(anahtar)) {
                tekrar++;
                return;
            }
            mevcutAnahtarlar.add(anahtar);

            const telGecerli = telefonGecerliMi(tel);
            const veliTelGecerli = telefonGecerliMi(veliTel);
            if ((hamGsm && !telGecerli) || (hamVeliTel && !veliTelGecerli)) eksikNoSay++;

            const sinif = sinifAlgila(sinifHam || oturum);
            const kurum = kurumAlgila(kurumHam || oturum);
            const alan = alanNorm(iAlan >= 0 ? r[iAlan] : '');
            const okul = trBasHarf(iOkul >= 0 ? r[iOkul] : '');
            const veliAd = trBasHarf(iVeliAd >= 0 ? r[iVeliAd] : '');

            kisiler.push({
                id: 'k_' + Date.now() + '_' + idx,
                ad: tamAd,
                tel,
                hamTel: hamGsm,
                veliAd,
                veliTel,
                hamVeliTel,
                kurum,
                sinif,
                alan,
                okul,
                oturum,
                saat,
                salon,
                m1: false,
                m2: false,
                vm1: false,
                durum: 'Bekliyor',
                not: '',
                sonIslem: ''
            });
            eklenen++;
        });

        mukerrerSayisi += tekrar;
        if (eklenen > 0) kunyeGuncelle(dosyaAdi || 'Excel (.xlsx)');
        veriyiKaydet();
        tabloyuCiz();
        let bilgi = `Dosyadan ${eklenen} kişi eklendi`;
        if (tekrar) bilgi += ` (${tekrar} mükerrer atlandı)`;
        if (eksikNoSay) bilgi += ` • ⚠ ${eksikNoSay} eksik/hatalı tel`;
        toastGoster(bilgi);
    }

    function excelSatirlariniIceAktar(sayfalar, dosyaAdi) {
        const sinifSayfaAdi = Object.keys(sayfalar).find((k) => k.toLocaleLowerCase('tr-TR').includes('sinif'));
        const ogrSayfaAdi = Object.keys(sayfalar).find((k) => k.toLocaleLowerCase('tr-TR').includes('ogrenci')) || Object.keys(sayfalar)[0];
        tabloSatirlariniIceAktar(sayfalar[ogrSayfaAdi] || [], dosyaAdi, sinifSayfaAdi ? sayfalar[sinifSayfaAdi] : null);
    }

    function csvMetniniSatirlaraBol(metin) {
        const temiz = String(metin || '').replace(/^\uFEFF/, '');
        const satirlar = temiz.split(/\r?\n/).filter((s) => s.trim());
        if (!satirlar.length) return [];
        const ilk = satirlar[0];
        const ayrac = (ilk.match(/;/g) || []).length >= (ilk.match(/,/g) || []).length
            ? ((ilk.match(/;/g) || []).length > 0 ? ';' : ((ilk.match(/\t/g) || []).length > 0 ? '\t' : ','))
            : ',';
        return satirlar.map((satir) => {
            const hucreler = [];
            let cur = '';
            let tirnak = false;
            for (let i = 0; i < satir.length; i++) {
                const ch = satir[i];
                if (ch === '"') {
                    if (tirnak && satir[i + 1] === '"') { cur += '"'; i++; }
                    else tirnak = !tirnak;
                } else if (ch === ayrac && !tirnak) {
                    hucreler.push(cur.trim());
                    cur = '';
                } else {
                    cur += ch;
                }
            }
            hucreler.push(cur.trim());
            return hucreler;
        });
    }

    function ornekSablonIndir() {
        const baslik = ['Öğrenci Adı Soyadı', 'Öğrenci GSM', 'Veli Adı Soyadı', 'Veli Telefon', 'Sınıf', 'Kurum', 'Alan', 'Okul Adı'];
        const ornekler = [
            ['Ayşe Yılmaz', '05001112233', 'Fatma Yılmaz', '05009998877', '11. Sınıf', 'PRODİL', 'Yabancı Dil', 'Atatürk Anadolu Lisesi'],
            ['Ali Demir', '05004445566', 'Mehmet Demir', '05003332211', '10. Sınıf', 'Pratik Hafıza', 'Sayısal', 'Sakarya Anadolu Lisesi']
        ];
        const esc = (v) => `"${String(v || '').replace(/"/g, '""')}"`;
        const icerik = '\uFEFF' + [baslik, ...ornekler].map((r) => r.map(esc).join(';')).join('\r\n');
        dosyaIndir(icerik, 'Ornek_WhatsApp_Liste_Sablonu.csv', 'text/csv;charset=utf-8');
        toastGoster('Örnek şablon indirildi! Excel ile açıp doldurduktan sonra buraya sürükleyebilirsiniz.');
    }

    // ==================== YARDIMCI & GÖSTERİM ====================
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

    function hedefTipAyarla(yeniHedef) {
        hedefTip = yeniHedef === 'veli' ? 'veli' : 'ogrenci';
        document.querySelectorAll('[data-wp-hedef]').forEach((b) => {
            b.classList.toggle('active', b.dataset.wpHedef === hedefTip);
        });
        const kopyaBtn = el('wp-numaraKopyalaBtn');
        if (kopyaBtn) {
            kopyaBtn.textContent = hedefTip === 'veli' ? '📋 Veli Numaralarını Kopyala (SMS)' : '📋 Öğrenci Numaralarını Kopyala (SMS)';
        }
        const metinBtn = el('wp-metindenEkleBtn');
        if (metinBtn) {
            metinBtn.textContent = hedefTip === 'veli' ? 'Metinden Ekle (Veli Olarak)' : 'Metinden Ekle (Öğrenci Olarak)';
        }
        tabloyuCiz();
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

        // Şablonun önerilen alıcı tipine otomatik geç
        if (bulunan?.hedef) {
            hedefTipAyarla(bulunan.hedef);
        }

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
        toastGoster('Bağlantı / değişken mesaja eklendi.');
    }

    function metniKopyala() {
        const txt = el('wp-mesajMetni').value.trim();
        if (!txt) { alert('Kopyalanacak mesaj yok.'); return; }
        navigator.clipboard.writeText(txt).then(() => toastGoster('Mesaj metni kopyalandı!'));
    }

    function modalAc(id) {
        if (id === 'wp-analizModal') analizModaliniDoldur();
        const m = el(id);
        if (m) m.classList.add('open');
    }

    function modalKapat(id) {
        const m = el(id);
        if (m) m.classList.remove('open');
    }

    function tumModallariKapat() {
        let acikVardi = false;
        ['wp-ipucuModal', 'wp-smsModal', 'wp-rehberModal', 'wp-analizModal', 'wp-formatModal'].forEach((id) => {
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
    function mesajHazirla(kisiVeyaAd, ozelMetin, hedef) {
        const ham = (ozelMetin !== undefined) ? ozelMetin : el('wp-mesajMetni').value;
        const k = (typeof kisiVeyaAd === 'object' && kisiVeyaAd) ? kisiVeyaAd : { ad: String(kisiVeyaAd || '') };
        const aktif = hedef || hedefTip;
        const ogrAd = (k.ad || '').trim();
        const veliAd = (k.veliAd || '').trim();
        const hitap = aktif === 'veli' ? (veliAd || ogrAd || 'efendim') : (ogrAd || 'efendim');

        return ham
            .replace(/\{HITAP\}/g, hitap)
            .replace(/\{AD\}/g, hitap)
            .replace(/\{OGRENCI\}/g, ogrAd || 'öğrencimiz')
            .replace(/\{VELI\}/g, veliAd || 'Velimiz')
            .replace(/\{SAAT\}/g, k.saat || '—')
            .replace(/\{SALON\}/g, k.salon || '—')
            .replace(/\{OTURUM\}/g, k.oturum || 'Bursluluk Sınavı')
            .replace(/\{OKUL\}/g, k.okul || '');
    }

    function waAc(tel, kisiVeyaAd, ozelMetin, hedef) {
        const ham = (ozelMetin !== undefined) ? ozelMetin : el('wp-mesajMetni').value;
        if (!ham.trim()) {
            alert('Önce yukarıdan bir şablon seçin veya mesajınızı yazın.');
            return false;
        }
        const num = telefonTemizle(tel);
        if (!telefonGecerliMi(num)) {
            alert('Geçerli bir cep telefonu numarası bulunamadı (ör. 05XX XXX XX XX). Eksik haneli numara olabilir.');
            return false;
        }
        const metin = encodeURIComponent(mesajHazirla(kisiVeyaAd, ham, hedef));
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
        const ad = trBasHarf(el('wp-tekAd').value.trim());
        const hamTel = el('wp-tekTel').value.trim();
        const tel = telefonTemizle(hamTel);
        if (!telefonGecerliMi(tel)) { alert('Geçerli bir telefon numarası girin.'); return; }
        if (kisiler.some((k) => k.tel === tel || k.veliTel === tel)) {
            toastGoster('Bu numara zaten listede var!');
            return;
        }
        kisiler.unshift({
            id: 'k_' + Date.now(),
            ad,
            tel: hedefTip === 'ogrenci' ? tel : '',
            hamTel: hedefTip === 'ogrenci' ? hamTel : '',
            veliAd: hedefTip === 'veli' ? ad : '',
            veliTel: hedefTip === 'veli' ? tel : '',
            hamVeliTel: hedefTip === 'veli' ? hamTel : '',
            kurum: '',
            sinif: 'belirsiz',
            alan: '',
            okul: '',
            oturum: '',
            saat: '',
            salon: '',
            m1: false,
            m2: false,
            vm1: false,
            durum: 'Bekliyor',
            not: '',
            sonIslem: simdiStr()
        });
        veriyiKaydet();
        tabloyuCiz();
        tekliTemizle();
        toastGoster('Kişi takip listesine eklendi.');
    }

    // ==================== TOPLU LİSTE, CSV & XLSX ====================
    function metindenKisileriCoz(hamMetin, kaynakAdi) {
        const satirlar = hamMetin.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
        let eklenen = 0;
        let tekrar = 0;
        const hataliSatirlar = [];
        const mevcutTeller = new Set(kisiler.flatMap((k) => [k.tel, k.veliTel]).filter(Boolean));

        satirlar.forEach((satir, idx) => {
            // Virgül olmasa da boşluk/tire/parantezle ayrılmış tüm 10-12 haneli TR cep numaralarını yakala
            const eslesmeler = satir.match(/(?<!\d)(?:\+?90|0)?[\s\-()]*5\d{2}[\s\-()]*\d{3}[\s\-()]*\d{2}[\s\-()]*\d{2}(?!\d)/g) || [];
            // Ayrıca 7-13 haneli olup eksik/fazla basılmış sayı gruplarını da yakala (kullanıcı 1 hane eksik yazdıysa fark edilsin!)
            const tumSayiGruplari = satir.match(/(?<!\d)(?:\+?90|0)?[\s\-()]*5[\d\s\-()]{6,14}\d(?!\d)/g) || [];

            const gecerliNolar = [];
            eslesmeler.forEach((ham) => {
                const temiz = telefonTemizle(ham);
                if (telefonGecerliMi(temiz) && !gecerliNolar.some((x) => x.temiz === temiz)) {
                    gecerliNolar.push({ ham: ham.trim(), temiz });
                }
            });

            // Satırda hiç geçerli numara yoksa VEYA 2. numara eksik haneli yazılmışsa satırı hatalı say ve silme!
            const bozukNoVar = tumSayiGruplari.some((g) => {
                const d = g.replace(/\D/g, '');
                if (d.length < 7) return false;
                return !telefonGecerliMi(telefonTemizle(g));
            });

            if (!gecerliNolar.length || bozukNoVar) {
                hataliSatirlar.push({
                    satir,
                    neden: bozukNoVar
                        ? 'Eksik veya hatalı haneli telefon numarası (05XX XXX XX XX şeklinde 11 hane olmalı)'
                        : 'Geçerli cep telefonu numarası bulunamadı (05XX XXX XX XX)'
                });
                return;
            }

            let tel = '';
            let hamTel = '';
            let veliTel = '';
            let hamVeliTel = '';

            if (gecerliNolar.length >= 2) {
                tel = gecerliNolar[0].temiz;
                hamTel = gecerliNolar[0].ham;
                veliTel = gecerliNolar[1].temiz;
                hamVeliTel = gecerliNolar[1].ham;
            } else {
                const veliMi = /\bveli\b/i.test(satir) || hedefTip === 'veli';
                if (veliMi) {
                    veliTel = gecerliNolar[0].temiz;
                    hamVeliTel = gecerliNolar[0].ham;
                } else {
                    tel = gecerliNolar[0].temiz;
                    hamTel = gecerliNolar[0].ham;
                }
            }

            const kontrolNo = tel || veliTel;
            if (mevcutTeller.has(kontrolNo)) {
                tekrar++;
                return;
            }
            if (tel) mevcutTeller.add(tel);
            if (veliTel) mevcutTeller.add(veliTel);

            let temizSatir = satir;
            eslesmeler.forEach((ham) => { temizSatir = temizSatir.replace(ham, ' '); });
            const sinif = sinifAlgila(temizSatir);
            const ad = trBasHarf(temizSatir
                .replace(/p:\+?\d+/gi, '')
                .replace(/(?<!\d)(9|10|11|12)\s*\.?\s*(?:s[ıi]?n[ıi]?f\.?|snf\.?)/gi, ' ')
                .replace(/(?<!\d)(9|10|11|12)\.?(?=\s|,|;|\t|$)/g, ' ')
                .replace(/\bmezun\b/gi, ' ')
                .replace(/\bveli\s*:?/gi, '')
                .replace(/[,\t;|"]+/g, ' ')
                .replace(/\s+/g, ' ')
                .trim());

            kisiler.push({
                id: 'k_' + Date.now() + '_' + idx,
                ad: tel ? ad : (ad || ''),
                tel,
                hamTel,
                veliAd: (!tel && veliTel) ? ad : '',
                veliTel,
                hamVeliTel,
                kurum: kurumAlgila(satir),
                sinif,
                alan: '',
                okul: '',
                oturum: '',
                saat: '',
                salon: '',
                m1: false,
                m2: false,
                vm1: false,
                durum: 'Bekliyor',
                not: '',
                sonIslem: ''
            });
            eklenen++;
        });

        mukerrerSayisi += tekrar;
        if (eklenen > 0) kunyeGuncelle(kaynakAdi || 'Elle / Metin Girişi');
        veriyiKaydet();
        tabloyuCiz();

        if (eklenen > 0 || tekrar > 0) {
            let msg = `${eklenen} kişi eklendi`;
            if (tekrar) msg += ` (${tekrar} mükerrer atlandı)`;
            if (hataliSatirlar.length) msg += ` • ⚠ ${hataliSatirlar.length} satır hatalı`;
            toastGoster(msg);
        }
        return { eklenen, tekrar, hataliSatirlar };
    }

    function listeyeEkleYapilandan() {
        const box = el('wp-topluVeri');
        const hataAlani = el('wp-topluHata');
        const txt = box.value.trim();
        if (!txt) {
            if (hataAlani) {
                hataAlani.textContent = '⚠️ Önce kutuya en az bir telefon numarası yazın veya yapıştırın.';
                hataAlani.style.display = 'block';
            }
            box.classList.add('hata-kenar');
            box.focus();
            return;
        }
        const sonuc = metindenKisileriCoz(txt, 'Elle / Metin Girişi');
        if (sonuc.hataliSatirlar.length > 0) {
            // Hatalı satırları silme — sadece hatalıları kutuda bırak ki kullanıcı tekrar yazmasın!
            box.value = sonuc.hataliSatirlar.map((h) => h.satir).join('\n');
            box.classList.add('hata-kenar');
            box.focus();
            if (hataAlani) {
                const baslik = sonuc.eklenen > 0
                    ? `✓ ${sonuc.eklenen} kişi eklendi, ancak ${sonuc.hataliSatirlar.length} satır eklenemedi (düzeltmeniz için kutuda bırakıldı):`
                    : `⚠️ ${sonuc.hataliSatirlar.length} satır eklenemedi (silinmedi, kutuda düzeltip tekrar basın):`;
                hataAlani.innerHTML = `${baslik}<br>• ${htmlEscape(sonuc.hataliSatirlar[0].neden)}`;
                hataAlani.style.display = 'block';
            }
            toastGoster(`⚠️ ${sonuc.hataliSatirlar.length} satırda eksik/hatalı numara var — kutuda bırakıldı.`);
        } else {
            box.value = '';
            box.classList.remove('hata-kenar');
            if (hataAlani) hataAlani.style.display = 'none';
        }
    }

    async function dosyaIsle(file) {
        if (!file) return;
        const ad = (file.name || '').toLowerCase();
        if (ad.endsWith('.xlsx')) {
            try {
                const buf = await file.arrayBuffer();
                const sayfalar = await xlsxOku(buf);
                excelSatirlariniIceAktar(sayfalar, file.name);
            } catch (err) {
                alert('Excel (.xlsx) dosyası okunamadı: ' + (err?.message || 'Bilinmeyen hata'));
            }
        } else if (ad.endsWith('.csv')) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const rows = csvMetniniSatirlaraBol(e.target.result);
                if (rows.length >= 2 && rows[0].length >= 2) {
                    tabloSatirlariniIceAktar(rows, file.name, null);
                } else {
                    metindenKisileriCoz(e.target.result, file.name);
                }
            };
            reader.readAsText(file, 'UTF-8');
        } else {
            const reader = new FileReader();
            reader.onload = (e) => metindenKisileriCoz(e.target.result, file.name);
            reader.readAsText(file, 'UTF-8');
        }
    }

    function csvDosyaOku(ev) {
        const file = ev.target.files[0];
        if (file) dosyaIsle(file);
        ev.target.value = '';
    }

    function ornekTestDoldur() {
        const simdi = Date.now();
        const ornekKayitlar = [
            {
                id: 'k_test_' + simdi + '_1',
                ad: 'Zeynep Yılmaz (Örnek)',
                tel: '905001112233',
                hamTel: '5001112233',
                veliAd: 'Ayşe Yılmaz',
                veliTel: '905009998877',
                hamVeliTel: '5009998877',
                kurum: 'PRODİL',
                sinif: '11',
                alan: 'Yabancı Dil',
                okul: 'Atatürk Anadolu Lisesi',
                oturum: 'PRODİL 11.SINIF BURSLULUK YDT',
                saat: '13:00',
                salon: '202',
                m1: false,
                m2: false,
                vm1: false,
                durum: 'Bekliyor',
                not: 'Örnek 1: Öğrenci ve veli no ayrı — üstten Öğrenci/Veli modunu değiştirip deneyin',
                sonIslem: ''
            },
            {
                id: 'k_test_' + simdi + '_2',
                ad: 'Ahmet Demir (Örnek)',
                tel: '905004445566',
                hamTel: '5004445566',
                veliAd: 'Mehmet Demir',
                veliTel: '905004445566',
                hamVeliTel: '5004445566',
                kurum: 'Pratik Hafıza',
                sinif: '11',
                alan: 'Sayısal',
                okul: 'Sakarya Anadolu Lisesi',
                oturum: '11.SINIF BURSLULUK SINAVI',
                saat: '11:15',
                salon: '101',
                m1: false,
                m2: false,
                vm1: false,
                durum: 'Bekliyor',
                not: 'Örnek 2: Aynı No etiketi — öğrenci ve veli aynı telefonu yazmış',
                sonIslem: ''
            },
            {
                id: 'k_test_' + simdi + '_3',
                ad: 'Elif Kaya (Örnek)',
                tel: '905007778899',
                hamTel: '5007778899',
                veliAd: 'Fatma Kaya',
                veliTel: '905003332211',
                hamVeliTel: '5003332211',
                kurum: 'Pratik Hafıza',
                sinif: '11',
                alan: 'Yabancı Dil',
                okul: 'Serdivan Anadolu Lisesi',
                oturum: '11.SINIF BURSLULUK SINAVI',
                saat: '13:30',
                salon: '101',
                m1: false,
                m2: false,
                vm1: false,
                durum: 'Aranacak',
                not: 'Örnek 3: Pratik Hafıza oturumunda Dilci öğrenci (✨ YDT Fırsatı) + Kardeş kaydı',
                sonIslem: ''
            },
            {
                id: 'k_test_' + simdi + '_4',
                ad: 'Kerem Kaya (Örnek)',
                tel: '905006665544',
                hamTel: '5006665544',
                veliAd: 'Fatma Kaya',
                veliTel: '905003332211',
                hamVeliTel: '5003332211',
                kurum: 'Pratik Hafıza',
                sinif: '9',
                alan: 'TYT',
                okul: 'Cevat Ayhan Fen Lisesi',
                oturum: '9.SINIF BURSLULUK SINAVI',
                saat: '11:00',
                salon: '102',
                m1: false,
                m2: false,
                vm1: false,
                durum: 'Bekliyor',
                not: 'Örnek 4: Elif Kaya ile aynı veli (👨‍👩‍👧‍👦 Kardeş etiketi) — kardeşler silinmez',
                sonIslem: ''
            },
            {
                id: 'k_test_' + simdi + '_5',
                ad: 'Mert Çelik (Örnek)',
                tel: '905002223344',
                hamTel: '5002223344',
                veliAd: 'Hasan Çelik',
                veliTel: '0532123456',
                hamVeliTel: '0532123456',
                kurum: 'PRODİL',
                sinif: '10',
                alan: 'Yabancı Dil',
                okul: 'Ali Dilmen Anadolu Lisesi',
                oturum: 'PRODİL 10.SINIF BURSLULUK YDT',
                saat: '13:00',
                salon: '201',
                m1: false,
                m2: false,
                vm1: false,
                durum: 'Bekliyor',
                not: 'Örnek 5: ⚠ Eksik veli numarası (10 hane) uyarısı — telefonla teyit edilmeli',
                sonIslem: ''
            }
        ];

        const mevcutIds = new Set(kisiler.map((k) => `${(k.ad || '').toLowerCase()}|${k.tel}`));
        let eklenen = 0;
        ornekKayitlar.forEach((o) => {
            const key = `${o.ad.toLowerCase()}|${o.tel}`;
            if (!mevcutIds.has(key)) {
                kisiler.push(o);
                mevcutIds.add(key);
                eklenen++;
            }
        });
        if (eklenen > 0) kunyeGuncelle('Örnek Test Listesi');
        veriyiKaydet();
        tabloyuCiz();
        toastGoster(eklenen ? `${eklenen} açıklamalı test kaydı oluşturuldu (işiniz bitince 'Tüm Listeyi Sıfırla' ile silebilirsiniz).` : 'Örnek kayıtlar zaten listede.');
    }

    function tumListeyiTemizle() {
        if (!kisiler.length && !oturumOzeti.length) return;
        if (!confirm('Listedeki tüm kişiler, notlar ve oturum özeti silinecek (önce Excel/JSON yedek almanız önerilir). Devam edilsin mi?')) return;
        kisiler = [];
        oturumOzeti = [];
        listeKunye = null;
        oturumdaYuklendi = false;
        mukerrerSayisi = 0;
        veriyiKaydet();
        localStorage.removeItem(LS_OTURUMLAR);
        localStorage.removeItem(LS_KUNYE);
        tabloyuCiz();
        toastGoster('Liste temizlendi.');
    }

    function filtreleriSifirla() {
        el('wp-aramaKutusu').value = '';
        el('wp-filtreKurum').value = '';
        el('wp-filtreSinif').value = '';
        el('wp-filtreAlan').value = '';
        el('wp-filtreDurum').value = '';
        tabloyuCiz();
    }

    function satirMesajGonder(id, hangi, zorunluHedef) {
        const k = kisiler.find((x) => x.id === id);
        if (!k) return;
        const hedef = zorunluHedef || hedefTip;
        const tel = hedef === 'veli' ? (k.veliTel || k.tel) : (k.tel || k.veliTel);
        let ok = false;

        if (hedef === 'veli') {
            ok = waAc(tel, k, undefined, 'veli');
            if (ok) {
                k.vm1 = true;
                if (k.durum === 'Bekliyor') k.durum = 'Mesaj Atıldı';
                k.sonIslem = simdiStr();
            }
        } else if (hangi === 1) {
            ok = waAc(tel, k, undefined, 'ogrenci');
            if (ok) {
                k.m1 = true;
                if (k.durum === 'Bekliyor') k.durum = 'Mesaj Atıldı';
                k.sonIslem = simdiStr();
            }
        } else {
            ok = waAc(tel, k, el('wp-mesajMetni2').value, 'ogrenci');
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
        const liste = filtrelenmisKisiler();
        const bekleyen = liste.find((k) => {
            if (hedefTip === 'veli') {
                return !k.vm1 && telefonGecerliMi(k.veliTel || k.tel);
            }
            return !k.m1 && telefonGecerliMi(k.tel);
        });
        if (!bekleyen) {
            toastGoster(hedefTip === 'veli' ? 'Bekleyen geçerli veli kalmadı!' : 'Bekleyen geçerli öğrenci kalmadı!');
            return;
        }
        satirMesajGonder(bekleyen.id, 1, hedefTip);
    }

    function numaralariKopyala() {
        const liste = filtrelenmisKisiler();
        const tekil = new Set();
        liste.forEach((k) => {
            const num = hedefTip === 'veli' ? k.veliTel : k.tel;
            if (telefonGecerliMi(num)) tekil.add('0' + num.slice(2));
        });
        if (!tekil.size) {
            toastGoster('Kopyalanacak geçerli numara bulunamadı.');
            return;
        }
        const cikti = Array.from(tekil).join('\n');
        navigator.clipboard.writeText(cikti).then(() => {
            toastGoster(`${tekil.size} tekil ${hedefTip === 'veli' ? 'veli' : 'öğrenci'} numarası panoya kopyalandı!`);
        });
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
        const ara = (el('wp-aramaKutusu')?.value || '').trim().toLocaleLowerCase('tr-TR');
        const kurum = el('wp-filtreKurum')?.value || '';
        const sinif = el('wp-filtreSinif')?.value || '';
        const alan = el('wp-filtreAlan')?.value || '';
        const durum = el('wp-filtreDurum')?.value || '';

        return kisiler.filter((k) => {
            if (kurum && k.kurum !== kurum) return false;
            if (sinif && k.sinif !== sinif) return false;
            if (alan === '__ydt_firsat__') {
                if (!(k.kurum === 'Pratik Hafıza' && k.alan === 'Yabancı Dil')) return false;
            } else if (alan && k.alan !== alan) {
                return false;
            }
            if (durum === '__eksik_no__') {
                const ogrEksik = Boolean(k.hamTel && !telefonGecerliMi(k.tel));
                const veliEksik = Boolean(k.hamVeliTel && !telefonGecerliMi(k.veliTel));
                if (!ogrEksik && !veliEksik) return false;
            } else if (durum && k.durum !== durum) {
                return false;
            }
            if (ara) {
                const birlesik = `${k.ad} ${k.veliAd || ''} ${k.tel} ${k.veliTel || ''} ${k.okul || ''} ${k.oturum || ''} ${k.not}`.toLocaleLowerCase('tr-TR');
                if (!birlesik.includes(ara)) return false;
            }
            return true;
        });
    }

    function ozetGuncelle() {
        if (!el('wp-stToplam')) return;
        const gosterilen = filtrelenmisKisiler();
        el('wp-stToplam').textContent = gosterilen.length === kisiler.length
            ? String(kisiler.length)
            : `${gosterilen.length} / ${kisiler.length}`;
        el('wp-stGonderilen').textContent = kisiler.filter((k) => k.m1 || k.vm1 || k.durum === 'Mesaj Atıldı').length;
        el('wp-stBekleyen').textContent = kisiler.filter((k) => k.durum === 'Bekliyor').length;
        el('wp-stAranacak').textContent = kisiler.filter((k) => k.durum === 'Aranacak' || k.durum === 'Tekrar Ara').length;
        el('wp-stKayit').textContent = kisiler.filter((k) => k.durum === 'Kesin Kayıt').length;

        const eksikSay = kisiler.filter((k) =>
            (k.hamTel && !telefonGecerliMi(k.tel)) || (k.hamVeliTel && !telefonGecerliMi(k.veliTel))
        ).length;
        const eWrap = el('wp-stEksikWrap');
        if (eWrap) {
            eWrap.style.display = eksikSay > 0 ? 'inline-block' : 'none';
            if (eksikSay > 0) el('wp-stEksik').textContent = eksikSay;
        }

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

    function kunyeBariniCiz() {
        const bar = el('wp-listeKunye');
        if (!bar) return;
        if (!kisiler.length) {
            bar.style.display = 'none';
            bar.innerHTML = '';
            return;
        }
        const eskiOturum = !oturumdaYuklendi || (listeKunye && listeKunye.isoGun !== bugunIso());
        bar.style.display = 'flex';
        bar.className = 'wp-kunye-bar' + (eskiOturum ? ' uyari' : '');
        const kaynak = listeKunye?.kaynak ? htmlEscape(listeKunye.kaynak) : 'Tarayıcı Hafızası';
        const tarih = listeKunye?.tarih ? ` • ${htmlEscape(listeKunye.tarih)}` : '';
        const metin = eskiOturum
            ? `<span>🕒 <strong>Önceki oturumdan kalan liste:</strong> ${kaynak}${tarih} (${kisiler.length} kişi) — Yeni liste yüklemeden önce kontrol edin veya temizleyin.</span>`
            : `<span>📂 <strong>Aktif Liste:</strong> ${kaynak}${tarih} (${kisiler.length} kişi)</span>`;
        bar.innerHTML = `${metin}<button type="button" class="wp-btn wp-btn-light wp-btn-xs" data-wp-eylem="tumListeyiTemizle">🗑️ Listeyi Temizle</button>`;
    }

    function tabloyuCiz() {
        ozetGuncelle();
        kunyeBariniCiz();
        const alan = el('wp-listeAlani');
        if (!alan) return;
        const liste = filtrelenmisKisiler();
        const ciftMod = el('wp-ciftMesajModu')?.checked || false;

        if (!liste.length) {
            alan.innerHTML = '<div class="wp-hint" style="padding:14px 0;">Gösterilecek kayıt yok. Masteröğretim <strong>.xlsx</strong> dosyasını sürükleyip bırakabilir, liste yapıştırabilir veya <strong>Örnek Liste Ekle</strong> butonunu deneyebilirsiniz.</div>';
            return;
        }

        // Kardeş tespiti (aynı geçerli veli telefonu > 1 kez geçiyorsa)
        const veliSayac = {};
        kisiler.forEach((k) => {
            if (telefonGecerliMi(k.veliTel)) {
                veliSayac[k.veliTel] = (veliSayac[k.veliTel] || 0) + 1;
            }
        });

        const durumlar = ['Bekliyor', 'Mesaj Atıldı', 'Aranacak', 'Tekrar Ara', 'Kesin Kayıt', 'Ulaşılamadı', 'WhatsApp Yok'];

        let html = `<div class="wp-table-wrap"><table><thead><tr>
            <th>#</th>
            <th>Öğrenci / Kurum / Okul</th>
            <th>Öğrenci GSM &amp; Veli Telefon</th>
            <th style="white-space:nowrap;">WP &amp; Arama (${hedefTip === 'veli' ? '👨‍👩‍👧 Veli' : '🎓 Öğrenci'})</th>
            <th>Durum</th>
            <th>Görüşme / Arama Notu</th>
            <th></th>
        </tr></thead><tbody>`;

        liste.forEach((k, i) => {
            let rowClass = '';
            if (k.durum === 'Kesin Kayıt') rowClass = 'row-kayit';
            else if (k.durum === 'Aranacak' || k.durum === 'Tekrar Ara') rowClass = 'row-aranacak';
            else if (k.durum === 'Ulaşılamadı' || k.durum === 'WhatsApp Yok') rowClass = 'row-sorun';
            else if ((hedefTip === 'veli' ? k.vm1 : k.m1) || k.durum === 'Mesaj Atıldı') rowClass = 'row-done';

            const ogrGecerli = telefonGecerliMi(k.tel);
            const veliGecerli = telefonGecerliMi(k.veliTel);
            const ayniNo = ogrGecerli && veliGecerli && k.tel === k.veliTel;
            const kardesMi = veliGecerli && veliSayac[k.veliTel] > 1;
            const ydtFirsat = k.kurum === 'Pratik Hafıza' && k.alan === 'Yabancı Dil';

            const rozetler = [];
            if (k.kurum === 'PRODİL') rozetler.push('<span class="wp-stat-pill red mini">PRODİL</span>');
            else if (k.kurum === 'Pratik Hafıza') rozetler.push('<span class="wp-stat-pill navy mini">Pratik Hafıza</span>');
            if (k.sinif && k.sinif !== 'belirsiz') rozetler.push(`<span class="wp-stat-pill blue mini">${htmlEscape(k.sinif)}. Sınıf</span>`);
            if (k.alan) rozetler.push(`<span class="wp-stat-pill mini">${htmlEscape(k.alan)}</span>`);
            if (k.saat) rozetler.push(`<span class="wp-stat-pill mini" title="Oturum Saati & Salon">⏰ ${htmlEscape(k.saat)}${k.salon ? ' • S.' + htmlEscape(k.salon) : ''}</span>`);
            if (ydtFirsat) rozetler.push('<span class="wp-stat-pill purple mini" title="Pratik Hafıza oturumunda Yabancı Dil öğrencisi — PRODİL için fırsat">✨ YDT Fırsatı</span>');
            if (kardesMi) rozetler.push('<span class="wp-stat-pill amber mini" title="Aynı veli numarasına kayıtlı kardeş">👨‍👩‍👧‍👦 Kardeş</span>');
            if (ayniNo) rozetler.push('<span class="wp-stat-pill mini" title="Öğrenci ve veli telefonu aynı">Aynı No</span>');

            const durumSecenekleri = durumlar
                .map((d) => `<option value="${d}" ${k.durum === d ? 'selected' : ''}>${d}</option>`)
                .join('');

            // Telefon sütunu
            let ogrTelHtml = '';
            if (ogrGecerli) {
                ogrTelHtml = `<div class="wp-tel-satir ${hedefTip === 'ogrenci' ? 'aktif-hedef' : 'pasif-hedef'}">
                    <span class="wp-tel-etiket ogr">ÖĞR</span>
                    <span>${htmlEscape(telefonGosterim(k.tel, k.hamTel))}</span>
                    ${k.m1 ? '<span style="color:#16a34a;font-weight:800;" title="Öğrenciye mesaj açıldı">✓</span>' : ''}
                </div>`;
            } else if (k.hamTel) {
                ogrTelHtml = `<div class="wp-tel-satir"><span class="wp-tel-etiket ogr">ÖĞR</span><span class="wp-hata-no">⚠ Eksik: ${htmlEscape(k.hamTel)}</span></div>`;
            }

            let veliTelHtml = '';
            if (veliGecerli) {
                veliTelHtml = `<div class="wp-tel-satir ${hedefTip === 'veli' ? 'aktif-hedef' : 'pasif-hedef'}">
                    <span class="wp-tel-etiket veli">VELİ</span>
                    <span>${htmlEscape(telefonGosterim(k.veliTel, k.hamVeliTel))}${k.veliAd ? ' <small style="color:#64748b">(' + htmlEscape(k.veliAd) + ')</small>' : ''}</span>
                    ${k.vm1 ? '<span style="color:#0d9488;font-weight:800;" title="Veliye mesaj açıldı">✓</span>' : ''}
                </div>`;
            } else if (k.hamVeliTel) {
                veliTelHtml = `<div class="wp-tel-satir"><span class="wp-tel-etiket veli">VELİ</span><span class="wp-hata-no">⚠ Eksik: ${htmlEscape(k.hamVeliTel)}</span></div>`;
            } else if (k.veliAd) {
                veliTelHtml = `<div class="wp-tel-satir pasif-hedef"><span class="wp-tel-etiket veli">VELİ</span><span>${htmlEscape(k.veliAd)} (Tel yok)</span></div>`;
            }

            // Aksiyon butonları (aktif hedefe göre öncelikli)
            let aksiyonlar = '';
            const araTel = hedefTip === 'veli' ? (veliGecerli ? k.veliTel : k.tel) : (ogrGecerli ? k.tel : k.veliTel);
            if (hedefTip === 'veli') {
                const vLabel = k.vm1 ? 'Veliye ✓' : "Veliye WP";
                aksiyonlar += `<button type="button" class="wp-btn wp-btn-wa2 wp-btn-xs" data-wp-satir-veli="${htmlEscape(k.id)}" ${!veliGecerli && !ogrGecerli ? 'disabled' : ''}>${vLabel}</button>`;
                if (ogrGecerli && !ayniNo) {
                    aksiyonlar += `<button type="button" class="wp-btn wp-btn-light wp-btn-xs" data-wp-satir-m1="${htmlEscape(k.id)}" title="Öğrenciye de gönder">${k.m1 ? 'Öğr. ✓' : 'Öğr.'}</button>`;
                }
            } else {
                const m1BtnLabel = k.m1 ? (ciftMod ? '1. Mesaj ✓' : 'Öğr. ✓') : (ciftMod ? '1. Mesaj' : 'Öğrenciye WP');
                aksiyonlar += `<button type="button" class="wp-btn wp-btn-wa wp-btn-xs" data-wp-satir-m1="${htmlEscape(k.id)}" ${!ogrGecerli ? 'disabled' : ''}>${m1BtnLabel}</button>`;
                if (ciftMod) {
                    aksiyonlar += `<button type="button" class="wp-btn wp-btn-wa2 wp-btn-xs" data-wp-satir-m2="${htmlEscape(k.id)}" ${!ogrGecerli ? 'disabled' : ''}>${k.m2 ? '2. Mesaj ✓' : '2. Mesaj'}</button>`;
                }
                if (veliGecerli && !ayniNo) {
                    aksiyonlar += `<button type="button" class="wp-btn wp-btn-light wp-btn-xs" data-wp-satir-veli="${htmlEscape(k.id)}" title="Veliye gönder">${k.vm1 ? 'Veli ✓' : 'Veli'}</button>`;
                }
            }
            if (telefonGecerliMi(araTel)) {
                aksiyonlar += `<a class="wp-btn wp-btn-light wp-btn-xs" href="tel:+${htmlEscape(araTel)}" title="Telefonla Ara">📞</a>`;
            }

            html += `<tr class="${rowClass}">
                <td>${i + 1}</td>
                <td>
                    <strong>${k.ad ? htmlEscape(k.ad) : '<span class="wp-hint">(İsimsiz)</span>'}</strong>
                    ${k.okul ? `<span class="wp-mini-time">🏫 ${htmlEscape(k.okul)}</span>` : ''}
                    ${rozetler.length ? `<div class="wp-badges">${rozetler.join('')}</div>` : ''}
                    ${k.sonIslem ? `<span class="wp-mini-time">Son işlem: ${htmlEscape(k.sonIslem)}</span>` : ''}
                </td>
                <td><div class="wp-tel-kutu">${ogrTelHtml}${veliTelHtml}</div></td>
                <td><div class="wp-actions-cell">${aksiyonlar}</div></td>
                <td><select class="wp-status-select" data-wp-durum="${htmlEscape(k.id)}">${durumSecenekleri}</select></td>
                <td><input type="text" class="wp-note-input" value="${htmlEscape(k.not)}" placeholder="Arama / veli notu yaz..." data-wp-not="${htmlEscape(k.id)}" /></td>
                <td><button type="button" class="wp-btn wp-btn-light wp-btn-xs" data-wp-sil-kisi="${htmlEscape(k.id)}" title="Satırı Sil">✕</button></td>
            </tr>`;
        });

        html += '</tbody></table></div>';
        alan.innerHTML = html;
    }

    // ==================== ANALİZ MODALI (KONTENJAN & OKUL YOĞUNLUĞU) ====================
    function analizModaliniDoldur() {
        const alan = el('wp-analizIcerik');
        if (!alan) return;
        const toplamOgr = kisiler.length;
        const prodilSay = kisiler.filter((k) => k.kurum === 'PRODİL').length;
        const phSay = kisiler.filter((k) => k.kurum === 'Pratik Hafıza').length;
        const ydtFirsatSay = kisiler.filter((k) => k.kurum === 'Pratik Hafıza' && k.alan === 'Yabancı Dil').length;

        // Okul dağılımı
        const okulMap = {};
        kisiler.forEach((k) => {
            const ad = (k.okul || '').trim();
            if (!ad) return;
            okulMap[ad] = (okulMap[ad] || 0) + 1;
        });
        const okullar = Object.entries(okulMap).sort((a, b) => b[1] - a[1]).slice(0, 12);

        let html = `
            <div class="wp-analiz-grid">
                <div class="wp-analiz-stat"><strong>${toplamOgr}</strong><span>Toplam Öğrenci</span></div>
                <div class="wp-analiz-stat"><strong style="color:#D9232E">${prodilSay}</strong><span>PRODİL (YDT)</span></div>
                <div class="wp-analiz-stat"><strong>${phSay}</strong><span>Pratik Hafıza</span></div>
                <div class="wp-analiz-stat"><strong style="color:#6b21a8">${ydtFirsatSay}</strong><span>✨ YDT Çapraz Fırsat</span></div>
            </div>`;

        if (oturumOzeti.length) {
            html += `<h4 style="margin:12px 0 4px; color:#013257; font-size:13.5px;">📅 Oturum &amp; Kontenjan Doluluk Durumu</h4>
                <table class="wp-analiz-tablo"><thead><tr>
                    <th>Oturum</th><th>Tarih / Saat</th><th>Salon</th><th>Doluluk</th><th>Boş</th>
                </tr></thead><tbody>`;
            oturumOzeti.forEach((o) => {
                const yuzde = o.kontenjan ? Math.round((o.dolu / o.kontenjan) * 100) : 0;
                const barCls = yuzde >= 75 ? 'dolu-yuksek' : (yuzde >= 50 ? 'dolu-orta' : '');
                html += `<tr>
                    <td><strong>${htmlEscape(o.oturum)}</strong></td>
                    <td style="white-space:nowrap;">${htmlEscape(o.tarih)} • ${htmlEscape(o.saat)}</td>
                    <td>${htmlEscape(o.salon)}</td>
                    <td style="white-space:nowrap;"><span class="wp-doluluk-bar"><span class="${barCls}" style="width:${Math.min(100, yuzde)}%"></span></span>${o.dolu}/${o.kontenjan}</td>
                    <td><strong>${o.bos}</strong></td>
                </tr>`;
            });
            html += '</tbody></table>';
        } else {
            html += '<div class="wp-hint">Oturum kontenjan tablosunu görmek için Masteröğretim <strong>.xlsx</strong> dosyasını yükleyin.</div>';
        }

        if (okullar.length) {
            html += `<h4 style="margin:16px 0 4px; color:#013257; font-size:13.5px;">🏫 En Çok Başvuru Gelen Okullar (İlk ${okullar.length})</h4>
                <table class="wp-analiz-tablo"><thead><tr><th>Okul Adı</th><th style="width:90px;">Başvuru</th></tr></thead><tbody>`;
            okullar.forEach(([ad, sayi]) => {
                html += `<tr><td>${htmlEscape(ad)}</td><td><strong>${sayi}</strong> öğrenci</td></tr>`;
            });
            html += '</tbody></table>';
        }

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
        const baslik = [
            'Kurum', 'Sınıf', 'Alan', 'Öğrenci Ad Soyad', 'Öğrenci GSM',
            'Veli Ad Soyad', 'Veli Telefon', 'Okul', 'Oturum', 'Saat', 'Salon',
            'Öğr. 1. Mesaj', 'Öğr. 2. Mesaj', 'Veli Mesaj', 'Durum', 'Görüşme / Arama Notu', 'Son İşlem'
        ];
        const esc = (v) => `"${String(v || '').replace(/"/g, '""')}"`;
        const satirlar = [baslik.map(esc).join(';')];
        kisiler.forEach((k) => {
            satirlar.push([
                k.kurum || '',
                k.sinif === 'belirsiz' ? '' : k.sinif + '. Sınıf',
                k.alan || '',
                k.ad,
                k.tel ? '+' + k.tel : (k.hamTel || ''),
                k.veliAd || '',
                k.veliTel ? '+' + k.veliTel : (k.hamVeliTel || ''),
                k.okul || '',
                k.oturum || '',
                k.saat || '',
                k.salon || '',
                k.m1 ? 'Açıldı' : 'Hayır',
                k.m2 ? 'Açıldı' : 'Hayır',
                k.vm1 ? 'Açıldı' : 'Hayır',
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
            oturumOzeti,
            listeKunye,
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
                if (Array.isArray(data.oturumOzeti)) {
                    oturumOzeti = data.oturumOzeti;
                    localStorage.setItem(LS_OTURUMLAR, JSON.stringify(oturumOzeti));
                }
                if (data.listeKunye) {
                    listeKunye = data.listeKunye;
                    oturumdaYuklendi = true;
                    localStorage.setItem(LS_KUNYE, JSON.stringify(listeKunye));
                } else {
                    kunyeGuncelle('JSON Yedek Geri Yüklendi');
                }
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
                    <div class="wp-hedef-bar" title="Mesajların gideceği alıcıyı seçin (şablon seçince de otomatik ayarlanır)">
                        <button type="button" class="wp-hedef-btn active" data-wp-hedef="ogrenci">🎓 Öğrenciye (GSM)</button>
                        <button type="button" class="wp-hedef-btn veli-mod" data-wp-hedef="veli">👨‍👩‍👧 Veliye (Veli Tel)</button>
                    </div>
                    <div class="wp-channel-inline">
                        <label for="wp-kanalSec">Kanal:</label>
                        <select id="wp-kanalSec">
                            <option value="web">WhatsApp Web (Tarayıcı)</option>
                            <option value="app">WhatsApp Masaüstü (En Hızlı)</option>
                        </select>
                    </div>
                    <button type="button" class="wp-btn wp-btn-navy wp-btn-xs" data-wp-modal-ac="wp-analizModal">📊 Kontenjan &amp; Okul</button>
                    <button type="button" class="wp-btn wp-btn-navy wp-btn-xs" data-wp-modal-ac="wp-smsModal">💬 SMS &amp; Sayaç</button>
                    <button type="button" class="wp-btn wp-btn-amber wp-btn-xs" data-wp-modal-ac="wp-rehberModal">📖 Rehber</button>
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

                            <label for="wp-sablonSec">Hazır Şablon Seçin (Öğrenci / Veli Modunu Otomatik Seçer)</label>
                            <select id="wp-sablonSec"></select>

                            <label for="wp-mesajMetni">Mesaj Metni (Düzenleyebilirsiniz)</label>
                            <textarea id="wp-mesajMetni" placeholder="Yukarıdan bir şablon seçin veya kendi mesajınızı buraya yazın..."></textarea>

                            <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap; margin-top:10px;">
                                <select id="wp-linkEkleSec" style="width:auto; min-width:175px; padding:6px 9px; font-size:12.5px;">
                                    <option value="">+ Bağlantı / Değişken Ekle...</option>
                                    <optgroup label="Kişiye Özel Değişkenler">
                                        <option value="{OGRENCI}">{OGRENCI} (Öğrenci Adı)</option>
                                        <option value="{VELI}">{VELI} (Veli Adı)</option>
                                        <option value="{SAAT}">{SAAT} (Sınav Saati)</option>
                                        <option value="{SALON}">{SALON} (Sınav Salonu)</option>
                                        <option value="{OTURUM}">{OTURUM} (Oturum Adı)</option>
                                    </optgroup>
                                    <optgroup label="Kurumsal Bağlantılar">
                                        <option value="www.prodil.net">prodil.net</option>
                                        <option value="www.pratikhafiza.com">pratikhafiza.com</option>
                                        <option value="https://www.google.com/maps/search/?api=1&query=Semerciler+Mh.+Çınar+Sk.+No:6+Adapazarı+Sakarya">Konum Linki</option>
                                        <option value="https://www.masterogretim.com/Basvuru/4u49bhh6">Bursluluk Linki</option>
                                        <option value="https://prodil.net/?takvim=9">9. Sınıf Deneme Takvimi</option>
                                        <option value="https://prodil.net/?takvim=10">10. Sınıf Deneme Takvimi</option>
                                        <option value="https://prodil.net/?takvim=11">11. Sınıf Deneme Takvimi</option>
                                        <option value="https://prodil.net/?takvim=12">12 ve Mezun Deneme Takvimi</option>
                                    </optgroup>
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
                            <span>3. Toplu Liste, Öğrenci/Veli Ayrımı &amp; Arama Takip Panosu</span>
                            <div style="display:flex; gap:8px; flex-wrap:wrap;">
                                <button type="button" class="wp-btn wp-btn-wa wp-btn-sm" id="wp-siradakiBtn" data-wp-eylem="siradakiniAc">Sıradaki Bekleyeni Aç</button>
                                <button type="button" class="wp-btn wp-btn-light wp-btn-sm" id="wp-numaraKopyalaBtn" data-wp-eylem="numaralariKopyala">📋 Öğrenci Numaralarını Kopyala (SMS)</button>
                                <button type="button" class="wp-btn wp-btn-navy wp-btn-sm" data-wp-eylem="excelIndir">Excel İndir (.csv)</button>
                            </div>
                        </h2>

                        <div class="wp-row" style="align-items:stretch;">
                            <div style="flex:2;">
                                <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin:10px 0 5px;">
                                    <label for="wp-topluVeri" style="margin:0;">Elle veya Kopyala-Yapıştır ile Kişi Ekle (Her satıra 1 kişi)</label>
                                    <button type="button" class="wp-btn wp-btn-light wp-btn-xs" data-wp-modal-ac="wp-formatModal" title="Elle yazım kuralları ve örnekler">ℹ️ Nasıl Yazılır?</button>
                                </div>
                                <textarea id="wp-topluVeri" style="height:112px; min-height:112px;" placeholder="Tek no (seçili Öğr./Veli moduna):  Ayşe Yılmaz, 11. Sınıf, 0500 111 22 33&#10;İki no (1. Öğrenci, 2. Veli):          Ali Demir, 10. Sınıf, 0500 111 22 33, 0500 444 55 66"></textarea>
                                <div id="wp-topluHata" class="wp-toplu-hata" style="display:none;"></div>
                            </div>
                            <div style="flex:1; display:flex; flex-direction:column;">
                                <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin:10px 0 5px;">
                                    <label style="margin:0;">Excel / CSV Dosyası Yükle</label>
                                    <button type="button" class="wp-btn wp-btn-light wp-btn-xs" data-wp-eylem="ornekSablonIndir" title="Doldurup yükleyebileceğiniz hazır şablonu indir">📄 Örnek Şablon İndir</button>
                                </div>
                                <div class="wp-dropzone" id="wp-csvDropzone" style="height:112px; display:flex; flex-direction:column; justify-content:center; align-items:center;">
                                    <strong>📥 Excel (.xlsx) / CSV / TXT Yükle</strong>
                                    <span>Dosyayı buraya sürükleyin veya tıklayıp seçin</span>
                                    <span style="font-size:11px;">(Masteröğretim, Meta, Google Formlar veya kendi Excel'iniz — sütun sırası önemli değil)</span>
                                </div>
                                <input type="file" id="wp-csvDosyaInput" accept=".xlsx,.csv,.txt" style="display:none;" />
                            </div>
                        </div>

                        <div style="margin-top:10px; display:flex; gap:8px; flex-wrap:wrap; align-items:center; justify-content:space-between;">
                            <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
                                <button type="button" class="wp-btn wp-btn-navy wp-btn-sm" id="wp-metindenEkleBtn" data-wp-eylem="listeyeEkle">Metinden Ekle (Öğrenci Olarak)</button>
                                <button type="button" class="wp-btn wp-btn-light wp-btn-sm" data-wp-eylem="ornekTest">Örnek Liste Oluştur (Test)</button>
                                <button type="button" class="wp-btn wp-btn-light wp-btn-sm" data-wp-eylem="tumListeyiTemizle">Tüm Listeyi Sıfırla</button>
                            </div>
                            <div class="wp-stat-group" style="margin-left:auto;">
                                <span class="wp-stat-pill">Toplam: <strong id="wp-stToplam">0</strong></span>
                                <span class="wp-stat-pill green">Mesaj Açıldı: <strong id="wp-stGonderilen">0</strong></span>
                                <span class="wp-stat-pill blue">Bekliyor: <strong id="wp-stBekleyen">0</strong></span>
                                <span class="wp-stat-pill amber">Aranacak: <strong id="wp-stAranacak">0</strong></span>
                                <span class="wp-stat-pill green">Kesin Kayıt: <strong id="wp-stKayit">0</strong></span>
                                <span class="wp-stat-pill red" id="wp-stEksikWrap" style="display:none;">⚠ Eksik Tel: <strong id="wp-stEksik">0</strong></span>
                                <span class="wp-stat-pill red" id="wp-stMukerrerWrap" style="display:none;">Mükerrer: <strong id="wp-stMukerrer">0</strong></span>
                                <span class="wp-hint" id="wp-geriSayimBilgi" style="margin:0 0 0 4px; font-weight:700; color:#013257;"></span>
                            </div>
                        </div>

                        <div class="wp-toolbar">
                            <input type="search" id="wp-aramaKutusu" placeholder="Öğrenci, veli, okul, telefon veya not ara..." />
                            <select id="wp-filtreKurum">
                                <option value="">Tüm Kurumlar</option>
                                <option value="PRODİL">PRODİL (YDT)</option>
                                <option value="Pratik Hafıza">Pratik Hafıza</option>
                            </select>
                            <select id="wp-filtreSinif">
                                <option value="">Tüm Sınıflar</option>
                                <option value="9">9. Sınıf</option>
                                <option value="10">10. Sınıf</option>
                                <option value="11">11. Sınıf</option>
                                <option value="12">12. Sınıf / Mezun</option>
                                <option value="belirsiz">Sınıfı Belirsiz</option>
                            </select>
                            <select id="wp-filtreAlan">
                                <option value="">Tüm Alanlar</option>
                                <option value="Yabancı Dil">Yabancı Dil</option>
                                <option value="Sayısal">Sayısal</option>
                                <option value="Eşit Ağırlık">Eşit Ağırlık</option>
                                <option value="TYT">TYT</option>
                                <option value="__ydt_firsat__">✨ YDT Çapraz Fırsat (PH'de Dilci)</option>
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
                                <option value="__eksik_no__">⚠ Sadece Eksik Numaralar</option>
                            </select>
                            <button type="button" class="wp-btn wp-btn-light wp-btn-xs" data-wp-eylem="filtreSifirla">Temizle</button>
                        </div>

                        <div id="wp-listeKunye" class="wp-kunye-bar" style="display:none;"></div>
                        <div id="wp-listeAlani"></div>
                    </div>

                    <div class="wp-safety-box">
                        <strong>⚠️ DİKKAT — Güvenli Gönderim Kuralları (Hat Güvenliği İçin Her Zaman Uyun):</strong>
                        <ul>
                            <li>Sadece kendi isteğiyle bursluluk veya kayıt başvurusu yapmış veli ve öğrencilere mesaj gönderin.</li>
                            <li>Her mesajı insan eliyle gönderin; kişiler arasında en az <strong>5–10 saniye</strong> bekleyin (paneldeki 6 saniyelik geri sayım sayacı sizi yönlendirir).</li>
                            <li>Tek oturuşta <strong>30–40 kişiyi</strong> geçmeyin; daha kalabalık listeleri sabah / öğleden sonra olarak gün içine bölün.</li>
                            <li>Tüm liste ve arama notları tarayıcıda otomatik saklanır; gün sonunda <strong>"Excel İndir (.csv)"</strong> veya üstten <strong>"Yedekle (.json)"</strong> ile bilgisayarınıza yedek alın.</li>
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

                            <label for="wp-yeniSablonMetin">Mesaj İçeriği ({OGRENCI}, {VELI}, {SAAT}, {SALON} kullanabilirsiniz)</label>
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
                    <li><strong>Masteröğretim Excel (.xlsx) Desteği:</strong> İndirdiğiniz <code>liste.xlsx</code> dosyasını doğrudan sürükleyip bırakın; Öğrenci GSM, Veli Tel, Kurum (PRODİL / Pratik Hafıza), Sınıf, Alan, Okul, Saat ve Salon otomatik ayrışır.</li>
                    <li><strong>Öğrenci / Veli Modu:</strong> Üstteki <em>🎓 Öğrenciye / 👨‍👩‍👧 Veliye</em> anahtarıyla alıcıyı seçebilirsiniz. Hazır şablon seçtiğinizde de otomatik uygun moda geçer; aynı numara, eksik numara ve kardeş kayıtları rozetlerle uyarılır.</li>
                    <li><strong>Kişiye Özel Değişkenler:</strong> <code>{OGRENCI}</code>, <code>{VELI}</code>, <code>{SAAT}</code>, <code>{SALON}</code>, <code>{OTURUM}</code> değişkenleriyle 1 gün önce kişiye özel sınav hatırlatması atabilirsiniz.</li>
                    <li><strong>Resim + Yazıyı Tek Baloncukta Gönderme:</strong> <em>Görsel / Afiş Ekle</em> ile afişi seçip kopyalayın. WhatsApp açılınca <strong>Ctrl + V</strong> yapıp <strong>Enter</strong>'a basın.</li>
                    <li><strong>Toplu SMS İçin Numara Kopyala:</strong> Filtrelediğiniz grubun (ör. sadece 11. sınıf PRODİL velilerinin) tekil numaralarını tek tıkla kopyalayıp SMS paneline yapıştırabilirsiniz.</li>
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
                    <h3>📖 Adım Adım Kullanım Rehberi</h3>
                    <button type="button" class="wp-modal-close" data-wp-modal-kapat="wp-rehberModal">✕</button>
                </div>

                <div class="wp-guide-intro">
                    Bu panelle kişileri telefona kaydetmeden <strong>Öğrencilere</strong> ve <strong>Velilere</strong> ayrı ayrı hızlı WhatsApp mesajı gönderebilir, <strong>Masteröğretim Excel (.xlsx)</strong> listelerinizi tek sürüklemeyle içeri alabilir, aramalarınızı, kontenjanları ve görüşme notlarınızı tek yerden yönetebilirsiniz.
                </div>

                <div class="wp-guide-flow">
                    <div class="wp-guide-flow-step"><span>1</span><br/>WhatsApp'ı Aç</div>
                    <div class="wp-guide-flow-step"><span>2</span><br/>Listeyi Yükle</div>
                    <div class="wp-guide-flow-step"><span>3</span><br/>Öğr / Veli &amp; Filtre</div>
                    <div class="wp-guide-flow-step"><span>4</span><br/>Şablon &amp; Afiş</div>
                    <div class="wp-guide-flow-step"><span>5</span><br/>Gönder &amp; Not Al</div>
                    <div class="wp-guide-flow-step"><span>6</span><br/>Analiz &amp; Yedek</div>
                </div>

                <div class="wp-guide-card">
                    <h4>1. Adım — Önce WhatsApp'ınızı Hazırlayın</h4>
                    <p>Bilgisayarınızda <strong>WhatsApp Web</strong>'i (veya yüklüyse <strong>WhatsApp Masaüstü Uygulamasını</strong>) açık tutun.</p>
                    <p>Üst çubuktaki <span class="wp-guide-mock">Kanal: WhatsApp Web / Masaüstü ▾</span> menüsünden hangisini kullanıyorsanız onu seçin. <em>Masaüstü uygulaması</em> yüklüyse onu seçmeniz çok daha hızlı açılmasını sağlar.</p>
                </div>

                <div class="wp-guide-card teal">
                    <h4>2. Adım — Listeyi Yükleyin (Her Türlü Excel .xlsx/.csv veya Elle Giriş)</h4>
                    <ul class="wp-guide-list">
                        <li><strong>Excel / CSV Sürükle-Bırak (En Hızlı Yol):</strong> Masteröğretim'den indirdiğiniz <span class="wp-guide-mock teal">📥 liste.xlsx</span> dosyasını, Meta/Google Form çıktısını veya kendi hazırladığınız Excel'i sürükleyip bırakın. <strong>Sütunların sırası önemli değildir</strong> — sistem başlık adlarından (<em>Ad Soyad, Öğrenci GSM, Veli Tel, Sınıf, Kurum, Okul...</em>) otomatik tanır. Başlıksız düz Excel'lerde bile numaraları otomatik ayıklar!</li>
                        <li><strong>Hazır Şablon İndir:</strong> Kendi listenizi Excel'de hazırlamak isterseniz sağ üstteki <span class="wp-guide-mock">📄 Örnek Şablon İndir</span> tuşuyla boş şablonu indirip doldurduktan sonra geri sürükleyebilirsiniz.</li>
                        <li><strong>Elle veya Kopyala-Yapıştır:</strong> Her satıra 1 kişi yazıp <span class="wp-guide-mock navy">Metinden Ekle</span> deyin (virgül şart değil; 1 numara seçili moda, 2 numara 1. Öğrenci / 2. Veli olarak ayrılır).</li>
                        <li><strong>Akıllı Korumalar:</strong> Aynı veliye kayıtlı <span class="wp-guide-mock amber">👨‍👩‍👧‍👦 Kardeş</span> kayıtları silinmez; öğrenciyle velinin telefonu aynıysa <span class="wp-guide-mock">Aynı No</span>, numara eksik haneliyse <span class="wp-guide-mock red">⚠ Eksik</span> uyarısı görünür.</li>
                    </ul>
                </div>

                <div class="wp-guide-card blue">
                    <h4>3. Adım — Öğrenci mi Veli mi? &amp; Akıllı Filtreler</h4>
                    <p>Üst çubuktan kime mesaj atacağınızı seçin: <span class="wp-guide-mock navy">🎓 Öğrenciye (GSM)</span> veya <span class="wp-guide-mock teal">👨‍👩‍👧 Veliye (Veli Tel)</span>. <em>(Hazır şablon seçtiğinizde sistem doğru alıcıya otomatik geçer!)</em></p>
                    <p>Tablonun üstündeki filtrelerle <strong>Kurum</strong> (<em>PRODİL / Pratik Hafıza</em>), <strong>Sınıf</strong> (<em>9/10/11/12</em>), <strong>Alan</strong> ve <strong>Durum</strong> bazında anında süzme yapabilirsiniz.</p>
                    <p><strong>Özel Fırsat Filtresi:</strong> Alan filtresinden <span class="wp-guide-mock purple">✨ YDT Çapraz Fırsat</span> seçeneğiyle Pratik Hafıza oturumuna yazılmış Yabancı Dil öğrencilerini tek tıkla bulup PRODİL'e de davet edebilirsiniz.</p>
                </div>

                <div class="wp-guide-card purple">
                    <h4>4. Adım — Şablon, Çift Mesaj, Sınav Hatırlatma &amp; Afiş</h4>
                    <ul class="wp-guide-list">
                        <li><strong>Çift Mesaj (11. Sınıflar):</strong> <em>1. Mesaj</em> seçildiğinde altta otomatik <em>2. Mesaj</em> (arkadaşına ileteceği mesaj) açılır ve listede <span class="wp-guide-mock green">1. Mesaj</span> <span class="wp-guide-mock teal">2. Mesaj</span> butonları yan yana çıkar.</li>
                        <li><strong>Kişiye Özel Sınav Hatırlatma:</strong> <em>Sınav Günü Hatırlatma</em> şablonlarında <code>{OGRENCI}</code>, <code>{VELI}</code>, <code>{SAAT}</code>, <code>{SALON}</code> alanları her kişinin kendi oturumuna göre otomatik dolar.</li>
                        <li><strong>Resim / Afiş Ekleme:</strong> <span class="wp-guide-mock">📎 Görsel / Afiş Ekle</span> ile afişi seçip kopyalayın; WhatsApp açılınca <span class="wp-kbd">Ctrl</span>+<span class="wp-kbd">V</span> ve <span class="wp-kbd">Enter</span> yapın — afiş ve yazı tek baloncukta gider.</li>
                    </ul>
                </div>

                <div class="wp-guide-card green">
                    <h4>5. Adım — Güvenle Gönderin, Arayın &amp; Toplu SMS Kopyalayın</h4>
                    <p>Her satırdaki yeşil butona (veya üstteki <span class="wp-guide-mock green">Sıradaki Bekleyeni Aç</span> tuşuna) basın; WhatsApp mesaj hazır açılır, sadece <span class="wp-kbd">Enter</span>'a basın. Öğrenciye (<code>Öğr. ✓</code>) ve veliye (<code>Veli ✓</code>) atılan mesajlar ayrı ayrı işaretlenir.</p>
                    <p><strong>Toplu SMS İçin:</strong> İstediğiniz grubu filtreleyip <span class="wp-guide-mock">📋 Numaraları Kopyala (SMS)</span> tuşuyla geçerli ve tekil numaraları tek tıkla kopyalayabilir, <span class="wp-guide-mock navy">💬 SMS &amp; Sayaç</span> penceresinden hazır SMS metinlerini alabilirsiniz.</p>
                    <p><strong>⚠️ Hat Güvenliği:</strong> Her gönderimden sonraki <strong>6 saniyelik geri sayıma</strong> uyun ve tek oturuşta <strong>30–40 kişiyi</strong> geçmeyin.</p>
                </div>

                <div class="wp-guide-card warn">
                    <h4>6. Adım — Kontenjan Analizi &amp; Gün Sonu Yedekleme</h4>
                    <ul class="wp-guide-list">
                        <li><strong>Kontenjan &amp; Okul Yoğunluğu:</strong> Üstteki <span class="wp-guide-mock navy">📊 Kontenjan &amp; Okul</span> butonuyla oturumların doluluk oranlarını ve en çok başvuru gelen liseleri tek ekranda inceleyebilirsiniz.</li>
                        <li><strong>Veri Güvenliği (Önemli):</strong> Notlar tarayıcıda otomatik saklanır; gün sonunda mutlaka <span class="wp-guide-mock navy">Excel İndir (.csv)</span> veya <span class="wp-guide-mock">Yedekle (.json)</span> ile bilgisayarınıza kaydedin.</li>
                    </ul>
                </div>

                <div style="text-align:right; margin-top:16px;">
                    <button type="button" class="wp-btn wp-btn-navy wp-btn-sm" data-wp-modal-kapat="wp-rehberModal">Anladım, Kapat</button>
                </div>
            </div>
        </div>

        <!-- MODAL 4: OTURUM KONTENJAN & OKUL ANALİZİ -->
        <div class="wp-modal-backdrop" id="wp-analizModal" data-wp-modal-perde="wp-analizModal">
            <div class="wp-modal-box wp-guide-modal-box">
                <div class="wp-modal-header">
                    <h3>📊 Oturum Kontenjan &amp; Okul Bazlı Başvuru Analizi</h3>
                    <button type="button" class="wp-modal-close" data-wp-modal-kapat="wp-analizModal">✕</button>
                </div>
                <div id="wp-analizIcerik"></div>
                <div style="text-align:right; margin-top:14px;">
                    <button type="button" class="wp-btn wp-btn-navy wp-btn-sm" data-wp-modal-kapat="wp-analizModal">Kapat</button>
                </div>
            </div>
        </div>

        <!-- MODAL 5: ELLE GİRİŞ FORMAT & KURALLAR REHBERİ -->
        <div class="wp-modal-backdrop" id="wp-formatModal" data-wp-modal-perde="wp-formatModal">
            <div class="wp-modal-box wp-guide-modal-box" style="max-width:720px;">
                <div class="wp-modal-header">
                    <h3>ℹ️ Elle / Kopyala-Yapıştır Liste Yazım Rehberi</h3>
                    <button type="button" class="wp-modal-close" data-wp-modal-kapat="wp-formatModal">✕</button>
                </div>

                <div class="wp-guide-intro">
                    Bu kutuya <strong>her satıra 1 kişi</strong> gelecek şekilde elle yazabilir veya Excel / Word / WhatsApp'tan doğrudan yapıştırabilirsiniz. <strong>Virgül koymanız zorunlu değildir</strong> — sadece boşluk bırakmanız bile yeterlidir.
                </div>

                <div class="wp-guide-card teal">
                    <h4>📱 1. Tek Numara ve İki Numara (Öğrenci / Veli Ayrımı)</h4>
                    <ul class="wp-guide-list">
                        <li><strong>Satırda 1 numara varsa:</strong> Üstte seçili olan moda (<span class="wp-guide-mock navy">🎓 Öğrenciye</span> veya <span class="wp-guide-mock teal">👨‍👩‍👧 Veliye</span>) göre kaydedilir.<br/>
                            <em>Örnek:</em> <code>Ayşe Yılmaz 11. Sınıf 0500 111 22 33</code> veya sadece <code>05001112233</code></li>
                        <li><strong>Satırda 2 numara varsa:</strong> Sistem otomatik olarak <strong>1. numarayı Öğrenci GSM</strong>, <strong>2. numarayı Veli Telefonu</strong> olarak ayırır.<br/>
                            <em>Örnek:</em> <code>Ali Demir, 10. Sınıf, 0500 111 22 33, 0500 444 55 66</code></li>
                        <li><strong>İsteğe bağlı:</strong> Tek numaranın yanına <code>veli</code> yazarsanız (ör. <code>Mehmet Bey veli 0500...</code>) üstteki mod ne olursa olsun Veliye eklenir.</li>
                    </ul>
                </div>

                <div class="wp-guide-card blue">
                    <h4>🎓 2. Esnek Sınıf Algılama (Nokta veya Harf Eksik Olsa Bile!)</h4>
                    <p>Sınıf bilgisini <code>10. Sınıf</code>, <code>10.sınıf</code>, <code>10.sınf</code>, <code>10.snf</code>, <code>10 sınıf</code>, <code>10sınıf</code>, <code>10.</code>, <code>10</code> veya <code>mezun</code> şeklinde nasıl yazarsanız yazın sistem doğru sınıfı algılar ve öğrenci adının içinden temizler.</p>
                </div>

                <div class="wp-guide-card green">
                    <h4>✅ 3. Geçerli Telefon Formatları &amp; Hata Koruması</h4>
                    <ul class="wp-guide-list">
                        <li><strong>Tüm formatlar kabul edilir:</strong> <code>05XX XXX XX XX</code>, <code>05XXXXXXXXX</code>, <code>5XXXXXXXXX</code>, <code>+905XXXXXXXXX</code>.</li>
                        <li><strong>Eksik hane koruması:</strong> Bir numarada 1 hane bile eksikse o satır <strong>silinmez</strong>; düzgün satırlar eklenir, sadece hatalı satır kutuda bırakılıp kırmızı uyarıyla gösterilir.</li>
                        <li><strong>Mükerrer temizliği:</strong> Aynı numara listede zaten varsa ikinci kez eklenmez.</li>
                    </ul>
                </div>

                <div class="wp-guide-card amber">
                    <h4>📥 4. Excel (.xlsx / .csv) Yükleme &amp; Sütun Kuralları</h4>
                    <ul class="wp-guide-list">
                        <li><strong>Sütun sırası önemli değildir!</strong> Sistem 1. satırdaki başlık adlarına bakarak sütunları otomatik eşleştirir.</li>
                        <li><strong>Tanınan örnek başlıklar:</strong> <code>Öğrenci Adı Soyadı</code> / <code>Adı</code> / <code>Soyadı</code> / <code>full_name</code> • <code>Öğrenci GSM</code> / <code>GSM</code> / <code>Cep Telefonu</code> / <code>phone_number</code> • <code>Veli Adı Soyadı</code> • <code>Veli Telefon</code> • <code>Sınıf</code> • <code>Kurum</code> • <code>Alan</code> • <code>Okul Adı</code>.</li>
                        <li><strong>Başlıksız Excel'de bile çalışır:</strong> 1. satırda başlık yoksa sistem her satırdan telefon numaralarını, isimleri ve sınıfı otomatik ayıklar.</li>
                        <li><strong>Hazır Şablon:</strong> Kendi listenizi oluşturmak için <button type="button" class="wp-btn wp-btn-navy wp-btn-xs" data-wp-eylem="ornekSablonIndir" style="vertical-align:middle;">📄 Örnek Şablon İndir</button> butonuna basıp Excel'de doldurduktan sonra panele sürükleyebilirsiniz.</li>
                    </ul>
                </div>

                <div style="text-align:right; margin-top:14px;">
                    <button type="button" class="wp-btn wp-btn-navy wp-btn-sm" data-wp-modal-kapat="wp-formatModal">Anladım, Kapat</button>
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
            const hedefBtn = e.target.closest('[data-wp-hedef]');
            if (hedefBtn) {
                hedefTipAyarla(hedefBtn.dataset.wpHedef);
                return;
            }
            const m1Btn = e.target.closest('[data-wp-satir-m1]');
            if (m1Btn) {
                satirMesajGonder(m1Btn.dataset.wpSatirM1, 1, 'ogrenci');
                return;
            }
            const m2Btn = e.target.closest('[data-wp-satir-m2]');
            if (m2Btn) {
                satirMesajGonder(m2Btn.dataset.wpSatirM2, 2, 'ogrenci');
                return;
            }
            const veliBtn = e.target.closest('[data-wp-satir-veli]');
            if (veliBtn) {
                satirMesajGonder(veliBtn.dataset.wpSatirVeli, 1, 'veli');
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
                numaralariKopyala,
                excelIndir,
                listeyeEkle: listeyeEkleYapilandan,
                ornekTest: ornekTestDoldur,
                ornekSablonIndir,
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
            } else if (t.id === 'wp-filtreKurum' || t.id === 'wp-filtreSinif' || t.id === 'wp-filtreAlan' || t.id === 'wp-filtreDurum') {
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
            } else if (t.id === 'wp-topluVeri') {
                t.classList.remove('hata-kenar');
                const h = el('wp-topluHata');
                if (h) h.style.display = 'none';
            } else if (t.id === 'wp-smsMetin') {
                smsSayacGuncelle();
            }
        });

        kap.addEventListener('dragover', (e) => {
            const dz = e.target.closest('#wp-csvDropzone');
            if (dz) { e.preventDefault(); dz.classList.add('dragover'); }
        });
        kap.addEventListener('dragleave', (e) => {
            const dz = e.target.closest('#wp-csvDropzone');
            if (dz) dz.classList.remove('dragover');
        });
        kap.addEventListener('drop', (e) => {
            const dz = e.target.closest('#wp-csvDropzone');
            if (!dz) return;
            e.preventDefault();
            dz.classList.remove('dragover');
            const file = e.dataTransfer.files[0];
            if (file) dosyaIsle(file);
        });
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
        try { oturumOzeti = JSON.parse(localStorage.getItem(LS_OTURUMLAR) || '[]'); } catch (_) { oturumOzeti = []; }
        try { listeKunye = JSON.parse(localStorage.getItem(LS_KUNYE) || 'null'); } catch (_) { listeKunye = null; }
        oturumdaYuklendi = false;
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
