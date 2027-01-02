/**
 * Prodil Eğitim Portalı - Faz 5: Ana Sayfa Öğrenci Girişi & Tüm Site Aktivite Takibi
 * Kullanıldığı sayfalar: index.html, sinav-sayaci.html, dersler.html, egzersiz.html, testler.html
 */
(function () {
  const SUPABASE_URL = 'https://pcmrtzhopgmgipkztbyv.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_t2KAWMvkEEJfFmti4We8KQ_j_7ep75G';
  const STATS_KEY = 'prodil_xray_stats_v1';
  const LAST_SCORE_SEEN_KEY = 'prodil_tracked_last_exam_score';
  const STAFF_ROLES = ['super_admin', 'admin', 'ogretmen', 'personel'];

  let sb = null;
  let currentUser = null;
  let currentStudent = null;
  let lastInteractionMs = Date.now();
  let syncTimer = null;

  function getClient() {
    if (!sb && window.supabase && window.supabase.createClient) {
      sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
    }
    return sb;
  }

  function esc(s) {
    return String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  }

  function safeParse(k, fallback = {}) {
    try { return JSON.parse(localStorage.getItem(k) || 'null') || fallback; } catch (_) { return fallback; }
  }

  function detectPageKey() {
    const p = (location.pathname || '').toLowerCase();
    if (p.includes('sinav-sayaci')) return 'sayac';
    if (p.includes('dersler')) return 'dersler';
    if (p.includes('egzersiz')) return 'egzersiz';
    if (p.includes('testler')) return 'testler';
    return 'home';
  }

  function isStaff(st) {
    if (!st) return false;
    if (STAFF_ROLES.includes(String(st.rol || '').trim().toLowerCase())) return true;
    if (Array.isArray(st.roller) && st.roller.some(r => STAFF_ROLES.includes(String(r || '').trim().toLowerCase()))) return true;
    return false;
  }

  function todayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function yesterdayStr() {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function loadLocalStats() {
    const st = safeParse(STATS_KEY, {});
    if (!st.site || typeof st.site !== 'object') {
      st.site = {
        sayac: { mins: 0, days: 0, exams: 0, last_exam: '' },
        dersler: { visits: 0, mins: 0, interactions: 0 },
        egzersiz: { visits: 0, mins: 0, interactions: 0 },
        testler: { visits: 0, mins: 0, tests_done: 0, last_score: '' }
      };
    }
    ['sayac', 'dersler', 'egzersiz', 'testler'].forEach(k => {
      if (!st.site[k] || typeof st.site[k] !== 'object') st.site[k] = {};
    });
    return st;
  }

  function saveLocalStats(st) {
    try { localStorage.setItem(STATS_KEY, JSON.stringify(st)); } catch (_) {}
  }

  function touchStreak(st) {
    const t = todayStr();
    if (st.last_day === t) { if (!st.streak_days) st.streak_days = 1; return; }
    st.streak_days = st.last_day === yesterdayStr() ? (Number(st.streak_days) || 0) + 1 : 1;
    st.last_day = t;
  }

  function collectPageData(st, pageKey, isInitialVisit) {
    if (pageKey === 'sayac') {
      const dailyHist = safeParse('prodil_daily_history_v1', {});
      let totalMins = 0;
      let days = 0;
      if (dailyHist && typeof dailyHist === 'object') {
        Object.values(dailyHist).forEach(v => {
          const val = (typeof v === 'number') ? v : (Number(v?.minutes || v?.totalMin || v?.sec / 60 || 0));
          if (val > 0) { days++; totalMins += val; }
        });
      }
      const examHist = safeParse('prodil_exam_history_v1', []);
      const examsArr = Array.isArray(examHist) ? examHist : [];
      const latest = examsArr[0];
      const latestTxt = latest ? `${latest.title || latest.exam || 'Deneme'} ${latest.net != null ? `(${latest.net} net)` : ''}`.trim() : '';
      st.site.sayac.mins = Math.max(Number(st.site.sayac.mins) || 0, Math.round(totalMins));
      st.site.sayac.days = Math.max(Number(st.site.sayac.days) || 0, days);
      st.site.sayac.exams = Math.max(Number(st.site.sayac.exams) || 0, examsArr.length);
      if (latestTxt) st.site.sayac.last_exam = latestTxt.slice(0, 60);
    } else if (pageKey === 'dersler' || pageKey === 'egzersiz') {
      if (isInitialVisit) st.site[pageKey].visits = (Number(st.site[pageKey].visits) || 0) + 1;
    } else if (pageKey === 'testler') {
      if (isInitialVisit) st.site.testler.visits = (Number(st.site.testler.visits) || 0) + 1;
      const lastScore = localStorage.getItem('prodil_last_exam_score');
      if (lastScore && lastScore !== localStorage.getItem(LAST_SCORE_SEEN_KEY)) {
        try { localStorage.setItem(LAST_SCORE_SEEN_KEY, lastScore); } catch (_) {}
        st.site.testler.tests_done = (Number(st.site.testler.tests_done) || 0) + 1;
        st.site.testler.last_score = String(lastScore).slice(0, 40);
        touchStreak(st);
      } else if (lastScore && !st.site.testler.last_score) {
        st.site.testler.last_score = String(lastScore).slice(0, 40);
      }
    }
    return st;
  }

  function mergeSiteObjects(cloudSite, localSite) {
    const c = cloudSite || {};
    const l = localSite || {};
    return {
      sayac: {
        mins: Math.max(Number(c.sayac?.mins) || 0, Number(l.sayac?.mins) || 0),
        days: Math.max(Number(c.sayac?.days) || 0, Number(l.sayac?.days) || 0),
        exams: Math.max(Number(c.sayac?.exams) || 0, Number(l.sayac?.exams) || 0),
        last_exam: l.sayac?.last_exam || c.sayac?.last_exam || ''
      },
      dersler: {
        visits: Math.max(Number(c.dersler?.visits) || 0, Number(l.dersler?.visits) || 0),
        mins: Math.max(Number(c.dersler?.mins) || 0, Number(l.dersler?.mins) || 0),
        interactions: Math.max(Number(c.dersler?.interactions) || 0, Number(l.dersler?.interactions) || 0)
      },
      egzersiz: {
        visits: Math.max(Number(c.egzersiz?.visits) || 0, Number(l.egzersiz?.visits) || 0),
        mins: Math.max(Number(c.egzersiz?.mins) || 0, Number(l.egzersiz?.mins) || 0),
        interactions: Math.max(Number(c.egzersiz?.interactions) || 0, Number(l.egzersiz?.interactions) || 0)
      },
      testler: {
        visits: Math.max(Number(c.testler?.visits) || 0, Number(l.testler?.visits) || 0),
        mins: Math.max(Number(c.testler?.mins) || 0, Number(l.testler?.mins) || 0),
        tests_done: Math.max(Number(c.testler?.tests_done) || 0, Number(l.testler?.tests_done) || 0),
        last_score: l.testler?.last_score || c.testler?.last_score || ''
      }
    };
  }

  async function syncSiteStatsToCloud() {
    if (!currentUser) return;
    const client = getClient();
    if (!client) return;
    try {
      const localSt = loadLocalStats();
      const { data, error } = await client
        .from('ogrenci_ilerleme')
        .select('stats, known_count')
        .eq('user_id', currentUser.id)
        .maybeSingle();
      if (error) return;

      const cloudSt = (data && data.stats && typeof data.stats === 'object') ? data.stats : {};
      const mergedStats = Object.assign({}, cloudSt, localSt, {
        sections: Object.assign({}, cloudSt.sections || {}, localSt.sections || {}),
        tests: localSt.tests?.total_q >= (cloudSt.tests?.total_q || 0) ? (localSt.tests || cloudSt.tests || {}) : (cloudSt.tests || {}),
        site: mergeSiteObjects(cloudSt.site, localSt.site),
        active_min: Math.max(Number(cloudSt.active_min) || 0, Number(localSt.active_min) || 0),
        streak_days: Math.max(Number(cloudSt.streak_days) || 0, Number(localSt.streak_days) || 0)
      });
      saveLocalStats(mergedStats);

      const nowIso = new Date().toISOString();
      await client.from('ogrenci_ilerleme').upsert({
        user_id: currentUser.id,
        stats: mergedStats,
        streak_days: Number(mergedStats.streak_days) || 0,
        last_active_at: nowIso,
        updated_at: nowIso
      });
    } catch (_) {}
  }

  function scheduleSync() {
    if (!currentUser) return;
    clearTimeout(syncTimer);
    syncTimer = setTimeout(syncSiteStatsToCloud, 2500);
  }

  function startActivityTracking(pageKey) {
    if (pageKey === 'home') return;
    const st = collectPageData(loadLocalStats(), pageKey, true);
    saveLocalStats(st);
    scheduleSync();

    document.addEventListener('click', (e) => {
      lastInteractionMs = Date.now();
      if ((pageKey === 'dersler' || pageKey === 'egzersiz') && e.target.closest('button, a')) {
        const s = loadLocalStats();
        s.site[pageKey].interactions = (Number(s.site[pageKey].interactions) || 0) + 1;
        touchStreak(s);
        saveLocalStats(s);
      }
      if (pageKey === 'testler') {
        setTimeout(() => {
          const s = collectPageData(loadLocalStats(), 'testler', false);
          saveLocalStats(s);
        }, 400);
      }
    }, { passive: true });

    document.addEventListener('keydown', () => { lastInteractionMs = Date.now(); }, { passive: true });

    setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      if (Date.now() - lastInteractionMs >= 60000) return;
      const s = collectPageData(loadLocalStats(), pageKey, false);
      s.active_min = (Number(s.active_min) || 0) + 1;
      if (pageKey === 'sayac') s.site.sayac.mins = (Number(s.site.sayac.mins) || 0) + 1;
      else if (s.site[pageKey]) s.site[pageKey].mins = (Number(s.site[pageKey].mins) || 0) + 1;
      touchStreak(s);
      saveLocalStats(s);
      syncSiteStatsToCloud();
    }, 60000);

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        const s = collectPageData(loadLocalStats(), pageKey, false);
        saveLocalStats(s);
        syncSiteStatsToCloud();
      }
    });
  }

  function injectHomeStyles() {
    if (document.getElementById('psp-styles')) return;
    const st = document.createElement('style');
    st.id = 'psp-styles';
    st.textContent = `
      .psp-overlay{position:fixed;inset:0;z-index:9999;background:rgba(15,23,42,.65);backdrop-filter:blur(3px);display:flex;align-items:center;justify-content:center;padding:16px;font-family:Inter,system-ui,-apple-system,sans-serif}
      .psp-modal{background:#fff;border:1px solid #e2e8f0;border-radius:18px;box-shadow:0 20px 50px rgba(15,23,42,.25);width:100%;max-width:420px;overflow:hidden;color:#0f172a}
      .psp-head{background:#07264D;color:#fff;padding:15px 18px;display:flex;align-items:center;justify-content:space-between}
      .psp-head h3{margin:0;font-size:15.5px;font-weight:800}
      .psp-close{background:rgba(255,255,255,.16);color:#fff;border:none;border-radius:8px;width:28px;height:28px;font-size:18px;cursor:pointer}
      .psp-body{padding:18px}
      .psp-tabs{display:flex;background:#f1f5f9;border-radius:10px;padding:3px;margin-bottom:14px;font-size:12px;font-weight:700}
      .psp-tabs button{flex:1;border:none;background:transparent;padding:7px;border-radius:8px;cursor:pointer;color:#475569}
      .psp-tabs button.active{background:#fff;color:#07264D;box-shadow:0 1px 3px rgba(0,0,0,.08)}
      .psp-field{margin-bottom:11px}
      .psp-field label{display:block;font-size:12px;font-weight:700;color:#334155;margin-bottom:4px}
      .psp-input{width:100%;box-sizing:border-box;padding:9px 12px;border:1px solid #cbd5e1;border-radius:10px;font-size:13px;outline:none}
      .psp-input:focus{border-color:#07264D}
      .psp-btn{width:100%;border:none;border-radius:10px;padding:10px 14px;font-size:13px;font-weight:700;cursor:pointer;transition:.15s}
      .psp-btn-primary{background:#07264D;color:#fff}
      .psp-btn-sky{background:#0369a1;color:#fff}
      .psp-btn-indigo{background:#4338ca;color:#fff}
      .psp-btn-ghost{background:#f1f5f9;color:#334155;border:1px solid #cbd5e1}
      .psp-msg{margin-top:9px;padding:8px 11px;border-radius:9px;font-size:12px;font-weight:600}
      .psp-msg.err{background:#fef2f2;color:#b91c1c;border:1px solid #fecaca}
      .psp-msg.ok{background:#ecfdf5;color:#047857;border:1px solid #a7f3d0}
      .psp-links{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin:12px 0}
      .psp-link{display:block;text-align:center;padding:8px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0;font-size:11.5px;font-weight:700;color:#07264D;text-decoration:none}
      .psp-link:hover{background:#eff6ff;border-color:#93c5fd}
      @keyframes pspPeekFloat{0%,100%{transform:translateX(0) scale(1)}50%{transform:translateX(-6px) scale(1.04)}}
      @keyframes pspRingPulse{0%,100%{box-shadow:0 6px 20px rgba(7,38,77,.35),0 0 0 0 rgba(220,38,38,.55)}60%{box-shadow:0 8px 24px rgba(7,38,77,.4),0 0 0 8px rgba(220,38,38,0)}}
      .psp-mob-peek{position:fixed;right:6px;top:248px;z-index:45;display:none;align-items:center;gap:6px;padding:4px;border-radius:999px;background:rgba(255,255,255,.96);border:2px solid #fff;cursor:pointer;animation:pspPeekFloat 3.2s ease-in-out infinite,pspRingPulse 2.8s ease-out infinite}
      .psp-mob-peek.logged{animation:pspPeekFloat 3.6s ease-in-out infinite;box-shadow:0 6px 20px rgba(5,150,105,.35),0 0 0 2px #10b981}
      .psp-mob-peek-dot{position:absolute;bottom:2px;right:2px;width:11px;height:11px;border-radius:999px;background:#10b981;border:2px solid #fff}
      .psp-mob-peek-guest{width:40px;height:40px;border-radius:999px;background:linear-gradient(135deg,#dc2626,#07264D);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:13px;line-height:1}
      .psp-mob-peek-guest span{font-size:8px;font-weight:800;margin-top:2px;letter-spacing:.2px}
      @media(max-width:767px){.psp-mob-peek{display:inline-flex}}
    `;
    document.head.appendChild(st);
  }

  function renderHomeButtons() {
    const slot = document.getElementById('prodilHomeStudentSlot');
    const mobSlot = document.getElementById('prodilHomeStudentMobSlot');
    if (!slot && !mobSlot) return;

    const loggedIn = !!currentUser;
    const label = loggedIn ? (currentStudent?.ad_soyad || 'Profilim') : 'Öğrenci Girişi';
    const av = (loggedIn && window.ProdilProfile && window.ProdilProfile.renderAvatarHtml)
      ? window.ProdilProfile.renderAvatarHtml(currentStudent, 22)
      : '<i class="fa-solid fa-graduation-cap text-xs"></i>';

    if (slot) {
      slot.innerHTML = `<button type="button" id="pspHomeBtn" class="${loggedIn
        ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
        : 'bg-crimson-600 hover:bg-crimson-500 text-white'} px-4 py-2.5 rounded-lg font-semibold text-sm transition-all shadow-md hover:shadow-lg inline-flex items-center gap-2 whitespace-nowrap cursor-pointer" style="${loggedIn ? 'background:#059669' : 'background:#dc2626'}">${av}<span>${esc(label)}</span></button>`;
      slot.querySelector('#pspHomeBtn').onclick = openHomeModal;
    }
    if (mobSlot) {
      mobSlot.innerHTML = `<button type="button" id="pspHomeMobBtn" class="w-full text-white px-4 py-2.5 rounded-lg font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer" style="${loggedIn ? 'background:#059669' : 'background:#dc2626'}">${av}<span>${esc(label)}</span></button>`;
      mobSlot.querySelector('#pspHomeMobBtn').onclick = openHomeModal;
    }

    // Mobil sağ kenardan süzülen sosyal medya tarzı profil balonu (sadece index.html)
    if (detectPageKey() === 'home') {
      injectHomeStyles();
      let peek = document.getElementById('pspMobPeekBtn');
      if (!peek) {
        peek = document.createElement('button');
        peek.type = 'button';
        peek.id = 'pspMobPeekBtn';
        peek.setAttribute('aria-label', 'Öğrenci Profili / Giriş');
        document.body.appendChild(peek);
        peek.onclick = openHomeModal;
      }
      peek.className = 'psp-mob-peek' + (loggedIn ? ' logged' : '');
      if (loggedIn) {
        const bigAv = (window.ProdilProfile && window.ProdilProfile.renderAvatarHtml)
          ? window.ProdilProfile.renderAvatarHtml(currentStudent, 40)
          : '<span class="psp-mob-peek-guest"><i class="fa-solid fa-user-check"></i></span>';
        peek.innerHTML = `${bigAv}<span class="psp-mob-peek-dot"></span>`;
        peek.title = `${currentStudent?.ad_soyad || 'Profilim'} — Hızlı Geçiş`;
      } else {
        peek.innerHTML = `<span class="psp-mob-peek-guest"><i class="fa-solid fa-graduation-cap"></i><span>Giriş</span></span>`;
        peek.title = 'Öğrenci Girişi / Kayıt';
      }
    }
  }

  function openHomeModal() {
    injectHomeStyles();
    let ov = document.getElementById('pspOverlay');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'pspOverlay';
      ov.className = 'psp-overlay';
      document.body.appendChild(ov);
      ov.onclick = (e) => { if (e.target === ov) ov.style.display = 'none'; };
    }
    ov.style.display = 'flex';

    if (currentUser) {
      const staff = isStaff(currentStudent);
      ov.innerHTML = `
        <div class="psp-modal">
          <div class="psp-head">
            <h3>🎓 Prodil Öğrenci Portalı</h3>
            <button type="button" class="psp-close" id="pspCloseBtn">×</button>
          </div>
          <div class="psp-body">
            <div style="font-size:13px;font-weight:700;color:#07264D">${esc(currentStudent?.ad_soyad || currentUser.email)}</div>
            <div style="font-size:11.5px;color:#64748b;margin-top:2px">${esc(currentUser.email)}${currentStudent?.sinif ? ` • Sınıf: <strong>${esc(currentStudent.sinif)}</strong>` : ''}</div>
            <div class="psp-links">
              <a class="psp-link" href="osym-cikmis-kelimeler.html">📚 ÖSYM Kelimeler</a>
              <a class="psp-link" href="sinav-sayaci.html">⏱️ Sınav Sayacı</a>
              <a class="psp-link" href="dersler.html">🎓 Dersler</a>
              <a class="psp-link" href="egzersiz.html">🧩 Egzersiz</a>
              <a class="psp-link" href="testler.html" style="grid-column:span 2">📝 Testler</a>
            </div>
            <div style="display:grid;gap:8px">
              <button type="button" class="psp-btn psp-btn-sky" id="pspOpenProfileBtn">Profilim, Gelişim Karnem &amp; Şifre</button>
              ${staff ? `<button type="button" class="psp-btn psp-btn-indigo" id="pspOpenAdminBtn">Eğitim Portalı Yönetim Panelini Aç</button>` : ''}
              <button type="button" class="psp-btn psp-btn-ghost" id="pspLogoutBtn">Çıkış Yap</button>
            </div>
          </div>
        </div>
      `;
      ov.querySelector('#pspCloseBtn').onclick = () => { ov.style.display = 'none'; };
      ov.querySelector('#pspOpenProfileBtn').onclick = () => {
        ov.style.display = 'none';
        if (window.ProdilProfile && window.ProdilProfile.openModal) {
          window.ProdilProfile.openModal({
            user: currentUser,
            student: currentStudent,
            onUpdated: (patch) => {
              currentStudent = Object.assign({}, currentStudent, patch);
              renderHomeButtons();
            }
          });
        }
      };
      const admBtn = ov.querySelector('#pspOpenAdminBtn');
      if (admBtn) {
        admBtn.onclick = () => {
          ov.style.display = 'none';
          if (window.ProdilKelimeAdmin && window.ProdilKelimeAdmin.openModal) {
            window.ProdilKelimeAdmin.openModal();
          }
        };
      }
      ov.querySelector('#pspLogoutBtn').onclick = async () => {
        const client = getClient();
        if (client) await client.auth.signOut();
        currentUser = null;
        currentStudent = null;
        ov.style.display = 'none';
        renderHomeButtons();
      };
      return;
    }

    let isSignup = false;
    function drawForm() {
      ov.innerHTML = `
        <div class="psp-modal">
          <div class="psp-head">
            <h3>🎓 Prodil Öğrenci Portalı</h3>
            <button type="button" class="psp-close" id="pspCloseBtn">×</button>
          </div>
          <div class="psp-body">
            <div class="psp-tabs">
              <button type="button" id="pspTabIn" class="${!isSignup ? 'active' : ''}">Giriş Yap</button>
              <button type="button" id="pspTabUp" class="${isSignup ? 'active' : ''}">Öğrenci Kaydı</button>
            </div>
            <form id="pspForm">
              ${isSignup ? `<div class="psp-field"><label>Ad Soyad</label><input type="text" class="psp-input" id="pspName" required placeholder="Örn: Ahmet Yılmaz" /></div>` : ''}
              <div class="psp-field"><label>E-posta</label><input type="email" class="psp-input" id="pspEmail" required placeholder="ogrenci@ornek.com" /></div>
              <div class="psp-field"><label>Şifre</label><input type="password" class="psp-input" id="pspPass" required minlength="6" placeholder="En az 6 karakter" /></div>
              <button type="submit" class="psp-btn psp-btn-primary" id="pspSubmit">${isSignup ? 'Kayıt Oluştur' : 'Giriş Yap'}</button>
              <div id="pspMsg"></div>
            </form>
          </div>
        </div>
      `;
      ov.querySelector('#pspCloseBtn').onclick = () => { ov.style.display = 'none'; };
      ov.querySelector('#pspTabIn').onclick = () => { isSignup = false; drawForm(); };
      ov.querySelector('#pspTabUp').onclick = () => { isSignup = true; drawForm(); };
      ov.querySelector('#pspForm').onsubmit = async (e) => {
        e.preventDefault();
        const client = getClient();
        const msg = ov.querySelector('#pspMsg');
        const btn = ov.querySelector('#pspSubmit');
        btn.disabled = true;
        const email = ov.querySelector('#pspEmail').value.trim();
        const password = ov.querySelector('#pspPass').value;
        try {
          if (isSignup) {
            const ad_soyad = ov.querySelector('#pspName').value.trim();
            const { error } = await client.auth.signUp({ email, password, options: { data: { ad_soyad } } });
            if (error) throw error;
            msg.innerHTML = `<div class="psp-msg ok">Kaydınız oluşturuldu! Öğretmeniniz hesabınızı aktif ettiğinde tüm bölümler açılacaktır.</div>`;
          } else {
            const { error } = await client.auth.signInWithPassword({ email, password });
            if (error) throw error;
            await loadSession();
            ov.style.display = 'none';
            openHomeModal();
          }
        } catch (err) {
          msg.innerHTML = `<div class="psp-msg err">${esc(err.message || 'İşlem başarısız.')}</div>`;
        } finally {
          btn.disabled = false;
        }
      };
    }
    drawForm();
  }

  async function loadSession() {
    const client = getClient();
    if (!client) return;
    try {
      const { data: { session } } = await client.auth.getSession();
      currentUser = session?.user || null;
      if (!currentUser) {
        currentStudent = null;
        renderHomeButtons();
        return;
      }
      let res = await client
        .from('ogrenciler')
        .select('ad_soyad, aktif, bitis_tarihi, rol, roller, avatar_preset, avatar_url, takma_ad, liderlik_gorunur, sinif, karne_token')
        .eq('id', currentUser.id)
        .maybeSingle();
      if (res.error && /column/i.test(res.error.message || '')) {
        res = await client.from('ogrenciler').select('ad_soyad, aktif, bitis_tarihi, rol').eq('id', currentUser.id).maybeSingle();
      }
      currentStudent = res.data || { aktif: false };
      renderHomeButtons();
    } catch (_) {}
  }

  async function init() {
    const pageKey = detectPageKey();
    await loadSession();
    if (currentUser) startActivityTracking(pageKey);
    else if (pageKey !== 'home') {
      const st = collectPageData(loadLocalStats(), pageKey, true);
      saveLocalStats(st);
    }
  }

  window.ProdilSitePortal = { openHomeModal, syncSiteStatsToCloud };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
