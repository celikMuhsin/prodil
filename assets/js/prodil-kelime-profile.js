/**
 * Prodil Eğitim Portalı - Faz 2: Öğrenci Profili, Şifre Değiştirme & Sıkıştırılmış Avatar Sistemi
 * Hem osym-cikmis-kelimeler.html hem kurumsal-giris.html tarafından kullanılır.
 */
(function () {
  const SUPABASE_URL = 'https://pcmrtzhopgmgipkztbyv.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_t2KAWMvkEEJfFmti4We8KQ_j_7ep75G';
  const STATS_KEY = 'prodil_xray_stats_v1';
  let sb = null;

  const AVATAR_PRESETS = [
    { id: 'owl', emoji: '🦉', label: 'Bilge Baykuş', bg: 'linear-gradient(135deg,#07264D,#1d4ed8)' },
    { id: 'rocket', emoji: '🚀', label: 'Roket', bg: 'linear-gradient(135deg,#4f46e5,#06b6d4)' },
    { id: 'lion', emoji: '🦁', label: 'Aslan', bg: 'linear-gradient(135deg,#b45309,#f59e0b)' },
    { id: 'book', emoji: '📚', label: 'Kitap Kurdu', bg: 'linear-gradient(135deg,#0f766e,#10b981)' },
    { id: 'crown', emoji: '👑', label: 'Kral', bg: 'linear-gradient(135deg,#7c3aed,#ec4899)' },
    { id: 'lightning', emoji: '⚡', label: 'Şimşek', bg: 'linear-gradient(135deg,#0369a1,#38bdf8)' },
    { id: 'compass', emoji: '🧭', label: 'Pusula', bg: 'linear-gradient(135deg,#334155,#64748b)' },
    { id: 'star', emoji: '🌟', label: 'Yıldız', bg: 'linear-gradient(135deg,#be123c,#fb7185)' },
    { id: 'trophy', emoji: '🏆', label: 'Şampiyon', bg: 'linear-gradient(135deg,#ca8a04,#facc15)' },
    { id: 'fox', emoji: '🦊', label: 'Tilki', bg: 'linear-gradient(135deg,#c2410c,#fb923c)' },
    { id: 'eagle', emoji: '🦅', label: 'Kartal', bg: 'linear-gradient(135deg,#1e3a8a,#3b82f6)' },
    { id: 'grad', emoji: '🎓', label: 'Mezun', bg: 'linear-gradient(135deg,#07264D,#059669)' }
  ];

  function getClient() {
    if (!sb && window.supabase && window.supabase.createClient) {
      sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
    }
    return sb;
  }

  function esc(s) {
    return String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  }

  function findPreset(id) {
    return AVATAR_PRESETS.find(p => p.id === id) || AVATAR_PRESETS[0];
  }

  function renderAvatarHtml(profile, sizePx = 32) {
    const p = profile || {};
    const preset = findPreset(p.avatar_preset);
    const fs = Math.max(11, Math.round(sizePx * 0.52));
    const baseStyle = `width:${sizePx}px;height:${sizePx}px;border-radius:999px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;overflow:hidden;vertical-align:middle`;
    if (p.avatar_url) {
      const fallbackEmoji = esc(preset.emoji);
      return `<span style="${baseStyle};background:${preset.bg};font-size:${fs}px"><img src="${esc(p.avatar_url)}" alt="" style="width:100%;height:100%;object-fit:cover;display:block" onerror="this.remove();this.parentNode.textContent='${fallbackEmoji}'"></span>`;
    }
    return `<span style="${baseStyle};background:${preset.bg};font-size:${fs}px;line-height:1" title="${esc(preset.label)}">${preset.emoji}</span>`;
  }

  function compressToWebP(file) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type || !file.type.startsWith('image/')) {
        reject(new Error('Lütfen geçerli bir görsel dosyası (JPG, PNG veya WebP) seçin.'));
        return;
      }
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        try {
          const size = 128;
          const canvas = document.createElement('canvas');
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d');
          const minSide = Math.min(img.width, img.height);
          const sx = (img.width - minSide) / 2;
          const sy = (img.height - minSide) / 2;
          ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
          URL.revokeObjectURL(url);

          canvas.toBlob((blob) => {
            if (blob && blob.type === 'image/webp') {
              resolve({ blob, ext: 'webp', mime: 'image/webp', kb: (blob.size / 1024).toFixed(1) });
              return;
            }
            canvas.toBlob((jpgBlob) => {
              if (!jpgBlob) {
                reject(new Error('Görsel sıkıştırılamadı.'));
                return;
              }
              resolve({ blob: jpgBlob, ext: 'jpg', mime: 'image/jpeg', kb: (jpgBlob.size / 1024).toFixed(1) });
            }, 'image/jpeg', 0.78);
          }, 'image/webp', 0.78);
        } catch (err) {
          URL.revokeObjectURL(url);
          reject(err);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('Görsel dosyası okunamadı.'));
      };
      img.src = url;
    });
  }

  function getRank(knownCount) {
    if (knownCount >= 3500) return { label: 'ÖSYM Efsanesi', color: '#7c3aed', bg: '#f5f3ff', icon: '👑' };
    if (knownCount >= 1500) return { label: 'YDT Ustası', color: '#0369a1', bg: '#e0f2fe', icon: '🦅' };
    if (knownCount >= 500) return { label: 'Kelime Avcısı', color: '#047857', bg: '#ecfdf5', icon: '🏹' };
    if (knownCount >= 100) return { label: 'Çırak', color: '#b45309', bg: '#fffbeb', icon: '⚡' };
    return { label: 'Başlangıç', color: '#475569', bg: '#f1f5f9', icon: '🌱' };
  }

  function safeParse(key) {
    try { return JSON.parse(localStorage.getItem(key) || '{}') || {}; } catch (_) { return {}; }
  }

  function injectStyles() {
    if (document.getElementById('pkp-styles')) return;
    const st = document.createElement('style');
    st.id = 'pkp-styles';
    st.textContent = `
      .pkp-overlay{position:fixed;inset:0;z-index:9999;background:rgba(15,23,42,.65);backdrop-filter:blur(3px);display:flex;align-items:flex-start;justify-content:center;padding:84px 16px 24px;overflow-y:auto;font-family:Inter,system-ui,-apple-system,sans-serif}
      .pkp-modal{background:#fff;border:1px solid #e2e8f0;border-radius:18px;box-shadow:0 20px 50px rgba(15,23,42,.25);width:100%;max-width:720px;overflow:hidden;color:#0f172a}
      .pkp-head{background:#07264D;color:#fff;padding:16px 20px;display:flex;align-items:center;justify-content:space-between;gap:12px}
      .pkp-head-left{display:flex;align-items:center;gap:12px;min-width:0}
      .pkp-head h3{margin:0;font-size:16px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .pkp-head p{margin:2px 0 0;font-size:11.5px;color:#bfdbfe}
      .pkp-close{background:rgba(255,255,255,.16);color:#fff;border:none;border-radius:8px;width:30px;height:30px;font-size:18px;line-height:1;cursor:pointer;flex-shrink:0}
      .pkp-close:hover{background:rgba(255,255,255,.28)}
      .pkp-tabs{display:flex;gap:6px;padding:10px 18px;border-bottom:1px solid #e2e8f0;background:#f8fafc;overflow-x:auto}
      .pkp-tab{border:none;background:transparent;color:#475569;font-size:12.5px;font-weight:700;padding:8px 12px;border-radius:10px;cursor:pointer;white-space:nowrap}
      .pkp-tab:hover{background:#e2e8f0;color:#0f172a}
      .pkp-tab.active{background:#07264D;color:#fff}
      .pkp-body{padding:18px 20px}
      .pkp-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;margin-bottom:16px}
      .pkp-kpi{border:1px solid #e2e8f0;border-radius:12px;padding:11px;background:#f8fafc}
      .pkp-kpi .lbl{font-size:11px;color:#64748b;font-weight:600}
      .pkp-kpi .val{font-size:19px;font-weight:800;color:#07264D;margin-top:3px}
      .pkp-kpi .sub{font-size:10.5px;color:#64748b;margin-top:2px}
      .pkp-bar-row{margin-bottom:10px}
      .pkp-bar-row:last-child{margin-bottom:0}
      .pkp-bar-top{display:flex;justify-content:space-between;font-size:12px;font-weight:600;margin-bottom:4px;color:#334155}
      .pkp-bar-bg{height:8px;background:#e2e8f0;border-radius:999px;overflow:hidden}
      .pkp-bar-fill{height:100%;border-radius:999px}
      .pkp-rank{display:inline-flex;align-items:center;gap:5px;padding:3px 9px;border-radius:999px;font-size:11px;font-weight:800;margin-top:4px}
      .pkp-avatar-box{display:flex;flex-wrap:wrap;align-items:center;gap:14px;padding:14px;border:1px solid #e2e8f0;border-radius:14px;background:#f8fafc;margin-bottom:16px}
      .pkp-btn{border:none;border-radius:10px;padding:8px 13px;font-size:12px;font-weight:700;cursor:pointer;transition:.15s}
      .pkp-btn-primary{background:#07264D;color:#fff}
      .pkp-btn-primary:hover{background:#0b3569}
      .pkp-btn-ghost{background:#fff;color:#334155;border:1px solid #cbd5e1}
      .pkp-btn-ghost:hover{background:#f1f5f9}
      .pkp-btn-danger{background:#fef2f2;color:#b91c1c;border:1px solid #fecaca}
      .pkp-btn-danger:hover{background:#fee2e2}
      .pkp-presets{display:grid;grid-template-columns:repeat(6,1fr);gap:8px;margin:10px 0 16px}
      @media(max-width:480px){.pkp-presets{grid-template-columns:repeat(4,1fr)}}
      .pkp-preset-btn{border:2px solid transparent;border-radius:12px;padding:8px 4px;background:#f8fafc;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:4px;font-size:10px;font-weight:600;color:#475569;transition:.15s}
      .pkp-preset-btn:hover{background:#f1f5f9}
      .pkp-preset-btn.selected{border-color:#07264D;background:#eff6ff;color:#07264D}
      .pkp-field{margin-bottom:12px}
      .pkp-field label{display:block;font-size:12px;font-weight:700;color:#334155;margin-bottom:4px}
      .pkp-input{width:100%;box-sizing:border-box;padding:9px 12px;border:1px solid #cbd5e1;border-radius:10px;font-size:13px;outline:none}
      .pkp-input:focus{border-color:#07264D}
      .pkp-chk{display:flex;align-items:center;gap:8px;font-size:12.5px;font-weight:600;color:#334155;cursor:pointer;margin:12px 0}
      .pkp-chk input{width:16px;height:16px;accent-color:#07264D}
      .pkp-msg{margin-top:10px;padding:9px 12px;border-radius:10px;font-size:12px;font-weight:600}
      .pkp-msg.err{background:#fef2f2;color:#b91c1c;border:1px solid #fecaca}
      .pkp-msg.ok{background:#ecfdf5;color:#047857;border:1px solid #a7f3d0}
      .pkp-msg.warn{background:#fffbeb;color:#b45309;border:1px solid #fcd34d}
    `;
    document.head.appendChild(st);
  }

  function openModal(ctx = {}) {
    injectStyles();
    const user = ctx.user;
    const student = Object.assign({}, ctx.student || {});
    const onUpdated = typeof ctx.onUpdated === 'function' ? ctx.onUpdated : () => {};
    if (!user) return;

    let overlay = document.getElementById('pkpOverlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'pkpOverlay';
      overlay.className = 'pkp-overlay';
      document.body.appendChild(overlay);
      overlay.onclick = (e) => { if (e.target === overlay) overlay.style.display = 'none'; };
    }

    let activeTab = 'karne';
    let draftPreset = student.avatar_preset || 'owl';
    let draftUrl = student.avatar_url || null;

    function getLocalStats() {
      const knownWords = safeParse('ydtKnown');
      const pvMap = safeParse('ydtPvKnown');
      const conjMap = safeParse('ydtConjKnown');
      const prepMap = safeParse('ydtPrepKnown');
      const hocamMap = safeParse('prodil_hocamin_mastery_v1');
      const st = safeParse(STATS_KEY);
      const hocamCount = Object.values(hocamMap).filter(v => v === 'known' || v === true || v === 1 || (v && v.known)).length;
      const hocamTotal = st.sections?.hocam_total || 0;
      return {
        known: Object.keys(knownWords).filter(k => knownWords[k]).length,
        verified: Number(st.verified_count || (st.verified_words ? Object.keys(st.verified_words).length : 0)),
        totalQ: Number(st.tests?.total_q || 0),
        totalOk: Number(st.tests?.total_ok || 0),
        streak: Number(st.streak_days || 0),
        activeMin: Number(st.active_min || 0),
        sprintBest: Math.max(Number(st.sprint_best || 0), Number(localStorage.getItem('ydtSprintBest') || 0)),
        pv: Object.keys(pvMap).filter(k => pvMap[k]).length,
        conj: Object.keys(conjMap).filter(k => conjMap[k]).length,
        prep: Object.keys(prepMap).filter(k => prepMap[k]).length,
        hocam: hocamCount,
        hocamTotal
      };
    }

    function render() {
      const ls = getLocalStats();
      const rank = getRank(ls.known);
      const acc = ls.totalQ ? Math.round((ls.totalOk / ls.totalQ) * 100) : 0;
      const headAvatar = renderAvatarHtml({ avatar_preset: draftPreset, avatar_url: draftUrl }, 42);

      overlay.style.display = 'flex';
      overlay.innerHTML = `
        <div class="pkp-modal">
          <div class="pkp-head">
            <div class="pkp-head-left">
              ${headAvatar}
              <div style="min-width:0">
                <h3>${esc(student.ad_soyad || user.email)}</h3>
                <p>${esc(user.email)}</p>
              </div>
            </div>
            <button type="button" class="pkp-close" id="pkpCloseBtn">×</button>
          </div>

          <div class="pkp-tabs">
            <button type="button" class="pkp-tab ${activeTab === 'karne' ? 'active' : ''}" data-pkp-tab="karne">Gelişim Karnem</button>
            <button type="button" class="pkp-tab ${activeTab === 'avatar' ? 'active' : ''}" data-pkp-tab="avatar">Avatar &amp; Bilgiler</button>
            <button type="button" class="pkp-tab ${activeTab === 'sifre' ? 'active' : ''}" data-pkp-tab="sifre">Şifre Değiştir</button>
          </div>

          <div class="pkp-body" id="pkpBody"></div>
        </div>
      `;

      overlay.querySelector('#pkpCloseBtn').onclick = () => { overlay.style.display = 'none'; };
      overlay.querySelectorAll('[data-pkp-tab]').forEach(btn => {
        btn.onclick = () => { activeTab = btn.dataset.pkpTab; render(); };
      });

      const body = overlay.querySelector('#pkpBody');

      if (activeTab === 'karne') {
        const secs = [
          { label: "100'lük Çekirdek Kelime", cur: ls.known, tot: 7626, color: '#07264D' },
          { label: 'Phrasal Verbs', cur: ls.pv, tot: 140, color: '#ea580c' },
          { label: 'Bağlaçlar', cur: ls.conj, tot: 60, color: '#c026d3' },
          { label: 'Edatlar', cur: ls.prep, tot: 64, color: '#0d9488' },
          { label: 'Hocamın Kelimeleri', cur: ls.hocam, tot: ls.hocamTotal, color: '#2563eb' }
        ];
        const stObj = safeParse(STATS_KEY);
        const covInfo = (window.ProdilExtras && window.ProdilExtras.calcOsymCoverage)
          ? window.ProdilExtras.calcOsymCoverage(safeParse('ydtKnown'), ls.known)
          : { pct: 0, estimated: true };
        const badgeInfo = (window.ProdilExtras && window.ProdilExtras.computeBadges)
          ? window.ProdilExtras.computeBadges(stObj, ls.known, stObj.duel_wins || 0)
          : { earned: [], all: [] };
        body.innerHTML = `
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:14px">
            <div>
              <div style="font-size:12px;color:#64748b;font-weight:600">Mevcut Rütben</div>
              <span class="pkp-rank" style="background:${rank.bg};color:${rank.color}">${rank.icon} ${esc(rank.label)}</span>
            </div>
            <button type="button" class="pkp-btn pkp-btn-ghost" id="pkpGoAvatarBtn">Avatar &amp; Takma Ad Düzenle</button>
          </div>
          <div style="margin-bottom:14px;padding:12px 14px;border-radius:12px;background:linear-gradient(90deg,#eff6ff,#f0fdf4);border:1px solid #bfdbfe">
            <div style="display:flex;justify-content:space-between;align-items:center;font-size:12.5px;font-weight:800;color:#07264D">
              <span>📊 ÖSYM Sınav Metin Kapsama Oranı${covInfo.estimated ? ' (Tahmini)' : ''}</span>
              <span style="color:#059669;font-size:15px">%${covInfo.pct}</span>
            </div>
            <div class="pkp-bar-bg" style="margin-top:6px;height:9px"><div class="pkp-bar-fill" style="width:${Math.min(100, covInfo.pct)}%;background:linear-gradient(90deg,#1d4ed8,#10b981)"></div></div>
            <div style="font-size:11px;color:#475569;margin-top:4px">Öğrendiğin kelimeler, 27 yıllık ÖSYM İngilizce sınav metinlerindeki akademik kelimelerin <strong>${covInfo.estimated ? '~' : ''}%${covInfo.pct}</strong>'ini kapsıyor!</div>
          </div>
          <div class="pkp-kpis">
            <div class="pkp-kpi"><div class="lbl">Beyan Edilen</div><div class="val">${ls.known.toLocaleString('tr-TR')}</div><div class="sub">/ 7.626 kelime</div></div>
            <div class="pkp-kpi"><div class="lbl">Testte Doğrulanmış</div><div class="val" style="color:#059669">${ls.verified.toLocaleString('tr-TR')}</div><div class="sub">Farklı doğru kelime</div></div>
            <div class="pkp-kpi"><div class="lbl">Çözülen Soru</div><div class="val">${ls.totalQ.toLocaleString('tr-TR')}</div><div class="sub">${ls.totalQ ? `%${acc} başarı (${ls.totalOk} D)` : 'Henüz test yok'}</div></div>
            <div class="pkp-kpi"><div class="lbl">Günlük Seri</div><div class="val">🔥 ${ls.streak}</div><div class="sub">kesintisiz gün</div></div>
            <div class="pkp-kpi"><div class="lbl">Aktif Çalışma</div><div class="val">${ls.activeMin} dk</div><div class="sub">etkileşimli süre</div></div>
            <div class="pkp-kpi"><div class="lbl">60 Sn Sprint</div><div class="val">⚡ ${ls.sprintBest}</div><div class="sub">kişisel rekor</div></div>
          </div>
          ${badgeInfo.all.length ? `
            <div style="border:1px solid #e2e8f0;border-radius:12px;padding:12px 14px;margin-bottom:14px">
              <div style="font-size:13px;font-weight:800;color:#07264D;margin-bottom:8px">🏅 Başarı Rozetlerin (${badgeInfo.earned.length} / ${badgeInfo.all.length})</div>
              <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(145px,1fr));gap:8px">
                ${badgeInfo.all.map(b => `
                  <div style="padding:8px 10px;border-radius:10px;border:1px solid ${b.earned ? '#fcd34d' : '#e2e8f0'};background:${b.earned ? '#fffbeb' : '#f8fafc'};opacity:${b.earned ? '1' : '0.55'}">
                    <div style="font-size:12px;font-weight:800;color:#0f172a">${b.icon} ${esc(b.label)}</div>
                    <div style="font-size:10.5px;color:#64748b;margin-top:2px">${esc(b.desc)}</div>
                  </div>
                `).join('')}
              </div>
            </div>
          ` : ''}
          <div style="border:1px solid #e2e8f0;border-radius:12px;padding:14px;margin-bottom:14px">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
              <div style="font-size:13px;font-weight:800;color:#07264D">🌐 Tüm Site Aktiviten</div>
              ${(window.YDT_RADAR && window.ProdilExtras?.openSmartReview) ? `<button type="button" class="pkp-btn pkp-btn-primary" id="pkpSmartRevOpenBtn" style="padding:5px 10px;font-size:11px;background:#7c3aed">🔁 Akıllı Tekrar</button>` : ''}
            </div>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;font-size:11.5px">
              <a href="sinav-sayaci.html" style="text-decoration:none;color:inherit;padding:9px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0"><strong>⏱️ Sınav Sayacı</strong><div style="color:#64748b;margin-top:2px">${Number(stObj.site?.sayac?.mins || 0)} dk • ${Number(stObj.site?.sayac?.exams || 0)} deneme</div></a>
              <a href="dersler.html" style="text-decoration:none;color:inherit;padding:9px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0"><strong>🎓 Dersler</strong><div style="color:#64748b;margin-top:2px">${Number(stObj.site?.dersler?.mins || 0)} dk • ${Number(stObj.site?.dersler?.visits || 0)} ziyaret</div></a>
              <a href="egzersiz.html" style="text-decoration:none;color:inherit;padding:9px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0"><strong>🧩 Egzersiz</strong><div style="color:#64748b;margin-top:2px">${Number(stObj.site?.egzersiz?.mins || 0)} dk • ${Number(stObj.site?.egzersiz?.interactions || 0)} etkileşim</div></a>
              <a href="testler.html" style="text-decoration:none;color:inherit;padding:9px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0"><strong>📝 Testler</strong><div style="color:#64748b;margin-top:2px">${Number(stObj.site?.testler?.mins || 0)} dk • ${Number(stObj.site?.testler?.tests_done || 0)} test${stObj.site?.testler?.last_score ? ` (${esc(stObj.site.testler.last_score)})` : ''}</div></a>
            </div>
          </div>
          <div style="border:1px solid #e2e8f0;border-radius:12px;padding:14px">
            <div style="font-size:13px;font-weight:800;color:#07264D;margin-bottom:10px">5 Bölüm Tamamlanma Durumu</div>
            ${secs.map(s => {
              const pct = s.tot > 0 ? Math.min(100, Math.round((s.cur / s.tot) * 100)) : 0;
              return `<div class="pkp-bar-row">
                <div class="pkp-bar-top"><span>${esc(s.label)}</span><span>${s.cur.toLocaleString('tr-TR')}${s.tot > 0 ? ` / ${s.tot.toLocaleString('tr-TR')} (%${pct})` : ' kelime'}</span></div>
                <div class="pkp-bar-bg"><div class="pkp-bar-fill" style="width:${pct}%;background:${s.color}"></div></div>
              </div>`;
            }).join('')}
          </div>
        `;
        body.querySelector('#pkpGoAvatarBtn').onclick = () => { activeTab = 'avatar'; render(); };
        const srOpen = body.querySelector('#pkpSmartRevOpenBtn');
        if (srOpen) srOpen.onclick = () => { overlay.style.display = 'none'; window.ProdilExtras.openSmartReview(); };
      } else if (activeTab === 'avatar') {
        body.innerHTML = `
          <div class="pkp-avatar-box">
            <div id="pkpPreviewWrap">${renderAvatarHtml({ avatar_preset: draftPreset, avatar_url: draftUrl }, 64)}</div>
            <div style="flex:1;min-width:200px">
              <div style="font-size:13px;font-weight:800;color:#07264D">Profil Fotoğrafı</div>
              <div style="font-size:11.5px;color:#64748b;margin:2px 0 8px">Yüklediğiniz fotoğraf otomatik olarak <strong>128×128 px WebP (~10 KB)</strong> formatına küçültülür.</div>
              <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">
                <label class="pkp-btn pkp-btn-primary" style="display:inline-block">
                  Fotoğraf Yükle
                  <input type="file" id="pkpFileInput" accept="image/*" style="display:none" />
                </label>
                ${draftUrl ? `<button type="button" class="pkp-btn pkp-btn-danger" id="pkpRemovePhotoBtn">Fotoğrafı Kaldır</button>` : ''}
              </div>
              <div id="pkpUploadMsg"></div>
            </div>
          </div>

          <div style="font-size:12px;font-weight:800;color:#334155">Hazır Avatarlar (0 KB)</div>
          <div class="pkp-presets">
            ${AVATAR_PRESETS.map(p => `
              <button type="button" class="pkp-preset-btn ${(!draftUrl && draftPreset === p.id) ? 'selected' : ''}" data-preset-id="${p.id}">
                ${renderAvatarHtml({ avatar_preset: p.id, avatar_url: null }, 34)}
                <span>${esc(p.label.split(' ')[0])}</span>
              </button>
            `).join('')}
          </div>

          <div class="pkp-field">
            <label>Ad Soyad</label>
            <input type="text" class="pkp-input" id="pkpNameInput" value="${esc(student.ad_soyad || '')}" placeholder="Adınız Soyadınız" />
          </div>
          <div class="pkp-field">
            <label>Takma Ad (Opsiyonel — Liderlik tablosunda görünür)</label>
            <input type="text" class="pkp-input" id="pkpNickInput" maxlength="24" value="${esc(student.takma_ad || '')}" placeholder="Örn: Kartal_01" />
          </div>
          <label class="pkp-chk">
            <input type="checkbox" id="pkpShowRankChk" ${student.liderlik_gorunur !== false ? 'checked' : ''} />
            <span>Liderlik tablosunda ismimi / takma adımı göster</span>
          </label>
          <button type="button" class="pkp-btn pkp-btn-primary" id="pkpSaveProfileBtn" style="width:100%;padding:10px">Profil Bilgilerini Kaydet</button>
          <div id="pkpProfileMsg"></div>
        `;

        const uploadMsg = body.querySelector('#pkpUploadMsg');
        const profileMsg = body.querySelector('#pkpProfileMsg');

        body.querySelector('#pkpFileInput').onchange = async (e) => {
          const file = e.target.files && e.target.files[0];
          if (!file) return;
          uploadMsg.innerHTML = `<div class="pkp-msg warn">Fotoğraf 128×128 px WebP formatına küçültülüyor...</div>`;
          try {
            const { blob, ext, mime, kb } = await compressToWebP(file);
            const client = getClient();
            if (!client) throw new Error('Supabase bağlantısı hazır değil.');
            const path = `${user.id}/avatar.${ext}`;
            const { error: upErr } = await client.storage.from('avatars').upload(path, blob, { contentType: mime, upsert: true });
            if (upErr) throw upErr;
            const { data: pub } = client.storage.from('avatars').getPublicUrl(path);
            const publicUrl = `${pub.publicUrl}?v=${Date.now()}`;
            const { error: dbErr } = await client.from('ogrenciler').update({ avatar_url: publicUrl }).eq('id', user.id);
            if (dbErr) throw dbErr;
            draftUrl = publicUrl;
            student.avatar_url = publicUrl;
            onUpdated({ avatar_url: publicUrl });
            uploadMsg.innerHTML = `<div class="pkp-msg ok">✓ ${kb} KB (${ext.toUpperCase()}) olarak sıkıştırılıp yüklendi!</div>`;
            render();
            const againMsg = overlay.querySelector('#pkpUploadMsg');
            if (againMsg) againMsg.innerHTML = `<div class="pkp-msg ok">✓ ${kb} KB (${ext.toUpperCase()}) olarak sıkıştırılıp yüklendi!</div>`;
          } catch (err) {
            uploadMsg.innerHTML = `<div class="pkp-msg err">Yüklenemedi: ${esc(err.message || err)} (Not: scripts/supabase_profile_update.sql dosyasını çalıştırdığınızdan emin olun.)</div>`;
          }
        };

        const remBtn = body.querySelector('#pkpRemovePhotoBtn');
        if (remBtn) {
          remBtn.onclick = () => {
            draftUrl = null;
            render();
          };
        }

        body.querySelectorAll('[data-preset-id]').forEach(btn => {
          btn.onclick = () => {
            draftPreset = btn.dataset.presetId;
            draftUrl = null;
            render();
          };
        });

        body.querySelector('#pkpSaveProfileBtn').onclick = async () => {
          const btn = body.querySelector('#pkpSaveProfileBtn');
          const client = getClient();
          if (!client) return;
          const ad_soyad = body.querySelector('#pkpNameInput').value.trim();
          const takma_ad = body.querySelector('#pkpNickInput').value.trim();
          const liderlik_gorunur = body.querySelector('#pkpShowRankChk').checked;
          btn.disabled = true;
          btn.textContent = 'Kaydediliyor...';
          profileMsg.innerHTML = '';

          const payload = { ad_soyad, takma_ad, avatar_preset: draftPreset, avatar_url: draftUrl, liderlik_gorunur };
          let { error } = await client.from('ogrenciler').update(payload).eq('id', user.id);
          if (error && /avatar_preset|avatar_url|takma_ad|liderlik_gorunur|column/i.test(error.message || '')) {
            profileMsg.innerHTML = `<div class="pkp-msg warn">⚠️ Avatar ve takma ad sütunları için Supabase SQL Editor'da <strong>scripts/supabase_profile_update.sql</strong> dosyasını çalıştırın.</div>`;
            btn.disabled = false;
            btn.textContent = 'Profil Bilgilerini Kaydet';
            return;
          }
          if (error) {
            profileMsg.innerHTML = `<div class="pkp-msg err">Kaydedilemedi: ${esc(error.message)}</div>`;
          } else {
            Object.assign(student, payload);
            onUpdated(payload);
            profileMsg.innerHTML = `<div class="pkp-msg ok">✓ Profil bilgileriniz kaydedildi.</div>`;
            const headH3 = overlay.querySelector('.pkp-head h3');
            if (headH3) headH3.textContent = ad_soyad || user.email;
          }
          btn.disabled = false;
          btn.textContent = 'Profil Bilgilerini Kaydet';
        };
      } else {
        body.innerHTML = `
          <form id="pkpPassForm">
            <div class="pkp-field">
              <label>Yeni Şifre (en az 6 karakter)</label>
              <input type="password" class="pkp-input" id="pkpNewPass" minlength="6" required placeholder="••••••••" />
            </div>
            <div class="pkp-field">
              <label>Yeni Şifre (Tekrar)</label>
              <input type="password" class="pkp-input" id="pkpNewPass2" minlength="6" required placeholder="••••••••" />
            </div>
            <button type="submit" class="pkp-btn pkp-btn-primary" id="pkpPassBtn" style="width:100%;padding:10px">Şifremi Güncelle</button>
            <div id="pkpPassMsg"></div>
          </form>
        `;
        body.querySelector('#pkpPassForm').onsubmit = async (e) => {
          e.preventDefault();
          const p1 = body.querySelector('#pkpNewPass').value;
          const p2 = body.querySelector('#pkpNewPass2').value;
          const msg = body.querySelector('#pkpPassMsg');
          const btn = body.querySelector('#pkpPassBtn');
          if (p1.length < 6) {
            msg.innerHTML = `<div class="pkp-msg err">Şifre en az 6 karakter olmalıdır.</div>`;
            return;
          }
          if (p1 !== p2) {
            msg.innerHTML = `<div class="pkp-msg err">Girilen iki şifre birbiriyle eşleşmiyor.</div>`;
            return;
          }
          btn.disabled = true;
          btn.textContent = 'Güncelleniyor...';
          const client = getClient();
          const { error } = await client.auth.updateUser({ password: p1 });
          if (error) {
            msg.innerHTML = `<div class="pkp-msg err">Güncellenemedi: ${esc(error.message)}</div>`;
          } else {
            msg.innerHTML = `<div class="pkp-msg ok">✓ Şifreniz başarıyla güncellendi.</div>`;
            body.querySelector('#pkpPassForm').reset();
          }
          btn.disabled = false;
          btn.textContent = 'Şifremi Güncelle';
        };
      }
    }

    render();
  }

  window.ProdilProfile = { openModal, renderAvatarHtml, AVATAR_PRESETS };
})();
