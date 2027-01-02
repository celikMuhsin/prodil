/**
 * Prodil Eğitim Portalı - Faz 4: ÖSYM Kapsama Oranı, 8 Başarı Rozeti,
 * Haftanın Görevi Çubuğu, Kurum Duyuru Bandı & Veli WhatsApp Başarı Karnesi
 */
(function () {
  const SUPABASE_URL = 'https://pcmrtzhopgmgipkztbyv.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_t2KAWMvkEEJfFmti4We8KQ_j_7ep75G';
  let sb = null;

  const MODE_LABELS = {
    cloze: 'Sınav (Cloze)',
    vocab: 'Kelime',
    syn: 'Eş Anlam',
    ant: 'Zıt Anlam',
    spell: 'Benzer Yazım',
    pvprep: 'Phrasal Verb Edatı',
    conjdir: 'Bağlaç & Edat Yönü',
    wordfam: 'Kelime Ailesi',
    colloc: 'ÖSYM Kalıp',
    sprint: '60 Sn Hız Testi',
    weak: 'Yanlışlarım'
  };

  function getClient() {
    if (!sb && window.supabase && window.supabase.createClient) {
      sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
    }
    return sb;
  }

  function esc(s) {
    return String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  }

  /**
   * Frekans ağırlıklı ÖSYM akademik kelime kapsama oranı.
   * YDT_RADAR yüklüyse gerçek frekans toplamını hesaplar; kurumsal panelde
   * YDT_RADAR yüklü olmadığı için bilinen kelime sayısından tahmini eğri kullanır.
   */
  function calcOsymCoverage(knownMap, knownCountFallback = 0) {
    const words = window.YDT_RADAR && Array.isArray(window.YDT_RADAR.words) ? window.YDT_RADAR.words : [];
    const hasFull = words.length > 500;
    if (hasFull && knownMap && typeof knownMap === 'object') {
      let totalFreq = 0;
      let knownFreq = 0;
      for (let i = 0; i < words.length; i++) {
        const w = words[i];
        if (!w || w.sw) continue;
        const f = Math.max(0, Number(w.t) || 0);
        totalFreq += f;
        if (knownMap[w.l]) knownFreq += f;
      }
      const pct = totalFreq > 0 ? Math.min(100, Math.round((knownFreq / totalFreq) * 1000) / 10) : 0;
      return { pct, estimated: false };
    }
    const kc = Math.max(0, Number(knownCountFallback || (knownMap ? Object.keys(knownMap).length : 0)) || 0);
    // Zipf yaklaşımı: ilk 1000 kelime metinlerin ~%60'ını, 3000 kelime ~%82'sini kapsar
    const pct = kc === 0 ? 0 : Math.min(99, Math.round((Math.log(1 + kc / 160) / Math.log(1 + 7626 / 160)) * 1000) / 10);
    return { pct, estimated: true };
  }

  function computeBadges(statsObj, knownCount = 0, duelWins = 0) {
    const st = statsObj || {};
    const secs = st.sections || {};
    const verified = Number(st.verified_count || (st.verified_words ? Object.keys(st.verified_words).length : 0));
    const streak = Number(st.streak_days || 0);
    const sprint = Number(st.sprint_best || 0);
    const conj = Number(secs.conj || 0);
    const pv = Number(secs.pv || 0);
    const wins = Number(duelWins || 0);
    const known = Number(knownCount || secs.words || 0);

    const all = [
      { id: 'streak7', icon: '🔥', label: '7 Günlük Seri', desc: '7 gün kesintisiz çalış', earned: streak >= 7 },
      { id: 'sprint20', icon: '⚡', label: 'Sprint Canavarı', desc: '60 sn testte 20+ doğru', earned: sprint >= 20 },
      { id: 'duel1', icon: '⚔️', label: 'İlk Zafer', desc: '1 düello kazan', earned: wins >= 1 },
      { id: 'duel5', icon: '🏆', label: 'Düello Şampiyonu', desc: '5 düello kazan', earned: wins >= 5 },
      { id: 'conj40', icon: '🔗', label: 'Bağlaç Ustası', desc: '40+ bağlaç öğren', earned: conj >= 40 },
      { id: 'pv80', icon: '🚀', label: 'Phrasal Ustası', desc: '80+ phrasal verb öğren', earned: pv >= 80 },
      { id: 'ver250', icon: '✅', label: '250 Doğrulanmış', desc: 'Testte 250 farklı kelime bil', earned: verified >= 250 },
      { id: 'words1k', icon: '📚', label: '1.000 Kelime', desc: '1.000 kelimeye ulaş', earned: known >= 1000 }
    ];
    return { earned: all.filter(b => b.earned), all };
  }

  function injectStyles() {
    if (document.getElementById('pke-styles')) return;
    const st = document.createElement('style');
    st.id = 'pke-styles';
    st.textContent = `
      .pke-bars{max-width:80rem;margin:10px auto 0;padding:0 16px;display:grid;gap:8px;font-family:Inter,system-ui,-apple-system,sans-serif}
      .pke-ann{background:linear-gradient(90deg,#07264D,#1e40af);color:#fff;border-radius:12px;padding:9px 14px;display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:12.5px;font-weight:600;box-shadow:0 4px 14px rgba(7,38,77,.14)}
      .pke-ann button{background:rgba(255,255,255,.16);color:#fff;border:none;border-radius:6px;width:24px;height:24px;cursor:pointer;font-size:14px;flex-shrink:0}
      .pke-task{background:#fff;border:1.5px solid #bfdbfe;border-radius:12px;padding:10px 14px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;box-shadow:0 2px 10px rgba(15,23,42,.04)}
      .pke-task.done{border-color:#86efac;background:#f0fdf4}
      .pke-task-title{font-size:12.5px;font-weight:800;color:#07264D}
      .pke-task-sub{font-size:11px;color:#64748b;margin-top:2px}
      .pke-task-prog{min-width:160px;flex:0 1 230px}
      .pke-task-bar{height:7px;background:#e2e8f0;border-radius:999px;overflow:hidden;margin-top:4px}
      .pke-task-fill{height:100%;background:#1d4ed8;border-radius:999px}
      .pke-task.done .pke-task-fill{background:#16a34a}
      .pke-overlay{position:fixed;inset:0;z-index:10050;background:rgba(15,23,42,.68);backdrop-filter:blur(3px);display:flex;align-items:center;justify-content:center;padding:16px;font-family:Inter,system-ui,-apple-system,sans-serif}
      .pke-modal{background:#fff;border:1px solid #e2e8f0;border-radius:16px;box-shadow:0 20px 50px rgba(15,23,42,.28);width:100%;max-width:520px;overflow:hidden;color:#0f172a}
      .pke-head{background:#059669;color:#fff;padding:14px 18px;display:flex;align-items:center;justify-content:space-between}
      .pke-head h3{margin:0;font-size:15px;font-weight:800}
      .pke-close{background:rgba(255,255,255,.2);color:#fff;border:none;border-radius:8px;width:28px;height:28px;font-size:17px;cursor:pointer}
      .pke-body{padding:16px 18px}
      .pke-ta{width:100%;box-sizing:border-box;min-height:190px;padding:12px;border:1px solid #cbd5e1;border-radius:12px;font-size:13px;line-height:1.5;font-family:inherit;resize:vertical}
      .pke-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
      .pke-btn{flex:1;min-width:140px;border:none;border-radius:10px;padding:10px 14px;font-size:12.5px;font-weight:700;cursor:pointer;text-align:center;text-decoration:none}
      .pke-btn-wp{background:#16a34a;color:#fff}
      .pke-btn-wp:hover{background:#15803d}
      .pke-btn-copy{background:#07264D;color:#fff}
      .pke-btn-copy:hover{background:#0b3569}
      .pke-btn-review{background:#7c3aed;color:#fff;border:none;border-radius:10px;padding:7px 12px;font-size:12px;font-weight:700;cursor:pointer;white-space:nowrap}
      .pke-btn-review:hover{background:#6d28d9}
      .pke-sr-opt{display:block;width:100%;text-align:left;padding:10px 13px;border-radius:11px;border:1.5px solid #cbd5e1;background:#fff;font-size:13px;font-weight:600;color:#0f172a;cursor:pointer;margin-bottom:8px}
      .pke-sr-opt:hover{border-color:#7c3aed;background:#f5f3ff}
      .pke-sr-opt.ok{background:#dcfce7;border-color:#16a34a;color:#14532d}
      .pke-sr-opt.bad{background:#fee2e2;border-color:#dc2626;color:#7f1d1d}
    `;
    document.head.appendChild(st);
  }

  function safeParse(k) {
    try { return JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch (_) { return {}; }
  }

  function computeTaskProgress(task) {
    const st = safeParse('prodil_xray_stats_v1');
    const knownCnt = Object.keys(safeParse('ydtKnown')).length;
    const secs = st.sections || {};
    const target = Math.max(1, Number(task.hedef_sayi) || 1);
    let cur = 0;
    if (task.hedef_tur === 'words') cur = knownCnt;
    else if (task.hedef_tur === 'pv') cur = Number(secs.pv || Object.keys(safeParse('ydtPvKnown')).length || 0);
    else if (task.hedef_tur === 'conj') cur = Number(secs.conj || Object.keys(safeParse('ydtConjKnown')).length || 0);
    else if (task.hedef_tur === 'duel') cur = Number(st.duel_played || 0);
    else cur = Number(st.tests?.total_q || 0);
    return { cur, target, pct: Math.min(100, Math.round((cur / target) * 100)) };
  }

  async function renderTopBars(user) {
    const hero = document.querySelector('.hero-mesh');
    if (!hero) return;
    injectStyles();
    const client = getClient();
    if (!client) return;

    let wrap = document.getElementById('prodilTopBars');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.id = 'prodilTopBars';
      wrap.className = 'pke-bars';
      hero.parentNode.insertBefore(wrap, hero.nextSibling);
    }

    let html = '';

    // 1. Kurum Duyuru Bandı (herkese açık, sessiz hata yutma)
    try {
      if (!sessionStorage.getItem('prodil_ann_closed')) {
        const { data: ann } = await client.from('duyurular').select('mesaj, aktif').eq('id', 1).maybeSingle();
        if (ann && ann.aktif && String(ann.mesaj || '').trim()) {
          html += `<div class="pke-ann" id="pkeAnnBar">
            <span>📢 ${esc(ann.mesaj)}</span>
            <button type="button" id="pkeAnnClose" title="Kapat">×</button>
          </div>`;
        }
      }
    } catch (_) {}

    // 2. Haftanın Görevi / Ödevi (giriş yapmış öğrenci)
    if (user) {
      try {
        const { data: tasks } = await client
          .from('gorevler')
          .select('id, baslik, hedef_tur, hedef_sayi, son_tarih')
          .eq('aktif', true)
          .order('created_at', { ascending: false })
          .limit(1);
        const task = tasks && tasks[0];
        if (task) {
          const p = computeTaskProgress(task);
          const done = p.pct >= 100;
          const dtTxt = task.son_tarih ? `Son tarih: ${new Date(task.son_tarih).toLocaleDateString('tr-TR')}` : 'Haftalık Görev';
          html += `<div class="pke-task ${done ? 'done' : ''}">
            <div>
              <div class="pke-task-title">${done ? '✅' : '🎯'} ${esc(task.baslik)}</div>
              <div class="pke-task-sub">${esc(dtTxt)}</div>
            </div>
            <div class="pke-task-prog">
              <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:700;color:${done ? '#15803d' : '#1e3a8a'}">
                <span>${done ? 'Tamamlandı!' : 'İlerleme'}</span>
                <span>${p.cur.toLocaleString('tr-TR')} / ${p.target.toLocaleString('tr-TR')} (%${p.pct})</span>
              </div>
              <div class="pke-task-bar"><div class="pke-task-fill" style="width:${p.pct}%"></div></div>
            </div>
          </div>`;
        }
      } catch (_) {}
    }

    // 3. Akıllı Tekrar çubuğu (giriş yapmış + kelime havuzu yüklüyse)
    if (user && window.YDT_RADAR && Array.isArray(window.YDT_RADAR.words)) {
      const weakCnt = Object.keys(safeParse('ydtWeakWords')).length;
      const knownCnt = Object.keys(safeParse('ydtKnown')).length;
      if (weakCnt > 0 || knownCnt >= 4) {
        html += `<div class="pke-task" style="border-color:#ddd6fe;background:#f5f3ff">
          <div>
            <div class="pke-task-title" style="color:#5b21b6">🔁 Akıllı Tekrar — Bugünün 15 Kelimesi</div>
            <div class="pke-task-sub">${weakCnt > 0 ? `${weakCnt} yanlış kelimenden öncelikli tekrar (+10 XP / doğru)` : 'Öğrendiğin kelimelerden hızlı hafıza tazeleme'}</div>
          </div>
          <button type="button" class="pke-btn-review" id="pkeSmartRevBtn">Hemen Tekrar Et</button>
        </div>`;
      }
    }

    wrap.innerHTML = html;
    wrap.style.display = html ? 'grid' : 'none';
    const srBtn = document.getElementById('pkeSmartRevBtn');
    if (srBtn) srBtn.onclick = openSmartReview;
    const closeBtn = document.getElementById('pkeAnnClose');
    if (closeBtn) {
      closeBtn.onclick = () => {
        try { sessionStorage.setItem('prodil_ann_closed', '1'); } catch (_) {}
        const bar = document.getElementById('pkeAnnBar');
        if (bar) bar.remove();
        if (!wrap.children.length) wrap.style.display = 'none';
      };
    }
  }

  function openParentReport(row) {
    injectStyles();
    const r = row || {};
    const st = (r.prog && r.prog.stats) || {};
    const knownCnt = Number(r.prog?.known_count ?? st.sections?.words ?? 0);
    const verifiedCnt = Number(st.verified_count || 0);
    const streak = Number(st.streak_days || 0);
    const sprint = Number(r.prog?.sprint_best ?? st.sprint_best ?? 0);
    const totalQ = Number(st.tests?.total_q || 0);
    const totalOk = Number(st.tests?.total_ok || 0);
    const acc = totalQ ? Math.round((totalOk / totalQ) * 100) : 0;
    const cov = calcOsymCoverage(r.prog?.known_words || null, knownCnt);

    // En zayıf test türünü bul
    let weakestLine = '';
    const byMode = st.tests?.by_mode || {};
    const modeArr = Object.keys(byMode)
      .map(k => ({ k, q: Number(byMode[k]?.q) || 0, ok: Number(byMode[k]?.ok) || 0 }))
      .filter(x => x.q >= 3)
      .map(x => ({ ...x, pct: Math.round((x.ok / x.q) * 100) }))
      .sort((a, b) => a.pct - b.pct);
    if (modeArr.length) {
      const w = modeArr[0];
      weakestLine = `\n🎯 Önerilen Odak: ${MODE_LABELS[w.k] || w.k} (%${w.pct} doğruluk)`;
    }

    const name = r.ad_soyad || 'Öğrencimiz';
    const karneLink = r.karne_token ? `https://prodil.net/veli-karne.html?t=${r.karne_token}` : '';
    const msg = `Sayın Velimiz, merhaba.

📊 *${name} — Prodil Eğitim Portalı Gelişim Özeti*
• Öğrenilen Kelime: ${knownCnt.toLocaleString('tr-TR')} / 7.626
• Testlerle Doğrulanmış: ${verifiedCnt.toLocaleString('tr-TR')} kelime
• ÖSYM Metin Kapsama Oranı: ~%${cov.pct}
• Çözülen Soru: ${totalQ.toLocaleString('tr-TR')} (${totalQ ? `%${acc} başarı` : 'henüz test yok'})
• Kesintisiz Çalışma Serisi: ${streak} gün 🔥
• 60 Sn Hız Testi Rekoru: ${sprint} doğru ⚡${weakestLine}${karneLink ? `\n\n🔗 *Online Gelişim Karnesi:*\n${karneLink}` : ''}

Düzenli çalışmalarından dolayı öğrencimizi tebrik eder, başarılarının devamını dileriz.
— *PRODİL Language Center*`;

    let ov = document.getElementById('pkeReportOverlay');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'pkeReportOverlay';
      ov.className = 'pke-overlay';
      document.body.appendChild(ov);
      ov.onclick = (e) => { if (e.target === ov) ov.style.display = 'none'; };
    }
    ov.style.display = 'flex';
    ov.innerHTML = `
      <div class="pke-modal">
        <div class="pke-head">
          <h3>📲 Veli WhatsApp Başarı Karnesi</h3>
          <button type="button" class="pke-close" id="pkeRepClose">×</button>
        </div>
        <div class="pke-body">
          <textarea class="pke-ta" id="pkeRepText">${esc(msg)}</textarea>
          <div class="pke-actions">
            <button type="button" class="pke-btn pke-btn-copy" id="pkeRepCopy">📋 Mesajı Kopyala</button>
            <a class="pke-btn pke-btn-wp" id="pkeRepWp" href="https://wa.me/?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">📲 WhatsApp'ta Aç</a>
            ${r.karne_token ? `<a class="pke-btn" style="background:#0369a1;color:#fff" href="veli-karne.html?t=${encodeURIComponent(r.karne_token)}" target="_blank" rel="noopener">🔗 Online Karneyi Aç</a>` : ''}
          </div>
          <div id="pkeRepStatus" style="margin-top:8px;font-size:12px;font-weight:700;color:#059669"></div>
        </div>
      </div>
    `;
    const ta = ov.querySelector('#pkeRepText');
    const wpLink = ov.querySelector('#pkeRepWp');
    const status = ov.querySelector('#pkeRepStatus');
    ta.oninput = () => { wpLink.href = `https://wa.me/?text=${encodeURIComponent(ta.value)}`; };
    ov.querySelector('#pkeRepClose').onclick = () => { ov.style.display = 'none'; };
    ov.querySelector('#pkeRepCopy').onclick = async () => {
      try {
        await navigator.clipboard.writeText(ta.value);
        status.textContent = '✓ Mesaj panoya kopyalandı!';
      } catch (_) {
        ta.select();
        document.execCommand('copy');
        status.textContent = '✓ Mesaj kopyalandı!';
      }
    };
  }

  function shortTr(tr) {
    if (!tr) return '';
    return String(tr).split(/\.\s+/)[0].replace(/\s*\([^)]*\)/g, '').split(/[;,]/).map(x => x.trim()).filter(Boolean).slice(0, 2).join(', ');
  }

  function openSmartReview() {
    injectStyles();
    const allWords = (window.YDT_RADAR && Array.isArray(window.YDT_RADAR.words))
      ? window.YDT_RADAR.words.filter(w => w && !w.sw && w.tr && shortTr(w.tr).length >= 2)
      : [];
    if (allWords.length < 4) return;

    const weakMap = safeParse('ydtWeakWords');
    const knownMap = safeParse('ydtKnown');
    const pool = [];
    const seen = new Set();

    // 1. Önce en çok yanılınan kelimeler
    Object.values(weakMap)
      .filter(x => x && x.word && shortTr(x.tr).length >= 2)
      .sort((a, b) => (Number(b.miss) || 1) - (Number(a.miss) || 1))
      .forEach(x => {
        if (pool.length < 15 && !seen.has(x.word)) {
          seen.add(x.word);
          pool.push({ word: x.word, tr: shortTr(x.tr), isWeak: true });
        }
      });

    // 2. Kalan yerleri öğrenilen (veya en kritik) kelimelerle tamamla
    const knownList = allWords.filter(w => knownMap[w.l] && !seen.has(w.l)).sort(() => Math.random() - 0.5);
    for (const w of knownList) {
      if (pool.length >= 15) break;
      seen.add(w.l);
      pool.push({ word: w.l, tr: shortTr(w.tr), isWeak: false });
    }
    if (!pool.length) {
      for (const w of allWords.slice(0, 15)) pool.push({ word: w.l, tr: shortTr(w.tr), isWeak: false });
    }

    const qs = pool.map(item => {
      const opts = [item.tr];
      let g = 0;
      while (opts.length < 4 && g < 60) {
        g++;
        const cand = allWords[Math.floor(Math.random() * allWords.length)];
        const m = shortTr(cand.tr);
        if (cand.l !== item.word && m.length >= 2 && !opts.includes(m)) opts.push(m);
      }
      opts.sort(() => Math.random() - 0.5);
      return { ...item, opts };
    });

    let ov = document.getElementById('pkeReviewOverlay');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'pkeReviewOverlay';
      ov.className = 'pke-overlay';
      document.body.appendChild(ov);
      ov.onclick = (e) => { if (e.target === ov) ov.style.display = 'none'; };
    }
    ov.style.display = 'flex';
    let idx = 0, right = 0, locked = false;

    function draw() {
      if (idx >= qs.length) {
        ov.innerHTML = `<div class="pke-modal">
          <div class="pke-head" style="background:#5b21b6"><h3>🔁 Akıllı Tekrar Tamamlandı!</h3><button type="button" class="pke-close" id="pkeSrClose">×</button></div>
          <div class="pke-body" style="text-align:center">
            <div style="font-size:38px">🎉</div>
            <h3 style="margin:6px 0;color:#07264D;font-size:20px">${right} / ${qs.length} Doğru</h3>
            <p style="font-size:13px;color:#475569;margin-bottom:14px">Hafızan tazelendi ve puanların haftalık XP ligine eklendi!</p>
            <button type="button" class="pke-btn pke-btn-copy" id="pkeSrDone" style="width:100%">Kapat</button>
          </div>
        </div>`;
        ov.querySelector('#pkeSrClose').onclick = () => { ov.style.display = 'none'; };
        ov.querySelector('#pkeSrDone').onclick = () => { ov.style.display = 'none'; };
        return;
      }
      const q = qs[idx];
      ov.innerHTML = `<div class="pke-modal">
        <div class="pke-head" style="background:#5b21b6"><h3>🔁 Akıllı Tekrar (${idx + 1} / ${qs.length})</h3><button type="button" class="pke-close" id="pkeSrClose">×</button></div>
        <div class="pke-body">
          <div style="text-align:center;margin-bottom:12px">
            ${q.isWeak ? '<span style="display:inline-block;padding:2px 8px;border-radius:999px;background:#fef2f2;color:#b91c1c;font-size:11px;font-weight:700;margin-bottom:6px">⚠️ Yanlış Kelimenden (+10 XP)</span>' : '<span style="display:inline-block;padding:2px 8px;border-radius:999px;background:#eff6ff;color:#1d4ed8;font-size:11px;font-weight:700;margin-bottom:6px">Hafıza Tazeleme</span>'}
            <div style="font-size:26px;font-weight:900;color:#07264D">${esc(q.word)}</div>
          </div>
          <div>${q.opts.map((o, oi) => `<button type="button" class="pke-sr-opt" data-sroi="${oi}">${esc(o)}</button>`).join('')}</div>
        </div>
      </div>`;
      ov.querySelector('#pkeSrClose').onclick = () => { ov.style.display = 'none'; };
      ov.querySelectorAll('[data-sroi]').forEach(btn => {
        btn.onclick = () => {
          if (locked) return;
          locked = true;
          const ok = q.opts[Number(btn.dataset.sroi)] === q.tr;
          if (ok) {
            right++;
            btn.classList.add('ok');
            if (q.isWeak) {
              const wm = safeParse('ydtWeakWords');
              if (wm[q.word]) { delete wm[q.word]; try { localStorage.setItem('ydtWeakWords', JSON.stringify(wm)); } catch (_) {} }
            }
          } else {
            btn.classList.add('bad');
            ov.querySelectorAll('[data-sroi]').forEach(b => { if (q.opts[Number(b.dataset.sroi)] === q.tr) b.classList.add('ok'); });
          }
          if (window.ProdilAuth && window.ProdilAuth.recordTestAnswer) {
            window.ProdilAuth.recordTestAnswer(q.isWeak ? 'weak' : 'vocab', { trackKey: { word: q.word } }, ok);
          }
          setTimeout(() => { idx++; locked = false; draw(); }, 550);
        };
      });
    }
    draw();
  }

  window.ProdilExtras = { calcOsymCoverage, computeBadges, renderTopBars, openParentReport, openSmartReview };
})();
