/**
 * Prodil ÖSYM Kelime Radarı - Supabase Öğrenci Girişi, Kilit ve İlerleme Senkronizasyonu
 */
(function () {
  const SUPABASE_URL = 'https://pcmrtzhopgmgipkztbyv.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_t2KAWMvkEEJfFmti4We8KQ_j_7ep75G';
  const PREM_CACHE_KEY = 'prodil_prem_v1';
  const AUTH_TOKEN_KEY = 'sb-pcmrtzhopgmgipkztbyv-auth-token';
  const STATS_KEY = 'prodil_xray_stats_v1';

  // 1. Senkron Önbellek Birleştirme (sayfa render edilmeden hemen önce çalışır)
  (function mergeCachedPremiumIfAny() {
    try {
      const hasSession = !!localStorage.getItem(AUTH_TOKEN_KEY);
      const raw = localStorage.getItem(PREM_CACHE_KEY);
      if (hasSession && raw && window.YDT_RADAR) {
        const prem = JSON.parse(raw);
        if (prem && Array.isArray(prem.words) && prem.words.length) {
          const R = window.YDT_RADAR;
          R.words = R.words.concat(prem.words);
          if (Array.isArray(prem.mw)) R.mw = (R.mw || []).concat(prem.mw);
          if (Array.isArray(prem.conj)) R.conj = (R.conj || []).concat(prem.conj);
          if (Array.isArray(prem.prep)) R.prep = (R.prep || []).concat(prem.prep);
          if (Array.isArray(prem.pv)) R.pv = (R.pv || []).concat(prem.pv);
          R.isFreePreview = false;
        }
      } else if (!hasSession && raw) {
        localStorage.removeItem(PREM_CACHE_KEY);
      }
    } catch (e) {
      try { localStorage.removeItem(PREM_CACHE_KEY); } catch (_) {}
    }
  })();

  let sb = null;
  let currentUser = null;
  let currentStudent = null;
  let syncTimer = null;
  let lastKnownCount = 0;
  let recentMarkTimes = [];
  let lastInteractionMs = Date.now();
  let activeTimerStarted = false;

  try {
    lastKnownCount = Object.keys(JSON.parse(localStorage.getItem('ydtKnown') || '{}')).length;
  } catch (_) {}

  function todayStr() {
    const d = new Date();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${m}-${day}`;
  }

  function yesterdayStr() {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${m}-${day}`;
  }

  function currentWeekKey() {
    if (window.ProdilArena && window.ProdilArena.currentWeekKey) return window.ProdilArena.currentWeekKey();
    const d = new Date();
    const utc = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    const dayNum = utc.getUTCDay() || 7;
    utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
    const weekNo = Math.ceil((((utc - yearStart) / 86400000) + 1) / 7);
    return `${utc.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
  }

  function addWeeklyXp(st, amount) {
    const wk = currentWeekKey();
    if (st.week_key !== wk) {
      st.week_key = wk;
      st.weekly_xp = 0;
    }
    st.weekly_xp = (Number(st.weekly_xp) || 0) + Math.max(0, Number(amount) || 0);
  }

  function defaultStats() {
    return {
      sections: { words: 0, pv: 0, conj: 0, prep: 0, hocam: 0, hocam_total: 0 },
      pos: { Fiil: 0, Isim: 0, Sifat: 0, Zarf: 0, 'Baglac / Edat': 0 },
      verified_words: {},
      verified_count: 0,
      fast_clicks: 0,
      tests: { total_q: 0, total_ok: 0, by_mode: {} },
      weak_top: [],
      sprint_best: 0,
      sprint_streak_best: 0,
      streak_days: 0,
      last_day: null,
      active_min: 0,
      weekly_xp: 0,
      week_key: ''
    };
  }

  function loadStats() {
    try {
      const raw = JSON.parse(localStorage.getItem(STATS_KEY) || '{}');
      const base = defaultStats();
      return {
        ...base,
        ...raw,
        sections: { ...base.sections, ...(raw.sections || {}) },
        pos: { ...base.pos, ...(raw.pos || {}) },
        verified_words: raw.verified_words && typeof raw.verified_words === 'object' ? raw.verified_words : {},
        tests: {
          total_q: Number(raw.tests?.total_q) || 0,
          total_ok: Number(raw.tests?.total_ok) || 0,
          by_mode: raw.tests?.by_mode && typeof raw.tests.by_mode === 'object' ? raw.tests.by_mode : {}
        },
        weak_top: Array.isArray(raw.weak_top) ? raw.weak_top : []
      };
    } catch (_) {
      return defaultStats();
    }
  }

  function saveStats(st) {
    try {
      localStorage.setItem(STATS_KEY, JSON.stringify(st));
    } catch (_) {}
  }

  function touchStreak(st) {
    const t = todayStr();
    if (st.last_day === t) {
      if (!st.streak_days) st.streak_days = 1;
      return;
    }
    if (st.last_day === yesterdayStr()) {
      st.streak_days = (Number(st.streak_days) || 0) + 1;
    } else {
      st.streak_days = 1;
    }
    st.last_day = t;
  }

  function safeJsonParse(key) {
    try { return JSON.parse(localStorage.getItem(key) || '{}') || {}; } catch (_) { return {}; }
  }

  function countHocamKnown(map) {
    return Object.values(map || {}).filter(v => v === 'known' || v === true || v === 1 || (v && v.known)).length;
  }

  function getHocamTotalCount() {
    try {
      const packs = window.HOCAMIN_KELIMELERI && window.HOCAMIN_KELIMELERI.packs;
      if (!Array.isArray(packs)) return 0;
      return packs.reduce((sum, p) => sum + (Number(p.word_count) || (Array.isArray(p.words) ? p.words.length : 0)), 0);
    } catch (_) {
      return 0;
    }
  }

  function refreshDerivedStats(st, overrides = {}) {
    const knownWords = overrides.words || safeJsonParse('ydtKnown');
    const pvMap = overrides.pv || safeJsonParse('ydtPvKnown');
    const conjMap = overrides.conj || safeJsonParse('ydtConjKnown');
    const prepMap = overrides.prep || safeJsonParse('ydtPrepKnown');
    const hocamMap = overrides.hocam || safeJsonParse('prodil_hocamin_mastery_v1');

    st.sections = {
      words: Object.keys(knownWords).filter(k => knownWords[k]).length,
      pv: Object.keys(pvMap).filter(k => pvMap[k]).length,
      conj: Object.keys(conjMap).filter(k => conjMap[k]).length,
      prep: Object.keys(prepMap).filter(k => prepMap[k]).length,
      hocam: countHocamKnown(hocamMap),
      hocam_total: getHocamTotalCount() || (st.sections && st.sections.hocam_total) || 0
    };

    // Kelime türü dağılımı (POS)
    const pos = { Fiil: 0, Isim: 0, Sifat: 0, Zarf: 0, 'Baglac / Edat': 0 };
    const wordList = window.YDT_RADAR && Array.isArray(window.YDT_RADAR.words) ? window.YDT_RADAR.words : [];
    if (wordList.length && st.sections.words > 0) {
      for (let i = 0; i < wordList.length; i++) {
        const w = wordList[i];
        if (knownWords[w.l] && Object.prototype.hasOwnProperty.call(pos, w.p)) {
          pos[w.p]++;
        }
      }
      st.pos = pos;
    }

    // Doğrulanmış kelime sayısı
    st.verified_count = Object.keys(st.verified_words || {}).length;

    // Kişisel kara liste (en çok yanılınan ilk 20 kelime)
    const weakMap = safeJsonParse('ydtWeakWords');
    st.weak_top = Object.values(weakMap)
      .filter(x => x && x.word)
      .map(x => ({
        w: String(x.word),
        tr: String(x.tr || '').slice(0, 60),
        miss: Number(x.miss) || 1
      }))
      .sort((a, b) => b.miss - a.miss)
      .slice(0, 20);

    // Sprint rekorunu localStorage ile senkron tut
    const localBest = Number(localStorage.getItem('ydtSprintBest') || 0);
    if (localBest > (Number(st.sprint_best) || 0)) st.sprint_best = localBest;

    // Test toplamlarını by_mode üzerinden tutarlı hesapla
    let tq = 0, tok = 0;
    const bm = st.tests.by_mode || {};
    for (const k of Object.keys(bm)) {
      const m = bm[k] || {};
      const q = Math.max(0, Number(m.q) || 0);
      const ok = Math.min(q, Math.max(0, Number(m.ok) || 0));
      bm[k] = { q, ok };
      tq += q;
      tok += ok;
    }
    st.tests.by_mode = bm;
    st.tests.total_q = tq;
    st.tests.total_ok = tok;

    return st;
  }

  function mergeStats(cloud, local) {
    const base = defaultStats();
    const c = cloud && typeof cloud === 'object' ? cloud : {};
    const l = local && typeof local === 'object' ? local : {};
    const out = { ...base };

    // verified_words union
    out.verified_words = Object.assign({}, c.verified_words || {}, l.verified_words || {});
    out.verified_count = Object.keys(out.verified_words).length;

    // tests.by_mode merge
    const cbm = (c.tests && c.tests.by_mode) || {};
    const lbm = (l.tests && l.tests.by_mode) || {};
    const allModes = new Set([...Object.keys(cbm), ...Object.keys(lbm)]);
    const mergedByMode = {};
    let tq = 0, tok = 0;
    allModes.forEach(mode => {
      const q = Math.max(Number(cbm[mode]?.q) || 0, Number(lbm[mode]?.q) || 0);
      const ok = Math.min(q, Math.max(Number(cbm[mode]?.ok) || 0, Number(lbm[mode]?.ok) || 0));
      if (q > 0) {
        mergedByMode[mode] = { q, ok };
        tq += q;
        tok += ok;
      }
    });
    out.tests = { total_q: tq, total_ok: tok, by_mode: mergedByMode };

    // scalar max counters
    out.fast_clicks = Math.max(Number(c.fast_clicks) || 0, Number(l.fast_clicks) || 0);
    out.sprint_best = Math.max(Number(c.sprint_best) || 0, Number(l.sprint_best) || 0, Number(localStorage.getItem('ydtSprintBest') || 0));
    out.sprint_streak_best = Math.max(Number(c.sprint_streak_best) || 0, Number(l.sprint_streak_best) || 0);
    out.active_min = Math.max(Number(c.active_min) || 0, Number(l.active_min) || 0);

    // streak_days / last_day
    const cDay = c.last_day || null;
    const lDay = l.last_day || null;
    if (cDay && lDay) {
      if (cDay === lDay) {
        out.last_day = cDay;
        out.streak_days = Math.max(Number(c.streak_days) || 0, Number(l.streak_days) || 0);
      } else if (cDay > lDay) {
        out.last_day = cDay;
        out.streak_days = Number(c.streak_days) || 0;
      } else {
        out.last_day = lDay;
        out.streak_days = Number(l.streak_days) || 0;
      }
    } else {
      out.last_day = cDay || lDay;
      out.streak_days = Number(cDay ? c.streak_days : l.streak_days) || 0;
    }

    // sections / pos / weak_top — max/prefer local refreshed
    const cs = c.sections || {};
    const ls = l.sections || {};
    out.sections = {
      words: Math.max(Number(cs.words) || 0, Number(ls.words) || 0),
      pv: Math.max(Number(cs.pv) || 0, Number(ls.pv) || 0),
      conj: Math.max(Number(cs.conj) || 0, Number(ls.conj) || 0),
      prep: Math.max(Number(cs.prep) || 0, Number(ls.prep) || 0),
      hocam: Math.max(Number(cs.hocam) || 0, Number(ls.hocam) || 0),
      hocam_total: Math.max(Number(cs.hocam_total) || 0, Number(ls.hocam_total) || 0, getHocamTotalCount())
    };
    out.pos = Object.assign({}, base.pos, c.pos || {}, l.pos || {});
    out.weak_top = (Array.isArray(l.weak_top) && l.weak_top.length) ? l.weak_top : (Array.isArray(c.weak_top) ? c.weak_top : []);

    return out;
  }

  function startActiveTimeTracker() {
    if (activeTimerStarted) return;
    activeTimerStarted = true;
    const bump = () => { lastInteractionMs = Date.now(); };
    document.addEventListener('click', bump, { passive: true });
    document.addEventListener('keydown', bump, { passive: true });
    setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      if (Date.now() - lastInteractionMs >= 60000) return;
      const st = loadStats();
      st.active_min = (Number(st.active_min) || 0) + 1;
      touchStreak(st);
      saveStats(st);
      scheduleCloudSync();
    }, 60000);
  }

  function getClient() {
    if (!sb && window.supabase && window.supabase.createClient) {
      sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
    }
    return sb;
  }

  function isStaffUser(st) {
    if (!st) return false;
    const staffRoles = ['super_admin', 'admin', 'ogretmen', 'personel'];
    if (staffRoles.includes(String(st.rol || '').trim().toLowerCase())) return true;
    if (Array.isArray(st.roller) && st.roller.some(r => staffRoles.includes(String(r || '').trim().toLowerCase()))) return true;
    return false;
  }

  function isStudentActive(st) {
    if (!st) return false;
    if (isStaffUser(st)) return true;
    if (!st.aktif) return false;
    if (st.bitis_tarihi && new Date(st.bitis_tarihi) <= new Date()) return false;
    return true;
  }

  function clearPremAndReloadIfNeeded() {
    const hadPrem = !window.YDT_RADAR?.isFreePreview || !!localStorage.getItem(PREM_CACHE_KEY);
    try { localStorage.removeItem(PREM_CACHE_KEY); } catch (_) {}
    if (hadPrem && window.YDT_RADAR && !window.YDT_RADAR.isFreePreview) {
      location.reload();
    }
  }

  async function downloadAndCachePremium() {
    const client = getClient();
    if (!client) return false;
    const { data, error } = await client.storage.from('premium-data').download('ydt_radar_premium.json');
    if (error || !data) throw new Error(error?.message || 'Kilitli kelime paketi indirilemedi.');
    const text = await data.text();
    JSON.parse(text); // geçerli JSON doğrula
    try {
      localStorage.setItem(PREM_CACHE_KEY, text);
    } catch (e) {
      throw new Error('Tarayıcı önbellek alanı dolu. Lütfen gereksiz site verilerini temizleyip tekrar deneyin.');
    }
    return true;
  }

  async function pushProgressToCloud(userId, knownObj, st) {
    const client = getClient();
    if (!client || !userId) return;
    const nowIso = new Date().toISOString();
    const known = knownObj || safeJsonParse('ydtKnown');
    const knownCount = Object.keys(known).length;
    const wk = currentWeekKey();
    const sObj = st || loadStats();
    const payloadArena = {
      user_id: userId,
      known_words: known,
      known_count: knownCount,
      stats: sObj,
      weekly_xp: sObj.week_key === wk ? (Number(sObj.weekly_xp) || 0) : 0,
      week_key: wk,
      sprint_best: Number(sObj.sprint_best) || 0,
      streak_days: Number(sObj.streak_days) || 0,
      last_active_at: nowIso,
      updated_at: nowIso
    };
    const { error } = await client.from('ogrenci_ilerleme').upsert(payloadArena);
    if (error && /weekly_xp|week_key|sprint_best|streak_days|column/i.test(error.message || '')) {
      const payloadXray = {
        user_id: userId,
        known_words: known,
        known_count: knownCount,
        stats: sObj,
        last_active_at: nowIso,
        updated_at: nowIso
      };
      const fb = await client.from('ogrenci_ilerleme').upsert(payloadXray);
      if (fb.error && /stats|last_active_at|column/i.test(fb.error.message || '')) {
        await client.from('ogrenci_ilerleme').upsert({
          user_id: userId,
          known_words: known,
          known_count: knownCount,
          updated_at: nowIso
        });
      }
    }
  }

  function scheduleCloudSync(knownOverride) {
    if (!currentUser || !isStudentActive(currentStudent)) return;
    clearTimeout(syncTimer);
    syncTimer = setTimeout(async () => {
      try {
        const known = knownOverride || safeJsonParse('ydtKnown');
        const st = refreshDerivedStats(loadStats(), { words: known });
        saveStats(st);
        await pushProgressToCloud(currentUser.id, known, st);
      } catch (_) {}
    }, 1500);
  }

  async function syncProgressFromCloud(userId) {
    const client = getClient();
    if (!client || !userId) return;
    try {
      let res = await client
        .from('ogrenci_ilerleme')
        .select('known_words, stats')
        .eq('user_id', userId)
        .maybeSingle();
      if (res.error && /stats|column/i.test(res.error.message || '')) {
        res = await client
          .from('ogrenci_ilerleme')
          .select('known_words')
          .eq('user_id', userId)
          .maybeSingle();
      }
      if (res.error) return;
      const data = res.data;
      const localKnown = safeJsonParse('ydtKnown');
      const cloudKnown = (data && data.known_words) ? data.known_words : {};
      const merged = Object.assign({}, cloudKnown, localKnown);
      const mergedCount = Object.keys(merged).length;
      const localCount = Object.keys(localKnown).length;
      localStorage.setItem('ydtKnown', JSON.stringify(merged));
      lastKnownCount = mergedCount;

      const localStats = refreshDerivedStats(loadStats(), { words: merged });
      const mergedStats = refreshDerivedStats(mergeStats(data && data.stats, localStats), { words: merged });
      saveStats(mergedStats);
      if ((Number(mergedStats.sprint_best) || 0) > Number(localStorage.getItem('ydtSprintBest') || 0)) {
        localStorage.setItem('ydtSprintBest', String(mergedStats.sprint_best));
      }

      await pushProgressToCloud(userId, merged, mergedStats);
      if (mergedCount > localCount && typeof window.refreshPackView === 'function') {
        window.refreshPackView();
      }
    } catch (_) {}
  }

  function syncKnown(knownObj) {
    const obj = knownObj || {};
    const newCount = Object.keys(obj).filter(k => obj[k]).length;
    const delta = newCount - lastKnownCount;
    lastKnownCount = newCount;

    const st = loadStats();
    if (delta > 0) {
      const now = Date.now();
      for (let i = 0; i < Math.min(delta, 40); i++) recentMarkTimes.push(now);
      recentMarkTimes = recentMarkTimes.filter(t => now - t <= 15000);
      let flagged = false;
      if (recentMarkTimes.length >= 15) {
        st.fast_clicks = (Number(st.fast_clicks) || 0) + 1;
        recentMarkTimes = [];
        flagged = true;
      }
      if (!flagged) addWeeklyXp(st, Math.min(delta, 5));
      touchStreak(st);
    }
    refreshDerivedStats(st, { words: obj });
    saveStats(st);
    scheduleCloudSync(obj);
  }

  function recordLexChange(kind, map) {
    const st = loadStats();
    const norm = (kind === 'baglac' || kind === 'conj') ? 'conj'
      : (kind === 'edat' || kind === 'prep') ? 'prep'
      : (kind === 'pv') ? 'pv'
      : (kind === 'hocam') ? 'hocam'
      : null;
    const overrides = {};
    if (norm && map && typeof map === 'object') overrides[norm] = map;
    refreshDerivedStats(st, overrides);
    touchStreak(st);
    saveStats(st);
    scheduleCloudSync();
  }

  function recordTestAnswer(mode, q, isRight) {
    const st = loadStats();
    const m = String(mode || 'vocab');
    if (!st.tests.by_mode[m]) st.tests.by_mode[m] = { q: 0, ok: 0 };
    st.tests.by_mode[m].q = (Number(st.tests.by_mode[m].q) || 0) + 1;
    if (isRight) {
      st.tests.by_mode[m].ok = (Number(st.tests.by_mode[m].ok) || 0) + 1;
      const wKey = (q && q.trackKey && q.trackKey.word) || (q && q.headword) || null;
      if (wKey && Object.keys(st.verified_words).length < 8500) {
        st.verified_words[String(wKey)] = 1;
      }
      addWeeklyXp(st, m === 'weak' ? 10 : 5);
    }
    touchStreak(st);
    refreshDerivedStats(st);
    saveStats(st);
    scheduleCloudSync();
  }

  function recordSprint(score, maxStreak) {
    const st = loadStats();
    const s = Math.max(0, Number(score) || 0);
    const ms = Math.max(0, Number(maxStreak) || 0);
    st.sprint_best = Math.max(Number(st.sprint_best) || 0, s, Number(localStorage.getItem('ydtSprintBest') || 0));
    st.sprint_streak_best = Math.max(Number(st.sprint_streak_best) || 0, ms);
    touchStreak(st);
    refreshDerivedStats(st);
    saveStats(st);
    scheduleCloudSync();
  }

  function injectUI() {
    // 1. Hero sağ üstüne Öğrenci Girişi / Durum Butonu ekle (tek satır, dikkat çekici kırmızı)
    const authSlot = document.getElementById('prodilAuthSlot');
    if (authSlot && !document.getElementById('prodilAuthBtn')) {
      authSlot.className = 'shrink-0 flex items-center gap-1.5';
      authSlot.innerHTML = `
        <button type="button" id="prodilArenaBtn" title="Liderlik Kürsüsü & 1v1 Düello" class="relative inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 border border-amber-300/60 text-[11px] font-extrabold text-slate-950 shadow-sm whitespace-nowrap transition cursor-pointer">
          <span>🏆</span>
          <span class="hidden sm:inline">Arena</span>
          <span id="prodilArenaBadge" class="hidden absolute -top-1.5 -right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-crimson-600 text-white text-[9.5px] font-black flex items-center justify-center leading-none">0</span>
        </button>
        <button type="button" id="prodilAuthBtn" class="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg bg-crimson-600 hover:bg-crimson-500 border border-crimson-400/50 text-[11px] sm:text-[11.5px] font-bold text-white shadow-sm whitespace-nowrap transition cursor-pointer">
          <span id="prodilAuthBtnIcon" class="inline-flex items-center"><i class="fa-solid fa-user-lock text-[10.5px]"></i></span>
          <span id="prodilAuthBtnLabel">Öğrenci Girişi</span>
        </button>
      `;
      document.getElementById('prodilAuthBtn').onclick = openAuthModal;
      document.getElementById('prodilArenaBtn').onclick = () => {
        if (window.ProdilArena && window.ProdilArena.openModal) {
          window.ProdilArena.openModal(currentUser, currentStudent);
        }
      };
    }

    // 2. Ücretsiz Önizleme Banner'ı (Paketler ve Havuz sekmesinde)
    if (window.YDT_RADAR?.isFreePreview) {
      const totalW = window.YDT_RADAR.totalCounts?.words || 7626;
      const packStripWrap = document.querySelector('#tab-paket .bg-white.rounded-2xl');
      if (packStripWrap && !document.getElementById('prodilFreeBanner')) {
        const banner = document.createElement('div');
        banner.id = 'prodilFreeBanner';
        banner.className = 'mt-4 rounded-2xl border border-amber-200 bg-gradient-to-r from-amber-50 via-white to-blue-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs';
        banner.innerHTML = `
          <div class="flex items-start gap-3">
            <div class="w-9 h-9 rounded-xl bg-brand-900 text-white flex items-center justify-center shrink-0 mt-0.5">
              <i class="fa-solid fa-lock text-sm"></i>
            </div>
            <div>
              <div class="text-sm font-extrabold text-brand-900">Ücretsiz Önizleme Modu (İlk 300 / ${totalW.toLocaleString('tr-TR')} Kelime Açık)</div>
              <p class="text-xs text-slate-600 mt-0.5 leading-relaxed">
                En çok çıkan ilk 300 B2+ kelime (P1–P3) herkese açıktır. Tüm ${totalW.toLocaleString('tr-TR')} kelimeyi, 70+ paketi ve bulut ilerleme takibini açmak için <strong>Prodil Öğrenci Hesabınızla</strong> giriş yapın.
              </p>
            </div>
          </div>
          <button type="button" id="prodilBannerLoginBtn" class="shrink-0 px-4 py-2.5 rounded-xl bg-brand-900 hover:bg-brand-800 text-white text-xs font-bold transition shadow-xs cursor-pointer inline-flex items-center justify-center gap-2">
            <i class="fa-solid fa-right-to-bracket"></i>
            <span>Öğrenci Girişi Yap</span>
          </button>
        `;
        packStripWrap.parentNode.insertBefore(banner, packStripWrap.nextSibling);
        document.getElementById('prodilBannerLoginBtn').onclick = openAuthModal;
      }
    }

    // 3. Giriş Modalı
    if (!document.getElementById('prodilAuthModal')) {
      const modal = document.createElement('div');
      modal.id = 'prodilAuthModal';
      modal.className = 'hidden fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4';
      modal.innerHTML = `
        <div class="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden">
          <div class="bg-brand-900 text-white px-5 py-4 flex items-center justify-between">
            <div class="flex items-center gap-2.5">
              <i class="fa-solid fa-graduation-cap text-amber-300"></i>
              <h3 class="font-display font-bold text-base">Prodil Öğrenci Portalı</h3>
            </div>
            <button type="button" id="prodilModalClose" class="text-blue-200 hover:text-white p-1 rounded-lg cursor-pointer"><i class="fa-solid fa-xmark"></i></button>
          </div>

          <div id="prodilModalBody" class="p-5">
            <div id="prodilLoggedInView" class="hidden space-y-4">
              <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
                <div class="flex justify-between"><span class="text-slate-500">Hesap:</span><strong id="prodilUserEmail" class="text-slate-800"></strong></div>
                <div class="flex justify-between"><span class="text-slate-500">Yetki Durumu:</span><span id="prodilUserStatus" class="font-bold"></span></div>
                <div id="prodilUserExpiryRow" class="hidden flex justify-between"><span class="text-slate-500">Bitiş Tarihi:</span><span id="prodilUserExpiry" class="text-slate-700 font-semibold"></span></div>
              </div>
              <div id="prodilPendingNotice" class="hidden p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed">
                Hesabınız henüz aktif edilmemiş. Öğretmeniniz yetkinizi açtığında sayfayı yenileyerek tüm 7.626 kelimeye erişebilirsiniz.
              </div>
              <div class="flex gap-2 flex-wrap">
                <button type="button" id="prodilProfileOpenBtn" class="w-full py-2.5 rounded-xl bg-sky-700 hover:bg-sky-600 text-white text-xs font-bold transition cursor-pointer">Profilim, Avatar &amp; Şifre</button>
                <button type="button" id="prodilAdminOpenBtn" class="hidden w-full py-2.5 rounded-xl bg-indigo-700 hover:bg-indigo-600 text-white text-xs font-bold transition cursor-pointer">Eğitim Portalı Yönetim Panelini Aç</button>
                <button type="button" id="prodilRefreshStatusBtn" class="flex-1 py-2.5 rounded-xl bg-brand-900 hover:bg-brand-800 text-white text-xs font-bold transition cursor-pointer">Yetkiyi Yenile</button>
                <button type="button" id="prodilLogoutBtn" class="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold transition cursor-pointer">Çıkış Yap</button>
              </div>
            </div>

            <div id="prodilGuestView">
              <div class="flex rounded-xl bg-slate-100 p-1 mb-4 text-xs font-bold">
                <button type="button" id="tabLoginBtn" class="flex-1 py-2 rounded-lg bg-white text-brand-900 shadow-2xs transition cursor-pointer">Giriş Yap</button>
                <button type="button" id="tabSignupBtn" class="flex-1 py-2 rounded-lg text-slate-600 hover:text-slate-900 transition cursor-pointer">Öğrenci Kaydı</button>
              </div>

              <form id="prodilAuthForm" class="space-y-3">
                <div id="prodilNameWrap" class="hidden">
                  <label class="block text-xs font-bold text-slate-700 mb-1">Ad Soyad</label>
                  <input type="text" id="prodilNameInput" placeholder="Örn: Ahmet Yılmaz" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-900" />
                </div>
                <div>
                  <label class="block text-xs font-bold text-slate-700 mb-1">E-posta</label>
                  <input type="email" id="prodilEmailInput" required placeholder="ogrenci@ornek.com" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-900" />
                </div>
                <div>
                  <label class="block text-xs font-bold text-slate-700 mb-1">Şifre</label>
                  <input type="password" id="prodilPassInput" required minlength="6" placeholder="En az 6 karakter" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-900" />
                </div>
                <div id="prodilAuthMsg" class="hidden text-xs p-2.5 rounded-xl"></div>
                <button type="submit" id="prodilSubmitBtn" class="w-full py-2.5 rounded-xl bg-brand-900 hover:bg-brand-800 text-white text-sm font-bold transition cursor-pointer">Giriş Yap ve Kilidi Aç</button>
              </form>
            </div>
          </div>
        </div>
      `;
      document.body.appendChild(modal);

      let isSignup = false;
      const setMode = (signup) => {
        isSignup = signup;
        document.getElementById('prodilNameWrap').classList.toggle('hidden', !signup);
        document.getElementById('prodilSubmitBtn').textContent = signup ? 'Kayıt Oluştur' : 'Giriş Yap ve Kilidi Aç';
        document.getElementById('tabLoginBtn').className = !signup ? 'flex-1 py-2 rounded-lg bg-white text-brand-900 shadow-2xs transition cursor-pointer' : 'flex-1 py-2 rounded-lg text-slate-600 hover:text-slate-900 transition cursor-pointer';
        document.getElementById('tabSignupBtn').className = signup ? 'flex-1 py-2 rounded-lg bg-white text-brand-900 shadow-2xs transition cursor-pointer' : 'flex-1 py-2 rounded-lg text-slate-600 hover:text-slate-900 transition cursor-pointer';
        document.getElementById('prodilAuthMsg').classList.add('hidden');
      };

      document.getElementById('tabLoginBtn').onclick = () => setMode(false);
      document.getElementById('tabSignupBtn').onclick = () => setMode(true);
      document.getElementById('prodilModalClose').onclick = closeAuthModal;
      modal.onclick = (e) => { if (e.target === modal) closeAuthModal(); };

      document.getElementById('prodilAuthForm').onsubmit = async (e) => {
        e.preventDefault();
        const client = getClient();
        if (!client) return showFormMsg('Bağlantı yüklenemedi, sayfayı yenileyin.', true);
        const email = document.getElementById('prodilEmailInput').value.trim();
        const password = document.getElementById('prodilPassInput').value;
        const adSoyad = document.getElementById('prodilNameInput').value.trim();
        const btn = document.getElementById('prodilSubmitBtn');
        btn.disabled = true;
        btn.textContent = 'Kontrol ediliyor...';

        try {
          if (isSignup) {
            const { error } = await client.auth.signUp({
              email, password,
              options: { data: { ad_soyad: adSoyad } }
            });
            if (error) throw error;
            showFormMsg('Kaydınız alındı! Öğretmeniniz hesabınızı aktif ettiğinde tüm kelimeler açılacaktır.', false);
          } else {
            const { error } = await client.auth.signInWithPassword({ email, password });
            if (error) throw error;
            await verifySessionAndLoad(true);
          }
        } catch (err) {
          showFormMsg(err.message || 'İşlem başarısız.', true);
        } finally {
          btn.disabled = false;
          btn.textContent = isSignup ? 'Kayıt Oluştur' : 'Giriş Yap ve Kilidi Aç';
        }
      };

      document.getElementById('prodilLogoutBtn').onclick = async () => {
        const client = getClient();
        if (client) await client.auth.signOut();
        try { localStorage.removeItem(PREM_CACHE_KEY); } catch (_) {}
        location.reload();
      };

      document.getElementById('prodilRefreshStatusBtn').onclick = () => verifySessionAndLoad(true);
      document.getElementById('prodilProfileOpenBtn').onclick = () => {
        closeAuthModal();
        if (window.ProdilProfile && window.ProdilProfile.openModal && currentUser) {
          window.ProdilProfile.openModal({
            user: currentUser,
            student: currentStudent,
            onUpdated: (patch) => {
              currentStudent = Object.assign({}, currentStudent, patch);
              updateModalView();
            }
          });
        }
      };
      document.getElementById('prodilAdminOpenBtn').onclick = () => {
        closeAuthModal();
        if (window.ProdilKelimeAdmin && window.ProdilKelimeAdmin.openModal) {
          window.ProdilKelimeAdmin.openModal();
        }
      };
    }
  }

  function showFormMsg(msg, isError) {
    const el = document.getElementById('prodilAuthMsg');
    if (!el) return;
    el.textContent = msg;
    el.className = 'text-xs p-2.5 rounded-xl ' + (isError ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200');
    el.classList.remove('hidden');
  }

  function openAuthModal() {
    updateModalView();
    const m = document.getElementById('prodilAuthModal');
    if (m) m.classList.remove('hidden');
  }

  function closeAuthModal() {
    const m = document.getElementById('prodilAuthModal');
    if (m) m.classList.add('hidden');
  }

  function updateModalView() {
    const loggedIn = !!currentUser;
    const lv = document.getElementById('prodilLoggedInView');
    const gv = document.getElementById('prodilGuestView');
    const btnLbl = document.getElementById('prodilAuthBtnLabel');
    const btn = document.getElementById('prodilAuthBtn');

    const btnIcon = document.getElementById('prodilAuthBtnIcon');
    if (loggedIn) {
      const active = isStudentActive(currentStudent);
      if (btnIcon) {
        btnIcon.innerHTML = (window.ProdilProfile && window.ProdilProfile.renderAvatarHtml)
          ? window.ProdilProfile.renderAvatarHtml(currentStudent, 20)
          : '<i class="fa-solid fa-user-check text-[10.5px]"></i>';
      }
      if (btnLbl) btnLbl.textContent = active ? (currentStudent?.ad_soyad || 'Aktif Öğrenci') : 'Onay Bekliyor';
      if (btn) btn.className = active
        ? 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 border border-emerald-400/50 text-[11.5px] font-bold text-white shadow-sm whitespace-nowrap transition cursor-pointer'
        : 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 border border-amber-300/50 text-[11.5px] font-bold text-slate-950 shadow-sm whitespace-nowrap transition cursor-pointer';
      if (lv) lv.classList.remove('hidden');
      if (gv) gv.classList.add('hidden');
      const em = document.getElementById('prodilUserEmail');
      if (em) em.textContent = currentUser.email || '';
      const stEl = document.getElementById('prodilUserStatus');
      if (stEl) {
        stEl.textContent = active ? 'Aktif (Tüm 7.626 Kelime Açık)' : 'Pasif / Süresi Dolmuş';
        stEl.className = active ? 'font-bold text-emerald-600' : 'font-bold text-red-600';
      }
      const expRow = document.getElementById('prodilUserExpiryRow');
      const expEl = document.getElementById('prodilUserExpiry');
      if (expRow && expEl && currentStudent?.bitis_tarihi) {
        expRow.classList.remove('hidden');
        expEl.textContent = new Date(currentStudent.bitis_tarihi).toLocaleDateString('tr-TR');
      } else if (expRow) {
        expRow.classList.add('hidden');
      }
      const pend = document.getElementById('prodilPendingNotice');
      if (pend) pend.classList.toggle('hidden', active);
      const admBtn = document.getElementById('prodilAdminOpenBtn');
      if (admBtn) admBtn.classList.toggle('hidden', !isStaffUser(currentStudent));
    } else {
      if (btnIcon) btnIcon.innerHTML = '<i class="fa-solid fa-user-lock text-[10.5px]"></i>';
      if (btnLbl) btnLbl.textContent = 'Öğrenci Girişi';
      if (lv) lv.classList.add('hidden');
      if (gv) gv.classList.remove('hidden');
    }
  }

  async function verifySessionAndLoad(fromUserAction = false) {
    const client = getClient();
    if (!client) return;
    const { data: { session } } = await client.auth.getSession();
    currentUser = session?.user || null;

    if (!currentUser) {
      currentStudent = null;
      updateModalView();
      clearPremAndReloadIfNeeded();
      if (window.ProdilExtras && window.ProdilExtras.renderTopBars) window.ProdilExtras.renderTopBars(null, null);
      return;
    }

    let stRes = await client
      .from('ogrenciler')
      .select('ad_soyad, aktif, bitis_tarihi, rol, roller, avatar_preset, avatar_url, takma_ad, liderlik_gorunur, sinif, karne_token')
      .eq('id', currentUser.id)
      .maybeSingle();
    if (stRes.error && /sinif|karne_token|column/i.test(stRes.error.message || '')) {
      stRes = await client
        .from('ogrenciler')
        .select('ad_soyad, aktif, bitis_tarihi, rol, roller, avatar_preset, avatar_url, takma_ad, liderlik_gorunur')
        .eq('id', currentUser.id)
        .maybeSingle();
    }
    if (stRes.error && /avatar_preset|avatar_url|takma_ad|liderlik_gorunur|roller|column/i.test(stRes.error.message || '')) {
      stRes = await client
        .from('ogrenciler')
        .select('ad_soyad, aktif, bitis_tarihi, rol, roller')
        .eq('id', currentUser.id)
        .maybeSingle();
    }
    if (stRes.error && /roller|column/i.test(stRes.error.message || '')) {
      stRes = await client
        .from('ogrenciler')
        .select('ad_soyad, aktif, bitis_tarihi, rol')
        .eq('id', currentUser.id)
        .maybeSingle();
    }
    const st = stRes.data;

    currentStudent = st || { aktif: false };
    updateModalView();

    if (isStudentActive(currentStudent)) {
      if (window.YDT_RADAR?.isFreePreview) {
        await downloadAndCachePremium();
        await syncProgressFromCloud(currentUser.id);
        location.reload();
        return;
      }
      await syncProgressFromCloud(currentUser.id);
      if (window.ProdilArena && window.ProdilArena.refreshBadge) window.ProdilArena.refreshBadge(currentUser.id);
      if (window.ProdilExtras && window.ProdilExtras.renderTopBars) window.ProdilExtras.renderTopBars(currentUser, currentStudent);
      if (fromUserAction) closeAuthModal();
    } else {
      clearPremAndReloadIfNeeded();
      if (window.ProdilExtras && window.ProdilExtras.renderTopBars) window.ProdilExtras.renderTopBars(null, null);
      if (fromUserAction) openAuthModal();
    }
  }

  window.ProdilAuth = { syncKnown, openAuthModal, recordLexChange, recordTestAnswer, recordSprint };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      injectUI();
      startActiveTimeTracker();
      verifySessionAndLoad(false);
    });
  } else {
    injectUI();
    startActiveTimeTracker();
    verifySessionAndLoad(false);
  }
})();
