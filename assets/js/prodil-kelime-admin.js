/**
 * Prodil Eğitim Portalı - Çoklu Rol, Onay Kutulu Yetki & Tam Röntgen Yönetim Paneli
 * Hem kurumsal-giris.html hem osym-cikmis-kelimeler.html tarafından kullanılır.
 */
(function () {
  const SUPABASE_URL = 'https://pcmrtzhopgmgipkztbyv.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_t2KAWMvkEEJfFmti4We8KQ_j_7ep75G';
  let sb = null;
  let tourPollTimer = null;

  function stopTourPoll() {
    if (tourPollTimer) {
      clearInterval(tourPollTimer);
      tourPollTimer = null;
    }
  }

  const STAFF_ROLES = ['super_admin', 'admin', 'ogretmen', 'personel'];
  const ROLE_PRIORITY = ['super_admin', 'admin', 'ogretmen', 'personel', 'ogrenci'];

  const ROLE_META = {
    super_admin: { label: 'Baş Yönetici', cls: 'super' },
    admin: { label: 'Yönetici', cls: 'admin' },
    ogretmen: { label: 'Öğretmen', cls: 'teacher' },
    personel: { label: 'Personel', cls: 'staff' },
    ogrenci: { label: 'Öğrenci', cls: 'student' }
  };

  const PERMISSIONS = [
    { key: 'ogrenci_onayla', label: 'Öğrenci kilidini aç / kapat ve bitiş tarihi belirle' },
    { key: 'rontgen_gor', label: 'Öğrenci Tam Röntgen & kişisel kara listeyi gör' },
    { key: 'sinif_tuzaklari', label: 'Sınıfın ortak tuzaklarını gör' },
    { key: 'duello_gor', label: 'Kapışma / Düello & liderlik raporlarını gör' },
    { key: 'rol_yonet', label: 'Diğer kullanıcıların rol ve yetkilerini yönet' }
  ];

  const ROLE_PRESETS = {
    admin: { ogrenci_onayla: true, rontgen_gor: true, sinif_tuzaklari: true, duello_gor: true, rol_yonet: true },
    ogretmen: { ogrenci_onayla: false, rontgen_gor: true, sinif_tuzaklari: true, duello_gor: true, rol_yonet: false },
    personel: { ogrenci_onayla: true, rontgen_gor: false, sinif_tuzaklari: false, duello_gor: false, rol_yonet: false }
  };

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

  const POS_LABELS = {
    Fiil: 'Fiil',
    Isim: 'İsim',
    Sifat: 'Sıfat',
    Zarf: 'Zarf',
    'Baglac / Edat': 'Bağlaç / Edat'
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

  function getUserRoles(u) {
    if (!u) return ['ogrenci'];
    const set = new Set();
    if (u.rol) set.add(String(u.rol).trim().toLowerCase());
    if (Array.isArray(u.roller)) u.roller.forEach(r => { if (r) set.add(String(r).trim().toLowerCase()); });
    if (!set.size) set.add('ogrenci');
    return ROLE_PRIORITY.filter(r => set.has(r));
  }

  function isSuperAdmin(u) {
    return getUserRoles(u).includes('super_admin');
  }

  function isStaff(u) {
    return getUserRoles(u).some(r => STAFF_ROLES.includes(r));
  }

  function hasPerm(u, key, rbacReady) {
    if (isSuperAdmin(u)) return true;
    if (!isStaff(u)) return false;
    if (!rbacReady) return true; // supabase_rbac_update.sql henüz çalışmadıysa mevcut personel erişimini koru
    return Boolean(u.yetkiler && u.yetkiler[key] === true);
  }

  function highestRole(rolesArr) {
    for (const r of ROLE_PRIORITY) {
      if (rolesArr.includes(r)) return r;
    }
    return 'ogrenci';
  }

  function daysSince(iso) {
    if (!iso) return null;
    const ms = Date.now() - new Date(iso).getTime();
    if (isNaN(ms) || ms < 0) return 0;
    return Math.floor(ms / 86400000);
  }

  function lastSeenText(iso) {
    const d = daysSince(iso);
    if (d === null) return 'Hiç girmedi';
    if (d === 0) return 'Bugün';
    if (d === 1) return 'Dün';
    return `${d} gün önce`;
  }

  function injectStyles() {
    if (document.getElementById('pka-styles')) return;
    const st = document.createElement('style');
    st.id = 'pka-styles';
    st.textContent = `
      .pka-wrap{font-family:Inter,system-ui,-apple-system,sans-serif;color:#0f172a;max-width:1180px;margin:0 auto;padding:18px}
      .pka-card{background:#fff;border:1px solid #e2e8f0;border-radius:16px;box-shadow:0 4px 18px rgba(15,23,42,.05);overflow:hidden}
      .pka-head{background:#07264D;color:#fff;padding:16px 56px 16px 20px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px}
      .pka-head h2{margin:0;font-size:16px;font-weight:800}
      .pka-head p{margin:3px 0 0;font-size:12px;color:#bfdbfe}
      .pka-body{padding:18px 20px}
      .pka-login{max-width:380px;margin:24px auto;padding:22px;border:1px solid #e2e8f0;border-radius:16px;background:#fff;box-shadow:0 6px 24px rgba(15,23,42,.06)}
      .pka-login h3{margin:0 0 6px;font-size:16px;font-weight:800;color:#07264D}
      .pka-login p{margin:0 0 14px;font-size:12px;color:#64748b}
      .pka-field{margin-bottom:12px}
      .pka-field label{display:block;font-size:12px;font-weight:700;color:#334155;margin-bottom:4px}
      .pka-input{width:100%;box-sizing:border-box;padding:9px 12px;border:1px solid #cbd5e1;border-radius:10px;font-size:13px;outline:none}
      .pka-input:focus{border-color:#07264D}
      .pka-btn{border:none;border-radius:10px;padding:7px 11px;font-size:12px;font-weight:700;cursor:pointer;transition:.15s;white-space:nowrap}
      .pka-btn-primary{background:#07264D;color:#fff}
      .pka-btn-primary:hover{background:#0b3569}
      .pka-btn-blue{background:#eff6ff;color:#1d4ed8;border:1px solid #bfdbfe}
      .pka-btn-blue:hover{background:#dbeafe}
      .pka-btn-purple{background:#f5f3ff;color:#6d28d9;border:1px solid #ddd6fe}
      .pka-btn-purple:hover{background:#ede9fe}
      .pka-btn-green{background:#059669;color:#fff}
      .pka-btn-green:hover{background:#047857}
      .pka-btn-red{background:#dc2626;color:#fff}
      .pka-btn-red:hover{background:#b91c1c}
      .pka-btn-ghost{background:#f1f5f9;color:#334155;border:1px solid #cbd5e1}
      .pka-btn-ghost:hover{background:#e2e8f0}
      .pka-toolbar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin-bottom:14px}
      .pka-filters{display:flex;flex-wrap:wrap;align-items:center;gap:8px;flex:1}
      .pka-search{min-width:200px;flex:1;max-width:300px;padding:8px 12px;border:1px solid #cbd5e1;border-radius:10px;font-size:13px}
      .pka-select{padding:8px 10px;border:1px solid #cbd5e1;border-radius:10px;font-size:12px;font-weight:600;background:#fff}
      .pka-stats{display:flex;gap:8px;flex-wrap:wrap;font-size:12px;font-weight:700}
      .pka-pill{padding:5px 10px;border-radius:999px;background:#f1f5f9;color:#334155}
      .pka-pill.ok{background:#ecfdf5;color:#047857}
      .pka-pill.wait{background:#fffbeb;color:#b45309}
      .pka-pill.ghost{background:#fef2f2;color:#b91c1c}
      .pka-traps{margin-bottom:14px;padding:12px 14px;border-radius:12px;border:1px solid #fde68a;background:#fffbeb}
      .pka-traps summary{cursor:pointer;font-size:12.5px;font-weight:800;color:#92400e;list-style:none;display:flex;align-items:center;justify-content:space-between}
      .pka-traps summary::-webkit-details-marker{display:none}
      .pka-trap-grid{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
      .pka-trap-chip{padding:4px 9px;border-radius:999px;background:#fff;border:1px solid #fcd34d;font-size:11.5px;color:#78350f}
      .pka-trap-chip b{color:#b45309}
      .pka-table-wrap{overflow-x:auto;border:1px solid #e2e8f0;border-radius:12px}
      .pka-table{width:100%;border-collapse:collapse;font-size:12.5px;text-align:left}
      .pka-table th{background:#f8fafc;color:#475569;font-weight:700;padding:10px 12px;border-bottom:1px solid #e2e8f0;white-space:nowrap}
      .pka-table td{padding:10px 12px;border-bottom:1px solid #f1f5f9;vertical-align:middle}
      .pka-table tr:last-child td{border-bottom:none}
      .pka-badges{display:flex;flex-wrap:wrap;gap:4px}
      .pka-badge{display:inline-flex;align-items:center;gap:4px;padding:3px 8px;border-radius:999px;font-size:10.5px;font-weight:700;white-space:nowrap}
      .pka-badge.on{background:#dcfce7;color:#15803d}
      .pka-badge.off{background:#fee2e2;color:#b91c1c}
      .pka-badge.super{background:#07264D;color:#fde68a}
      .pka-badge.admin{background:#ede9fe;color:#5b21b6}
      .pka-badge.teacher{background:#dbeafe;color:#1d4ed8}
      .pka-badge.staff{background:#e0e7ff;color:#1e40af}
      .pka-badge.protected{background:#f1f5f9;color:#475569;border:1px solid #cbd5e1}
      .pka-msg{margin-top:10px;padding:9px 12px;border-radius:10px;font-size:12px;font-weight:600}
      .pka-msg.err{background:#fef2f2;color:#b91c1c;border:1px solid #fecaca}
      .pka-msg.ok{background:#ecfdf5;color:#047857;border:1px solid #a7f3d0}
      .pka-msg.warn{background:#fffbeb;color:#b45309;border:1px solid #fcd34d;margin:0 0 14px}
      .pka-date{padding:5px 8px;border:1px solid #cbd5e1;border-radius:8px;font-size:12px}
      .pka-mini-stats{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px;font-size:11px;color:#475569;font-weight:600}
      .pka-mini-tag{background:#f1f5f9;border-radius:6px;padding:2px 6px}
      .pka-mini-tag.warn{background:#fef2f2;color:#b91c1c;border:1px solid #fecaca}
      .pka-seen{font-size:10.5px;color:#64748b;margin-top:2px}
      .pka-seen.ghost{color:#dc2626;font-weight:700}
      .pka-xray-kpi{display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:10px;margin-bottom:16px}
      .pka-kpi{border:1px solid #e2e8f0;border-radius:12px;padding:12px;background:#f8fafc}
      .pka-kpi .lbl{font-size:11px;color:#64748b;font-weight:600}
      .pka-kpi .val{font-size:19px;font-weight:800;color:#07264D;margin-top:3px}
      .pka-kpi .sub{font-size:10.5px;color:#64748b;margin-top:2px}
      .pka-xray-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:14px}
      .pka-panel{border:1px solid #e2e8f0;border-radius:12px;padding:14px;background:#fff}
      .pka-panel h3{margin:0 0 12px;font-size:13.5px;font-weight:800;color:#07264D}
      .pka-bar-row{margin-bottom:10px}
      .pka-bar-row:last-child{margin-bottom:0}
      .pka-bar-top{display:flex;justify-content:space-between;font-size:12px;font-weight:600;margin-bottom:4px;color:#334155}
      .pka-bar-bg{height:8px;background:#e2e8f0;border-radius:999px;overflow:hidden}
      .pka-bar-fill{height:100%;border-radius:999px;transition:width .25s}
      .pka-pos-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px;padding-top:10px;border-top:1px solid #f1f5f9}
      .pka-pos-chip{font-size:11px;font-weight:700;padding:4px 8px;border-radius:8px;background:#f1f5f9;color:#334155}
      .pka-chk-list{display:grid;gap:8px}
      .pka-chk-row{display:flex;align-items:center;gap:10px;padding:9px 12px;border:1px solid #e2e8f0;border-radius:10px;background:#f8fafc;cursor:pointer;font-size:12.5px;font-weight:600;color:#1e293b}
      .pka-chk-row:hover{border-color:#94a3b8;background:#fff}
      .pka-chk-row input{width:16px;height:16px;accent-color:#07264D;cursor:pointer}
    `;
    document.head.appendChild(st);
  }

  function barColor(pct) {
    if (pct >= 80) return '#10b981';
    if (pct >= 60) return '#f59e0b';
    return '#ef4444';
  }

  async function mount(container, opts = {}) {
    if (!container) return;
    injectStyles();
    const client = getClient();
    if (!client) {
      container.innerHTML = `<div class="pka-wrap"><div class="pka-msg err">Supabase bağlantısı yüklenemedi. Sayfayı yenileyin.</div></div>`;
      return;
    }

    container.innerHTML = `<div class="pka-wrap"><div class="pka-card"><div class="pka-body" style="text-align:center;color:#64748b;font-size:13px">Yetki kontrol ediliyor...</div></div></div>`;

    const { data: { session } } = await client.auth.getSession();
    const user = session?.user || null;

    if (!user) {
      renderLogin(container, opts);
      return;
    }

    let rbacReady = true;
    let meRes = await client
      .from('ogrenciler')
      .select('email, ad_soyad, rol, roller, yetkiler')
      .eq('id', user.id)
      .maybeSingle();

    if (meRes.error && /roller|yetkiler|column/i.test(meRes.error.message || '')) {
      rbacReady = false;
      meRes = await client
        .from('ogrenciler')
        .select('email, ad_soyad, rol')
        .eq('id', user.id)
        .maybeSingle();
    }

    const me = meRes.data;
    const meErr = meRes.error;

    if (meErr) {
      container.innerHTML = `
        <div class="pka-wrap">
          <div class="pka-login">
            <h3>Veritabanı Kontrol Hatası</h3>
            <p>${esc(meErr.message)}</p>
            <p style="font-size:11px;color:#64748b">Not: scripts/supabase_staff_update.sql dosyasını SQL Editor'da çalıştırdığınızdan emin olun.</p>
            <button type="button" class="pka-btn pka-btn-primary" id="pkaRetryBtn" style="width:100%">Tekrar Kontrol Et</button>
          </div>
        </div>`;
      container.querySelector('#pkaRetryBtn').onclick = () => mount(container, opts);
      return;
    }

    if (!me || !isStaff(me)) {
      container.innerHTML = `
        <div class="pka-wrap">
          <div class="pka-login">
            <h3>Yetkili Girişi Gerekli</h3>
            <p>Şu an <strong>${esc(user.email)}</strong> hesabıyla açıksınız ancak bu hesap yönetici, öğretmen veya personel rolünde değil. (Mevcut rol: <code>${esc(me ? me.rol : 'satır bulunamadı')}</code>)</p>
            <div style="display:flex;gap:8px">
              <button type="button" class="pka-btn pka-btn-primary" id="pkaRetryBtn" style="flex:1">Tekrar Kontrol Et</button>
              <button type="button" class="pka-btn pka-btn-ghost" id="pkaSignOutBtn">Çıkış Yap</button>
            </div>
          </div>
        </div>`;
      container.querySelector('#pkaRetryBtn').onclick = () => mount(container, opts);
      container.querySelector('#pkaSignOutBtn').onclick = async () => {
        await client.auth.signOut();
        renderLogin(container, opts);
      };
      return;
    }

    await renderDashboard(container, me, rbacReady, opts);
  }

  function renderLogin(container, opts) {
    const client = getClient();
    container.innerHTML = `
      <div class="pka-wrap">
        <form class="pka-login" id="pkaLoginForm">
          <h3>Eğitim Portalı — Yetkili Girişi</h3>
          <p>Yönetici, öğretmen veya personel hesabınızla giriş yapın.</p>
          <div class="pka-field">
            <label>E-posta</label>
            <input type="email" class="pka-input" id="pkaEmail" required placeholder="yetkili@prodil.net" />
          </div>
          <div class="pka-field">
            <label>Şifre</label>
            <input type="password" class="pka-input" id="pkaPass" required placeholder="••••••••" />
          </div>
          <button type="submit" class="pka-btn pka-btn-primary" id="pkaLoginSubmit" style="width:100%">Giriş Yap</button>
          <div id="pkaLoginMsg"></div>
        </form>
      </div>`;

    container.querySelector('#pkaLoginForm').onsubmit = async (e) => {
      e.preventDefault();
      const btn = container.querySelector('#pkaLoginSubmit');
      const msgEl = container.querySelector('#pkaLoginMsg');
      btn.disabled = true;
      btn.textContent = 'Giriş yapılıyor...';
      msgEl.innerHTML = '';
      try {
        const email = container.querySelector('#pkaEmail').value.trim();
        const password = container.querySelector('#pkaPass').value;
        const { error } = await client.auth.signInWithPassword({ email, password });
        if (error) throw error;
        await mount(container, opts);
      } catch (err) {
        msgEl.innerHTML = `<div class="pka-msg err">${esc(err.message || 'Giriş başarısız.')}</div>`;
        btn.disabled = false;
        btn.textContent = 'Giriş Yap';
      }
    };
  }

  function buildClassTraps(rows) {
    const agg = new Map();
    rows.forEach(r => {
      const wt = r.prog?.stats?.weak_top;
      if (!Array.isArray(wt)) return;
      wt.forEach(item => {
        if (!item || !item.w) return;
        const key = String(item.w).toLowerCase();
        const prev = agg.get(key) || { w: item.w, tr: item.tr || '', miss: 0, students: 0 };
        prev.miss += Number(item.miss) || 1;
        prev.students += 1;
        if (!prev.tr && item.tr) prev.tr = item.tr;
        agg.set(key, prev);
      });
    });
    return Array.from(agg.values()).sort((a, b) => b.miss - a.miss).slice(0, 10);
  }

  function renderRoleBadges(r) {
    const roles = getUserRoles(r);
    const staffOnes = roles.filter(x => STAFF_ROLES.includes(x));
    if (staffOnes.length) {
      return `<div class="pka-badges">${staffOnes.map(x => {
        const m = ROLE_META[x] || ROLE_META.staff;
        return `<span class="pka-badge ${m.cls}">${x === 'super_admin' ? '👑 ' : ''}${esc(m.label)}</span>`;
      }).join('')}</div>`;
    }
    return r.aktif
      ? `<span class="pka-badge on">Açık</span>`
      : `<span class="pka-badge off">Kilitli</span>`;
  }

  async function renderDashboard(container, me, rbacReady, opts) {
    const client = getClient();
    const stSelect = rbacReady
      ? 'id, email, ad_soyad, aktif, bitis_tarihi, rol, roller, yetkiler, avatar_preset, avatar_url, sinif, karne_token, created_at'
      : 'id, email, ad_soyad, aktif, bitis_tarihi, rol, created_at';

    let [stRes, progResInitial] = await Promise.all([
      client.from('ogrenciler').select(stSelect).order('created_at', { ascending: false }),
      client.from('ogrenci_ilerleme').select('user_id, known_count, stats, last_active_at, updated_at')
    ]);
    if (stRes.error && /sinif|karne_token|avatar_preset|avatar_url|column/i.test(stRes.error.message || '')) {
      const fbSelect = rbacReady
        ? 'id, email, ad_soyad, aktif, bitis_tarihi, rol, roller, yetkiler, created_at'
        : 'id, email, ad_soyad, aktif, bitis_tarihi, rol, created_at';
      stRes = await client.from('ogrenciler').select(fbSelect).order('created_at', { ascending: false });
    }
    const students = stRes.data;
    const stErr = stRes.error;

    if (stErr) {
      container.innerHTML = `<div class="pka-wrap"><div class="pka-msg err">Kullanıcılar yüklenemedi: ${esc(stErr.message)}</div></div>`;
      return;
    }

    let progressRows = progResInitial.data || [];
    let needsXraySql = false;
    if (progResInitial.error && /stats|last_active_at|column/i.test(progResInitial.error.message || '')) {
      needsXraySql = true;
      const fallback = await client.from('ogrenci_ilerleme').select('user_id, known_count, updated_at');
      progressRows = fallback.data || [];
    }

    const progMap = new Map(progressRows.map(r => [r.user_id, r]));
    const rows = (students || []).map(s => {
      const prog = progMap.get(s.id) || null;
      const lastIso = prog ? (prog.last_active_at || prog.updated_at || null) : null;
      const dSince = daysSince(lastIso);
      const staffMember = isStaff(s);
      const isGhost = !staffMember && s.aktif && (dSince === null || dSince >= 5);
      return { ...s, prog, lastIso, dSince, staffMember, isGhost };
    });

    const canApprove = hasPerm(me, 'ogrenci_onayla', rbacReady);
    const canXray = hasPerm(me, 'rontgen_gor', rbacReady);
    const canTraps = hasPerm(me, 'sinif_tuzaklari', rbacReady);
    const canDuels = hasPerm(me, 'duello_gor', rbacReady);
    const canManageRoles = rbacReady && hasPerm(me, 'rol_yonet', rbacReady);

    const aktifSayisi = rows.filter(r => !r.staffMember && r.aktif).length;
    const bekleyenSayisi = rows.filter(r => !r.staffMember && !r.aktif).length;
    const ghostSayisi = rows.filter(r => r.isGhost).length;
    const classTraps = canTraps ? buildClassTraps(rows) : [];
    const myRoleLabels = getUserRoles(me).map(x => ROLE_META[x]?.label || x).join(' + ');

    container.innerHTML = `
      <div class="pka-wrap">
        <div class="pka-card">
          <div class="pka-head">
            <div>
              <h2>Eğitim Portalı Yönetimi</h2>
              <p>Yetkili: ${esc(me.ad_soyad || me.email)} (${esc(myRoleLabels)})</p>
            </div>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
              ${canDuels ? `<button type="button" class="pka-btn pka-btn-blue" id="pkaDuelsBtn">⚔️ Kapışmalar</button>` : ''}
              <button type="button" class="pka-btn pka-btn-blue" id="pkaTourBtn">📺 Turnuva</button>
              <button type="button" class="pka-btn pka-btn-blue" id="pkaTaskBtn">🎯 Ödev &amp; Duyuru</button>
              <button type="button" class="pka-btn pka-btn-ghost" id="pkaReloadBtn">Yenile</button>
              <button type="button" class="pka-btn pka-btn-ghost" id="pkaLogoutBtn">Çıkış</button>
            </div>
          </div>

          <div class="pka-body" id="pkaListView">
            ${!rbacReady ? `<div class="pka-msg warn">⚠️ Çoklu rol ve onay kutulu yetki sistemi için Supabase SQL Editor'da <strong>scripts/supabase_rbac_update.sql</strong> dosyasını çalıştırın.</div>` : ''}
            ${needsXraySql ? `<div class="pka-msg warn">⚠️ Detaylı röntgen sütunları henüz eklenmemiş. Supabase SQL Editor'da <strong>scripts/supabase_xray_update.sql</strong> dosyasını çalıştırdığınızda tüm grafikler aktif olur.</div>` : ''}
            <div id="pkaTrapsBox"></div>
            <datalist id="pkaClassList">
              <option value="12-A"></option>
              <option value="12-B"></option>
              <option value="11-Dil"></option>
              <option value="Mezun"></option>
              <option value="YDS"></option>
            </datalist>
            <div class="pka-toolbar">
              <div class="pka-filters">
                <input type="search" class="pka-search" id="pkaSearch" placeholder="Ad veya e-posta ara..." />
                <select class="pka-select" id="pkaClassFilter">
                  <option value="">Tüm Sınıflar</option>
                  ${Array.from(new Set(rows.map(r => (r.sinif || '').trim()).filter(Boolean))).sort().map(c => `<option value="${esc(c)}">🏫 ${esc(c)}</option>`).join('')}
                </select>
                <select class="pka-select" id="pkaStatusFilter">
                  <option value="all">Tümü (${rows.length})</option>
                  <option value="pending">Onay Bekleyen (${bekleyenSayisi})</option>
                  <option value="active">Aktif Öğrenci (${aktifSayisi})</option>
                  <option value="ghost">5+ Gün Girmeyenler (${ghostSayisi})</option>
                  <option value="staff">Yetkililer (${rows.filter(r => r.staffMember).length})</option>
                </select>
              </div>
              <div class="pka-stats">
                <span class="pka-pill ok">Aktif: ${aktifSayisi}</span>
                <span class="pka-pill wait">Bekleyen: ${bekleyenSayisi}</span>
                <span class="pka-pill ghost">Hayalet: ${ghostSayisi}</span>
              </div>
            </div>
            <div class="pka-table-wrap">
              <table class="pka-table">
                <thead>
                  <tr>
                    <th>Kullanıcı</th>
                    <th>Rol / Durum</th>
                    <th>Gelişim Özeti</th>
                    <th>Bitiş Tarihi</th>
                    <th>İşlem</th>
                  </tr>
                </thead>
                <tbody id="pkaTbody"></tbody>
              </table>
            </div>
            <div id="pkaToast"></div>
          </div>

          <div class="pka-body" id="pkaDetailView" style="display:none"></div>
        </div>
      </div>`;

    const listView = container.querySelector('#pkaListView');
    const detailView = container.querySelector('#pkaDetailView');
    const tbody = container.querySelector('#pkaTbody');
    const searchEl = container.querySelector('#pkaSearch');
    const filterEl = container.querySelector('#pkaStatusFilter');
    const toastEl = container.querySelector('#pkaToast');

    function showToast(msg, isErr) {
      toastEl.innerHTML = `<div class="pka-msg ${isErr ? 'err' : 'ok'}">${esc(msg)}</div>`;
      setTimeout(() => { if (toastEl) toastEl.innerHTML = ''; }, 3200);
    }

    async function openDuelsView() {
      listView.style.display = 'none';
      detailView.style.display = 'block';
      detailView.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:14px">
          <button type="button" class="pka-btn pka-btn-ghost" id="pkaDuelsBackBtn">← Listeye Dön</button>
          <div style="font-size:15px;font-weight:800;color:#07264D">⚔️ Öğrenci 1v1 Kapışmaları</div>
        </div>
        <div style="text-align:center;color:#64748b;font-size:13px;padding:18px">Kapışmalar yükleniyor...</div>`;
      detailView.querySelector('#pkaDuelsBackBtn').onclick = () => {
        detailView.style.display = 'none';
        listView.style.display = 'block';
      };

      const { data: duels, error: dErr } = await client.rpc('get_staff_duels', { p_limit: 50 });
      if (dErr) {
        detailView.innerHTML = `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:14px">
            <button type="button" class="pka-btn pka-btn-ghost" id="pkaDuelsBackBtn">← Listeye Dön</button>
            <div style="font-size:15px;font-weight:800;color:#07264D">⚔️ Öğrenci 1v1 Kapışmaları</div>
          </div>
          <div class="pka-msg warn">⚠️ Düello raporları için Supabase SQL Editor'da <strong>scripts/supabase_arena_update.sql</strong> dosyasını çalıştırın. (${esc(dErr.message)})</div>`;
        detailView.querySelector('#pkaDuelsBackBtn').onclick = () => {
          detailView.style.display = 'none';
          listView.style.display = 'block';
        };
        return;
      }

      const list = duels || [];
      const av = (preset, url) => (window.ProdilProfile && window.ProdilProfile.renderAvatarHtml)
        ? window.ProdilProfile.renderAvatarHtml({ avatar_preset: preset, avatar_url: url }, 24)
        : '';

      detailView.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:14px">
          <button type="button" class="pka-btn pka-btn-ghost" id="pkaDuelsBackBtn">← Listeye Dön</button>
          <div style="font-size:15px;font-weight:800;color:#07264D">⚔️ Son ${list.length} Öğrenci Kapışması</div>
        </div>
        <div class="pka-table-wrap">
          <table class="pka-table">
            <thead>
              <tr>
                <th>Meydan Okuyan</th>
                <th>Skor</th>
                <th>Rakip</th>
                <th>Durum / Kazanan</th>
                <th>Tarih</th>
              </tr>
            </thead>
            <tbody>
              ${list.length ? list.map(d => {
                const cScore = d.challenger_score === null ? '—' : `${d.challenger_score}D / ${d.challenger_wrong || 0}Y`;
                const oScore = d.opponent_score === null ? '—' : `${d.opponent_score}D / ${d.opponent_wrong || 0}Y`;
                const dt = d.created_at ? new Date(d.created_at).toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' }) : '';
                let statusHtml = `<span class="pka-badge off">Bekliyor</span>`;
                if (d.status === 'declined') statusHtml = `<span class="pka-badge off">Reddedildi</span>`;
                else if (d.status === 'completed') {
                  if (!d.winner_id) statusHtml = `<span class="pka-badge protected">Berabere</span>`;
                  else if (d.winner_id === d.challenger_id) statusHtml = `<span class="pka-badge on">🏆 ${esc(d.challenger_name)}</span>`;
                  else statusHtml = `<span class="pka-badge on">🏆 ${esc(d.opponent_name)}</span>`;
                }
                return `<tr>
                  <td><div style="display:flex;align-items:center;gap:7px">${av(d.challenger_avatar_preset, d.challenger_avatar_url)}<strong>${esc(d.challenger_name)}</strong></div></td>
                  <td style="white-space:nowrap;font-weight:700">${cScore} <span style="color:#94a3b8">vs</span> ${oScore}</td>
                  <td><div style="display:flex;align-items:center;gap:7px">${av(d.opponent_avatar_preset, d.opponent_avatar_url)}<strong>${esc(d.opponent_name)}</strong></div></td>
                  <td>${statusHtml}</td>
                  <td style="font-size:11px;color:#64748b;white-space:nowrap">${esc(dt)}</td>
                </tr>`;
              }).join('') : `<tr><td colspan="5" style="text-align:center;color:#64748b;padding:20px">Henüz hiç 1v1 kapışma oynanmamış.</td></tr>`}
            </tbody>
          </table>
        </div>`;
      detailView.querySelector('#pkaDuelsBackBtn').onclick = () => {
        detailView.style.display = 'none';
        listView.style.display = 'block';
      };
    }

    const duelsBtn = container.querySelector('#pkaDuelsBtn');
    if (duelsBtn) duelsBtn.onclick = openDuelsView;

    async function openTasksAndAnnView() {
      stopTourPoll();
      listView.style.display = 'none';
      detailView.style.display = 'block';
      detailView.innerHTML = `<div style="text-align:center;color:#64748b;padding:18px;font-size:13px">Yükleniyor...</div>`;

      const [annRes, taskRes] = await Promise.all([
        client.from('duyurular').select('mesaj, aktif').eq('id', 1).maybeSingle(),
        client.from('gorevler').select('*').order('created_at', { ascending: false }).limit(5)
      ]);
      if (annRes.error || taskRes.error) {
        detailView.innerHTML = `
          <button type="button" class="pka-btn pka-btn-ghost" id="pkaTaskBackBtn">← Listeye Dön</button>
          <div class="pka-msg warn" style="margin-top:12px">⚠️ Ödev &amp; Duyuru için Supabase SQL Editor'da <strong>scripts/supabase_hepsi_tek_seferde.sql</strong> (veya <code>supabase_faz4_update.sql</code>) dosyasını çalıştırın.</div>`;
        detailView.querySelector('#pkaTaskBackBtn').onclick = () => { detailView.style.display = 'none'; listView.style.display = 'block'; };
        return;
      }

      const ann = annRes.data || { mesaj: '', aktif: false };
      const tasks = taskRes.data || [];
      const activeTask = tasks.find(t => t.aktif) || null;
      const turLabels = { test_q: 'Çözülen Soru', words: 'Kelime Sayısı', pv: 'Phrasal Verbs', conj: 'Bağlaçlar', duel: 'Düello' };

      detailView.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:14px">
          <button type="button" class="pka-btn pka-btn-ghost" id="pkaTaskBackBtn">← Listeye Dön</button>
          <div style="font-size:15px;font-weight:800;color:#07264D">🎯 Haftanın Görevi &amp; Kurum Duyuru Bandı</div>
        </div>
        <div class="pka-xray-grid">
          <div class="pka-panel">
            <h3>📢 Kurum İçi Duyuru Bandı</h3>
            <p style="font-size:11.5px;color:#64748b;margin:-6px 0 10px">Sayfanın en üstünde tüm öğrencilere görünen tek satırlık duyuru.</p>
            <input type="text" class="pka-input" id="pkaAnnInput" value="${esc(ann.mesaj || '')}" placeholder="Örn: Cuma 18:00'de canlı 60 sn kelime turnuvası var!" />
            <label class="pka-chk-row" style="margin-top:10px">
              <input type="checkbox" id="pkaAnnActive" ${ann.aktif ? 'checked' : ''} />
              <span>Duyuru bandı sitede aktif görünsün</span>
            </label>
            <button type="button" class="pka-btn pka-btn-primary" id="pkaAnnSaveBtn" style="margin-top:10px;width:100%">Duyuruyu Kaydet</button>
            <div id="pkaAnnMsg"></div>
          </div>

          <div class="pka-panel">
            <h3>🎯 Yeni Haftalık Görev / Ödev</h3>
            <div class="pka-field"><label>Görev Başlığı</label><input type="text" class="pka-input" id="pkaTaskTitle" placeholder="Örn: Bu Hafta 50 Soru Çöz" /></div>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <div class="pka-field" style="flex:1;min-width:120px">
                <label>Hedef Türü</label>
                <select class="pka-select" id="pkaTaskType" style="width:100%">
                  <option value="test_q">Çözülen Soru</option>
                  <option value="words">Öğrenilen Kelime</option>
                  <option value="pv">Phrasal Verbs</option>
                  <option value="conj">Bağlaçlar</option>
                </select>
              </div>
              <div class="pka-field" style="width:90px">
                <label>Sayı</label>
                <input type="number" class="pka-input" id="pkaTaskTarget" min="1" value="50" />
              </div>
              <div class="pka-field" style="flex:1;min-width:130px">
                <label>Son Tarih</label>
                <input type="date" class="pka-input" id="pkaTaskDate" />
              </div>
            </div>
            <button type="button" class="pka-btn pka-btn-green" id="pkaTaskCreateBtn" style="width:100%">Yeni Görevi Yayınla</button>
            <div id="pkaTaskMsg"></div>
          </div>
        </div>
        ${activeTask ? `
          <div class="pka-panel" style="margin-top:14px">
            <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:10px">
              <h3 style="margin:0">Aktif Görev: ${esc(activeTask.baslik)} (${esc(turLabels[activeTask.hedef_tur] || activeTask.hedef_tur)}: ${activeTask.hedef_sayi})</h3>
              <button type="button" class="pka-btn pka-btn-red" id="pkaTaskCloseBtn">Görevi Kapat</button>
            </div>
            <div class="pka-table-wrap">
              <table class="pka-table">
                <thead><tr><th>Öğrenci</th><th>İlerleme</th><th>Durum</th></tr></thead>
                <tbody>
                  ${rows.filter(r => !r.staffMember && r.aktif).map(r => {
                    const st = r.prog?.stats || {};
                    const cur = activeTask.hedef_tur === 'words' ? Number(r.prog?.known_count || 0)
                      : activeTask.hedef_tur === 'pv' ? Number(st.sections?.pv || 0)
                      : activeTask.hedef_tur === 'conj' ? Number(st.sections?.conj || 0)
                      : Number(st.tests?.total_q || 0);
                    const pct = Math.min(100, Math.round((cur / Math.max(1, activeTask.hedef_sayi)) * 100));
                    return `<tr><td><strong>${esc(r.ad_soyad || r.email)}</strong></td><td>${cur} / ${activeTask.hedef_sayi} (%${pct})</td><td>${pct >= 100 ? '<span class="pka-badge on">Tamamlandı</span>' : '<span class="pka-badge off">Devam ediyor</span>'}</td></tr>`;
                  }).join('') || '<tr><td colspan="3" style="text-align:center;color:#64748b;padding:12px">Aktif öğrenci yok.</td></tr>'}
                </tbody>
              </table>
            </div>
          </div>
        ` : ''}`;

      detailView.querySelector('#pkaTaskBackBtn').onclick = () => { detailView.style.display = 'none'; listView.style.display = 'block'; };
      detailView.querySelector('#pkaAnnSaveBtn').onclick = async () => {
        const mesaj = detailView.querySelector('#pkaAnnInput').value.trim();
        const aktif = detailView.querySelector('#pkaAnnActive').checked;
        const { error } = await client.from('duyurular').upsert({ id: 1, mesaj, aktif, updated_at: new Date().toISOString() });
        detailView.querySelector('#pkaAnnMsg').innerHTML = error
          ? `<div class="pka-msg err">${esc(error.message)}</div>`
          : `<div class="pka-msg ok">✓ Duyuru bandı güncellendi.</div>`;
      };
      detailView.querySelector('#pkaTaskCreateBtn').onclick = async () => {
        const baslik = detailView.querySelector('#pkaTaskTitle').value.trim();
        const hedef_tur = detailView.querySelector('#pkaTaskType').value;
        const hedef_sayi = Math.max(1, Number(detailView.querySelector('#pkaTaskTarget').value) || 50);
        const son_tarih = detailView.querySelector('#pkaTaskDate').value || null;
        if (!baslik) { detailView.querySelector('#pkaTaskMsg').innerHTML = `<div class="pka-msg err">Lütfen görev başlığı yazın.</div>`; return; }
        await client.from('gorevler').update({ aktif: false }).eq('aktif', true);
        const { error } = await client.from('gorevler').insert({ baslik, hedef_tur, hedef_sayi, son_tarih, aktif: true });
        if (error) { detailView.querySelector('#pkaTaskMsg').innerHTML = `<div class="pka-msg err">${esc(error.message)}</div>`; return; }
        openTasksAndAnnView();
      };
      const closeT = detailView.querySelector('#pkaTaskCloseBtn');
      if (closeT && activeTask) {
        closeT.onclick = async () => {
          await client.from('gorevler').update({ aktif: false }).eq('id', activeTask.id);
          openTasksAndAnnView();
        };
      }
    }

    async function openTournamentView() {
      stopTourPoll();
      listView.style.display = 'none';
      detailView.style.display = 'block';
      detailView.innerHTML = `<div style="text-align:center;color:#64748b;padding:18px;font-size:13px">Turnuva kontrol ediliyor...</div>`;

      const { data: activeRooms, error } = await client
        .from('turnuvalar')
        .select('*')
        .eq('aktif', true)
        .order('created_at', { ascending: false })
        .limit(1);

      if (error) {
        detailView.innerHTML = `
          <button type="button" class="pka-btn pka-btn-ghost" id="pkaTourBackBtn">← Listeye Dön</button>
          <div class="pka-msg warn" style="margin-top:12px">⚠️ Canlı Sınıf Turnuvası için Supabase SQL Editor'da <strong>scripts/supabase_hepsi_tek_seferde.sql</strong> dosyasını çalıştırın.</div>`;
        detailView.querySelector('#pkaTourBackBtn').onclick = () => { detailView.style.display = 'none'; listView.style.display = 'block'; };
        return;
      }

      const room = activeRooms && activeRooms[0];
      if (!room) {
        detailView.innerHTML = `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:14px">
            <button type="button" class="pka-btn pka-btn-ghost" id="pkaTourBackBtn">← Listeye Dön</button>
            <div style="font-size:15px;font-weight:800;color:#07264D">📺 Akıllı Tahta — Canlı Sınıf Turnuvası</div>
          </div>
          <div class="pka-panel" style="text-align:center;padding:28px">
            <div style="font-size:42px;margin-bottom:8px">🏆</div>
            <p style="font-size:13.5px;color:#475569;max-width:440px;margin:0 auto 16px">Dersin son 5 dakikasında tüm sınıfın telefonundan aynı 30 soruluk 60 saniye hız testinde yarışması için bir oda kodu oluşturun.</p>
            <button type="button" class="pka-btn pka-btn-primary" id="pkaStartTourBtn" style="padding:12px 22px;font-size:14px">🚀 Yeni Sınıf Turnuvası Başlat</button>
          </div>`;
        detailView.querySelector('#pkaTourBackBtn').onclick = () => { stopTourPoll(); detailView.style.display = 'none'; listView.style.display = 'block'; };
        detailView.querySelector('#pkaStartTourBtn').onclick = async () => {
          const kod = String(Math.floor(1000 + Math.random() * 9000));
          const seed = Math.floor(Math.random() * 2000000000) + 1;
          await client.from('turnuvalar').insert({ kod, baslik: 'Sınıf 60 Sn Turnuvası', seed, aktif: true });
          openTournamentView();
        };
        return;
      }

      async function drawBoard() {
        const { data: board } = await client.rpc('get_tournament_board', { p_kod: room.kod });
        const rowsB = board || [];
        const medal = (i) => i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}.`;
        const box = detailView.querySelector('#pkaTourBoardBox');
        if (!box) return;
        box.innerHTML = rowsB.length ? `
          <div class="pka-table-wrap">
            <table class="pka-table">
              <thead><tr><th>Sıra</th><th>Öğrenci</th><th>Doğru</th><th>Yanlış</th></tr></thead>
              <tbody>
                ${rowsB.map((b, i) => `<tr><td style="font-size:16px;font-weight:900">${medal(i)}</td><td><strong>${esc(b.display_name)}</strong></td><td style="color:#059669;font-weight:800">${b.score}</td><td style="color:#dc2626">${b.wrong}</td></tr>`).join('')}
              </tbody>
            </table>
          </div>` : `<div style="text-align:center;color:#64748b;padding:20px;font-size:13px">Öğrencilerin katılıp 60 saniyelik testi bitirmesi bekleniyor... (Her 4 sn'de otomatik yenilenir)</div>`;
      }

      detailView.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-bottom:14px">
          <button type="button" class="pka-btn pka-btn-ghost" id="pkaTourBackBtn">← Listeye Dön</button>
          <div style="display:flex;gap:8px">
            <button type="button" class="pka-btn pka-btn-blue" id="pkaTourRefreshBtn">Yenile</button>
            <button type="button" class="pka-btn pka-btn-red" id="pkaTourCloseBtn">Turnuvayı Kapat</button>
          </div>
        </div>
        <div style="text-align:center;background:#07264D;color:#fff;border-radius:16px;padding:20px;margin-bottom:14px">
          <div style="font-size:12px;color:#bfdbfe;font-weight:700;letter-spacing:1px">ARENA → 1v1 MEYDAN OKUMA → ODA KODU</div>
          <div style="font-size:48px;font-weight:900;letter-spacing:10px;margin-top:4px;color:#fde047">${esc(room.kod)}</div>
        </div>
        <div id="pkaTourBoardBox"></div>`;

      detailView.querySelector('#pkaTourBackBtn').onclick = () => { stopTourPoll(); detailView.style.display = 'none'; listView.style.display = 'block'; };
      detailView.querySelector('#pkaTourRefreshBtn').onclick = drawBoard;
      detailView.querySelector('#pkaTourCloseBtn').onclick = async () => {
        stopTourPoll();
        await client.from('turnuvalar').update({ aktif: false }).eq('kod', room.kod);
        openTournamentView();
      };
      drawBoard();
      tourPollTimer = setInterval(drawBoard, 4000);
    }

    const tourBtn = container.querySelector('#pkaTourBtn');
    if (tourBtn) tourBtn.onclick = openTournamentView;
    const taskBtn = container.querySelector('#pkaTaskBtn');
    if (taskBtn) taskBtn.onclick = openTasksAndAnnView;

    function openXrayView(r) {
      const st = (r.prog && r.prog.stats) || {};
      const secs = st.sections || {};
      const pos = st.pos || {};
      const tests = st.tests || {};
      const byMode = tests.by_mode || {};
      const weakTop = Array.isArray(st.weak_top) ? st.weak_top : [];

      const knownCnt = Number(r.prog?.known_count ?? secs.words ?? 0);
      const verifiedCnt = Number(st.verified_count || (st.verified_words ? Object.keys(st.verified_words).length : 0));
      const streakDays = Number(st.streak_days || 0);
      const activeMin = Number(st.active_min || 0);
      const sprintBest = Number(st.sprint_best || 0);
      const sprintStreakBest = Number(st.sprint_streak_best || 0);
      const fastClicks = Number(st.fast_clicks || 0);
      const totalQ = Number(tests.total_q || 0);
      const totalOk = Number(tests.total_ok || 0);
      const totalAcc = totalQ ? Math.round((totalOk / totalQ) * 100) : 0;
      const covInfo = (window.ProdilExtras && window.ProdilExtras.calcOsymCoverage)
        ? window.ProdilExtras.calcOsymCoverage(null, knownCnt)
        : { pct: 0, estimated: true };
      const badgeInfo = (window.ProdilExtras && window.ProdilExtras.computeBadges)
        ? window.ProdilExtras.computeBadges(st, knownCnt, r.prog?.duel_wins || 0)
        : { earned: [], all: [] };

      const secItems = [
        { label: "100'lük Çekirdek Kelime", cur: knownCnt, tot: 7626, color: '#07264D' },
        { label: 'Phrasal Verbs', cur: Number(secs.pv || 0), tot: 140, color: '#ea580c' },
        { label: 'Bağlaçlar', cur: Number(secs.conj || 0), tot: 60, color: '#c026d3' },
        { label: 'Edatlar', cur: Number(secs.prep || 0), tot: 64, color: '#0d9488' },
        { label: 'Hocamın Kelimeleri', cur: Number(secs.hocam || 0), tot: Number(secs.hocam_total || 0), color: '#2563eb' }
      ];

      const modeRows = Object.keys(byMode)
        .map(k => {
          const m = byMode[k] || {};
          const q = Number(m.q) || 0;
          const ok = Number(m.ok) || 0;
          const pct = q ? Math.round((ok / q) * 100) : 0;
          return { key: k, label: MODE_LABELS[k] || k, q, ok, pct };
        })
        .filter(x => x.q > 0)
        .sort((a, b) => a.pct - b.pct);

      detailView.innerHTML = `
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin-bottom:14px">
          <div style="display:flex;gap:8px;align-items:center">
            <button type="button" class="pka-btn pka-btn-ghost" id="pkaBackBtn">← Listeye Dön</button>
            <button type="button" class="pka-btn pka-btn-green" id="pkaXrayWpBtn">📲 Veliye WhatsApp Karnesi</button>
          </div>
          <div style="text-align:right">
            <div style="font-size:15px;font-weight:800;color:#07264D">${esc(r.ad_soyad || 'İsimsiz')}</div>
            <div style="font-size:11.5px;color:#64748b">${esc(r.email)} • Son çalışma: ${esc(lastSeenText(r.lastIso))} • ÖSYM Kapsama: ~%${covInfo.pct}</div>
          </div>
        </div>

        ${fastClicks > 0 ? `<div class="pka-msg warn">⚠️ <strong>Şüpheli Hızlı İşaretleme Tespit Edildi:</strong> Bu hesapta 15 saniye içinde 15+ kelimenin ardışık "Biliyorum" olarak işaretlendiği <strong>${fastClicks}</strong> oturum kaydedildi.</div>` : ''}

        <div class="pka-xray-kpi">
          <div class="pka-kpi"><div class="lbl">Beyan Edilen</div><div class="val">${knownCnt.toLocaleString('tr-TR')}</div><div class="sub">/ 7.626 kelime</div></div>
          <div class="pka-kpi"><div class="lbl">Testte Doğrulanmış</div><div class="val" style="color:#059669">${verifiedCnt.toLocaleString('tr-TR')}</div><div class="sub">Doğru çözülen farklı kelime</div></div>
          <div class="pka-kpi"><div class="lbl">Çözülen Soru</div><div class="val">${totalQ.toLocaleString('tr-TR')}</div><div class="sub">${totalQ ? `%${totalAcc} başarı (${totalOk} D)` : 'Henüz test yok'}</div></div>
          <div class="pka-kpi"><div class="lbl">Günlük Seri</div><div class="val">🔥 ${streakDays}</div><div class="sub">kesintisiz gün</div></div>
          <div class="pka-kpi"><div class="lbl">Aktif Çalışma</div><div class="val">${activeMin} dk</div><div class="sub">etkileşimli süre</div></div>
          <div class="pka-kpi"><div class="lbl">60 Sn Sprint Rekoru</div><div class="val">⚡ ${sprintBest}</div><div class="sub">En iyi seri: ${sprintStreakBest}</div></div>
        </div>

        <div class="pka-xray-grid">
          <div class="pka-panel">
            <h3>5 Bölüm Tamamlanma Haritası</h3>
            ${secItems.map(it => {
              const pct = it.tot > 0 ? Math.min(100, Math.round((it.cur / it.tot) * 100)) : 0;
              return `<div class="pka-bar-row">
                <div class="pka-bar-top">
                  <span>${esc(it.label)}</span>
                  <span>${it.cur.toLocaleString('tr-TR')}${it.tot > 0 ? ` / ${it.tot.toLocaleString('tr-TR')} (%${pct})` : ' kelime'}</span>
                </div>
                <div class="pka-bar-bg"><div class="pka-bar-fill" style="width:${pct}%;background:${it.color}"></div></div>
              </div>`;
            }).join('')}
            <div class="pka-pos-chips">
              ${Object.keys(POS_LABELS).map(k => `<span class="pka-pos-chip">${POS_LABELS[k]}: ${Number(pos[k] || 0)}</span>`).join('')}
            </div>
          </div>

          <div class="pka-panel">
            <h3>Test Türüne Göre Başarı Röntgeni (Zayıftan Güçlüye)</h3>
            ${modeRows.length ? modeRows.map(m => `
              <div class="pka-bar-row">
                <div class="pka-bar-top">
                  <span>${esc(m.label)}</span>
                  <span style="color:${barColor(m.pct)}">%${m.pct} (${m.ok} / ${m.q})</span>
                </div>
                <div class="pka-bar-bg"><div class="pka-bar-fill" style="width:${m.pct}%;background:${barColor(m.pct)}"></div></div>
              </div>
            `).join('') : `<p style="font-size:12px;color:#64748b;margin:0">Öğrenci henüz test çözmemiş. Test çözdükçe 11 test türünün güçlü/zayıf analizi burada oluşur.</p>`}
          </div>
        </div>

        <div class="pka-panel" style="margin-top:14px">
          <h3>🌐 Tüm Site Aktivitesi (Sınav Sayacı / Dersler / Egzersiz / Testler)</h3>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;font-size:12px">
            <div style="padding:10px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0"><strong>⏱️ Sınav Sayacı</strong><div style="color:#475569;margin-top:3px">${Number(st.site?.sayac?.mins || 0)} dk • ${Number(st.site?.sayac?.days || 0)} gün<br>${Number(st.site?.sayac?.exams || 0)} deneme${st.site?.sayac?.last_exam ? ` (${esc(st.site.sayac.last_exam)})` : ''}</div></div>
            <div style="padding:10px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0"><strong>🎓 Dersler</strong><div style="color:#475569;margin-top:3px">${Number(st.site?.dersler?.mins || 0)} dk • ${Number(st.site?.dersler?.visits || 0)} ziyaret<br>${Number(st.site?.dersler?.interactions || 0)} etkileşim</div></div>
            <div style="padding:10px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0"><strong>🧩 Egzersiz</strong><div style="color:#475569;margin-top:3px">${Number(st.site?.egzersiz?.mins || 0)} dk • ${Number(st.site?.egzersiz?.visits || 0)} ziyaret<br>${Number(st.site?.egzersiz?.interactions || 0)} alıştırma</div></div>
            <div style="padding:10px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0"><strong>📝 Testler</strong><div style="color:#475569;margin-top:3px">${Number(st.site?.testler?.mins || 0)} dk • ${Number(st.site?.testler?.tests_done || 0)} test<br>${st.site?.testler?.last_score ? `Son: ${esc(st.site.testler.last_score)}` : 'Skor yok'}</div></div>
          </div>
        </div>
        <div class="pka-panel" style="margin-top:14px">
          <h3>Kişisel Kara Liste (En Çok Yanılınan Kelimeler)</h3>
          ${weakTop.length ? `
            <div class="pka-trap-grid">
              ${weakTop.map(t => `<span class="pka-trap-chip"><strong>${esc(t.w)}</strong>${t.tr ? ` — ${esc(t.tr)}` : ''} <b>${t.miss}×</b></span>`).join('')}
            </div>
          ` : `<p style="font-size:12px;color:#64748b;margin:0">Kayıtlı yanlış kelime yok.</p>`}
        </div>
        ${badgeInfo.earned.length ? `
          <div class="pka-panel" style="margin-top:14px">
            <h3>🏅 Kazanılan Rozetler (${badgeInfo.earned.length} / ${badgeInfo.all.length})</h3>
            <div class="pka-trap-grid">
              ${badgeInfo.earned.map(b => `<span class="pka-trap-chip">${b.icon} ${esc(b.label)}</span>`).join('')}
            </div>
          </div>
        ` : ''}
      `;

      listView.style.display = 'none';
      detailView.style.display = 'block';
      detailView.querySelector('#pkaBackBtn').onclick = () => {
        detailView.style.display = 'none';
        listView.style.display = 'block';
      };
      const wpXrayBtn = detailView.querySelector('#pkaXrayWpBtn');
      if (wpXrayBtn) {
        wpXrayBtn.onclick = () => {
          if (window.ProdilExtras && window.ProdilExtras.openParentReport) window.ProdilExtras.openParentReport(r);
        };
      }
    }

    function openRoleEditor(r) {
      const curRoles = new Set(getUserRoles(r).filter(x => x !== 'ogrenci' && x !== 'super_admin'));
      const curPerms = Object.assign({}, r.yetkiler || {});

      detailView.innerHTML = `
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin-bottom:14px">
          <button type="button" class="pka-btn pka-btn-ghost" id="pkaRoleBackBtn">← Listeye Dön</button>
          <div style="text-align:right">
            <div style="font-size:15px;font-weight:800;color:#07264D">Rol &amp; Yetki Düzenle: ${esc(r.ad_soyad || 'İsimsiz')}</div>
            <div style="font-size:11.5px;color:#64748b">${esc(r.email)}</div>
          </div>
        </div>

        <div class="pka-xray-grid">
          <div class="pka-panel">
            <h3>1. Roller (Birden Fazla Seçilebilir)</h3>
            <p style="font-size:11.5px;color:#64748b;margin:-6px 0 12px">Örn: Bir kişiyi hem Öğretmen hem Personel yapabilirsiniz. Hiçbiri seçili değilse <strong>Öğrenci</strong> olur.</p>
            <div class="pka-chk-list">
              ${['admin', 'ogretmen', 'personel'].map(rk => `
                <label class="pka-chk-row">
                  <input type="checkbox" data-role-chk="${rk}" ${curRoles.has(rk) ? 'checked' : ''} />
                  <span>${esc(ROLE_META[rk].label)}</span>
                </label>
              `).join('')}
            </div>
          </div>

          <div class="pka-panel">
            <h3>2. İnce Yetki Onay Kutuları</h3>
            <p style="font-size:11.5px;color:#64748b;margin:-6px 0 12px">Bir rol seçtiğinizde varsayılan yetkiler işaretlenir; istediğiniz kutucuğun tikini kaldırabilirsiniz.</p>
            <div class="pka-chk-list">
              ${PERMISSIONS.map(p => `
                <label class="pka-chk-row">
                  <input type="checkbox" data-perm-chk="${p.key}" ${curPerms[p.key] ? 'checked' : ''} />
                  <span>${esc(p.label)}</span>
                </label>
              `).join('')}
            </div>
          </div>
        </div>

        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px">
          <button type="button" class="pka-btn pka-btn-ghost" id="pkaRoleCancelBtn">Vazgeç</button>
          <button type="button" class="pka-btn pka-btn-primary" id="pkaRoleSaveBtn">Rol ve Yetkileri Kaydet</button>
        </div>
        <div id="pkaRoleMsg"></div>
      `;

      // Rol işaretlenince o rolün varsayılan yetkilerini otomatik işaretle (tiki kaldırmak serbest)
      detailView.querySelectorAll('[data-role-chk]').forEach(chk => {
        chk.onchange = () => {
          if (chk.checked) {
            const preset = ROLE_PRESETS[chk.dataset.roleChk] || {};
            Object.keys(preset).forEach(pk => {
              if (preset[pk]) {
                const pChk = detailView.querySelector(`[data-perm-chk="${pk}"]`);
                if (pChk) pChk.checked = true;
              }
            });
          }
        };
      });

      const backToList = () => {
        detailView.style.display = 'none';
        listView.style.display = 'block';
      };
      detailView.querySelector('#pkaRoleBackBtn').onclick = backToList;
      detailView.querySelector('#pkaRoleCancelBtn').onclick = backToList;

      detailView.querySelector('#pkaRoleSaveBtn').onclick = async () => {
        const btn = detailView.querySelector('#pkaRoleSaveBtn');
        const msgEl = detailView.querySelector('#pkaRoleMsg');
        const selectedRoles = Array.from(detailView.querySelectorAll('[data-role-chk]:checked')).map(x => x.dataset.roleChk);
        const nextRoles = selectedRoles.length ? selectedRoles : ['ogrenci'];
        const nextRol = highestRole(nextRoles);
        const nextPerms = {};
        detailView.querySelectorAll('[data-perm-chk]').forEach(x => {
          nextPerms[x.dataset.permChk] = x.checked;
        });

        btn.disabled = true;
        btn.textContent = 'Kaydediliyor...';
        const { error } = await client
          .from('ogrenciler')
          .update({ rol: nextRol, roller: nextRoles, yetkiler: nextPerms })
          .eq('id', r.id);

        if (error) {
          msgEl.innerHTML = `<div class="pka-msg err">Kaydedilemedi: ${esc(error.message)}</div>`;
          btn.disabled = false;
          btn.textContent = 'Rol ve Yetkileri Kaydet';
          return;
        }

        r.rol = nextRol;
        r.roller = nextRoles;
        r.yetkiler = nextPerms;
        r.staffMember = isStaff(r);
        backToList();
        drawRows();
        showToast(`${r.email} rol ve yetkileri güncellendi.`, false);
      };

      listView.style.display = 'none';
      detailView.style.display = 'block';
    }

    const classFilterEl = container.querySelector('#pkaClassFilter');
    const trapsBox = container.querySelector('#pkaTrapsBox');

    function drawTraps(classVal) {
      if (!trapsBox) return;
      if (!canTraps) { trapsBox.innerHTML = ''; return; }
      const subset = classVal ? rows.filter(r => (r.sinif || '').trim() === classVal) : rows;
      const traps = buildClassTraps(subset);
      if (!traps.length) { trapsBox.innerHTML = ''; return; }
      trapsBox.innerHTML = `
        <details class="pka-traps" open>
          <summary>
            <span>⚠️ ${classVal ? `${esc(classVal)} Sınıfının` : 'Sınıfın'} Ortak Tuzakları (En Çok Yanılınan ${traps.length} Kelime)</span>
            <span style="font-size:11px;font-weight:600">Gizle / Göster</span>
          </summary>
          <div class="pka-trap-grid">
            ${traps.map(t => `<span class="pka-trap-chip" title="${esc(t.tr)}">${esc(t.w)} <b>${t.miss}×</b> (${t.students} öğr.)</span>`).join('')}
          </div>
        </details>`;
    }

    function drawRows() {
      const q = searchEl.value.trim().toLowerCase();
      const f = filterEl.value;
      const cls = classFilterEl ? classFilterEl.value : '';
      drawTraps(cls);
      const filtered = rows.filter(r => {
        if (q && !(`${r.ad_soyad || ''} ${r.email || ''} ${r.sinif || ''}`.toLowerCase().includes(q))) return false;
        if (cls && (r.sinif || '').trim() !== cls) return false;
        if (f === 'active' && (!r.aktif || r.staffMember)) return false;
        if (f === 'pending' && (r.aktif || r.staffMember)) return false;
        if (f === 'ghost' && !r.isGhost) return false;
        if (f === 'staff' && !r.staffMember) return false;
        return true;
      });

      if (!filtered.length) {
        tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;color:#64748b;padding:20px">Eşleşen kayıt bulunamadı.</td></tr>`;
        return;
      }

      tbody.innerHTML = filtered.map(r => {
        const isSuper = isSuperAdmin(r);
        const dateVal = r.bitis_tarihi ? r.bitis_tarihi.slice(0, 10) : '';
        const knownCnt = r.prog ? (r.prog.known_count || 0) : 0;
        const st = (r.prog && r.prog.stats) || {};
        const verifiedCnt = Number(st.verified_count || 0);
        const streak = Number(st.streak_days || 0);
        const sprintBest = Number(st.sprint_best || 0);
        const fastClicks = Number(st.fast_clicks || 0);

        const avHtml = (window.ProdilProfile && window.ProdilProfile.renderAvatarHtml)
          ? window.ProdilProfile.renderAvatarHtml(r, 30)
          : '';
        return `<tr data-id="${r.id}">
          <td>
            <div style="display:flex;align-items:center;gap:9px">
              ${avHtml}
              <div style="min-width:0">
                <div style="font-weight:700;color:#0f172a">${esc(r.ad_soyad || 'İsimsiz')}${r.sinif ? ` <span class="pka-badge" style="background:#f1f5f9;color:#334155;font-size:10px">${esc(r.sinif)}</span>` : ''}</div>
                <div style="font-size:11px;color:#64748b">${esc(r.email)}</div>
                <div class="pka-seen ${r.isGhost ? 'ghost' : ''}">Son: ${esc(lastSeenText(r.lastIso))}${!r.staffMember && canApprove ? ` • <input type="text" list="pkaClassList" data-sinif-id="${r.id}" value="${esc(r.sinif || '')}" placeholder="Sınıf" style="width:68px;padding:1px 5px;border:1px solid #cbd5e1;border-radius:6px;font-size:10.5px;margin-left:3px" />` : ''}</div>
              </div>
            </div>
          </td>
          <td>${renderRoleBadges(r)}</td>
          <td>
            <div><strong>${knownCnt.toLocaleString('tr-TR')}</strong> <span style="color:#64748b;font-size:11px">/ 7.626</span> <span style="color:#059669;font-size:11px;font-weight:700">(✓ ${verifiedCnt})</span></div>
            <div class="pka-mini-stats">
              <span class="pka-mini-tag">🔥 ${streak}g</span>
              <span class="pka-mini-tag">⚡ ${sprintBest}</span>
              ${fastClicks > 0 ? `<span class="pka-mini-tag warn" title="15 sn içinde 15+ hızlı işaretleme: ${fastClicks} kez">⚠️ Hızlı ${fastClicks}×</span>` : ''}
            </div>
          </td>
          <td>
            ${r.staffMember || !canApprove ? `<span style="color:#64748b;font-size:11px">${r.staffMember ? 'Süresiz' : (dateVal || 'Süresiz')}</span>` : `
              <div style="display:flex;align-items:center;gap:6px">
                <input type="date" class="pka-date" value="${dateVal}" data-date-id="${r.id}" />
                ${dateVal ? `<button type="button" class="pka-btn pka-btn-ghost" data-clear-date="${r.id}" style="padding:4px 7px;font-size:11px" title="Süresiz yap">×</button>` : ''}
              </div>
            `}
          </td>
          <td>
            <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
              ${canXray ? `<button type="button" class="pka-btn pka-btn-blue" data-xray-id="${r.id}">Röntgen</button>` : ''}
              ${canXray && !r.staffMember ? `<button type="button" class="pka-btn pka-btn-ghost" data-wp-rep="${r.id}" title="Veli WhatsApp Başarı Karnesi">📲 WP</button>` : ''}
              ${isSuper ? `<span class="pka-badge protected" title="Baş Sistem Yöneticisi hesabı korunmaktadır">🔒 Korunan</span>` : `
                ${canManageRoles ? `<button type="button" class="pka-btn pka-btn-purple" data-role-id="${r.id}">Yetki</button>` : ''}
                ${!r.staffMember && canApprove ? `
                  <button type="button" class="pka-btn ${r.aktif ? 'pka-btn-red' : 'pka-btn-green'}" data-toggle-id="${r.id}">
                    ${r.aktif ? 'Kilitle' : 'Kilidi Aç'}
                  </button>
                ` : ''}
              `}
            </div>
          </td>
        </tr>`;
      }).join('');

      tbody.querySelectorAll('[data-sinif-id]').forEach(inp => {
        inp.onchange = async () => {
          const id = inp.dataset.sinifId;
          const row = rows.find(x => x.id === id);
          if (!row) return;
          const val = inp.value.trim();
          const { error } = await client.from('ogrenciler').update({ sinif: val }).eq('id', id);
          if (error) { showToast('Sınıf kaydedilemedi: ' + error.message, true); return; }
          row.sinif = val;
          showToast(`${row.email} sınıfı güncellendi: ${val || '—'}`, false);
          drawRows();
        };
      });

      tbody.querySelectorAll('[data-xray-id]').forEach(btn => {
        btn.onclick = () => {
          const row = rows.find(x => x.id === btn.dataset.xrayId);
          if (row) openXrayView(row);
        };
      });

      tbody.querySelectorAll('[data-wp-rep]').forEach(btn => {
        btn.onclick = () => {
          const row = rows.find(x => x.id === btn.dataset.wpRep);
          if (row && window.ProdilExtras && window.ProdilExtras.openParentReport) {
            window.ProdilExtras.openParentReport(row);
          }
        };
      });

      tbody.querySelectorAll('[data-role-id]').forEach(btn => {
        btn.onclick = () => {
          const row = rows.find(x => x.id === btn.dataset.roleId);
          if (row && !isSuperAdmin(row)) openRoleEditor(row);
        };
      });

      tbody.querySelectorAll('[data-toggle-id]').forEach(btn => {
        btn.onclick = async () => {
          const id = btn.dataset.toggleId;
          const row = rows.find(x => x.id === id);
          if (!row) return;
          const nextVal = !row.aktif;
          btn.disabled = true;
          const { error } = await client.from('ogrenciler').update({ aktif: nextVal }).eq('id', id);
          if (error) {
            showToast('Güncellenemedi: ' + error.message, true);
            btn.disabled = false;
            return;
          }
          row.aktif = nextVal;
          showToast(`${row.email} için kilit ${nextVal ? 'açıldı' : 'kapatıldı'}.`, false);
          drawRows();
        };
      });

      tbody.querySelectorAll('[data-date-id]').forEach(inp => {
        inp.onchange = async () => {
          const id = inp.dataset.dateId;
          const row = rows.find(x => x.id === id);
          if (!row) return;
          const iso = inp.value ? new Date(inp.value + 'T23:59:59').toISOString() : null;
          const { error } = await client.from('ogrenciler').update({ bitis_tarihi: iso }).eq('id', id);
          if (error) {
            showToast('Tarih kaydedilemedi: ' + error.message, true);
            return;
          }
          row.bitis_tarihi = iso;
          showToast(`${row.email} bitiş tarihi güncellendi.`, false);
          drawRows();
        };
      });

      tbody.querySelectorAll('[data-clear-date]').forEach(btn => {
        btn.onclick = async () => {
          const id = btn.dataset.clearDate;
          const row = rows.find(x => x.id === id);
          if (!row) return;
          const { error } = await client.from('ogrenciler').update({ bitis_tarihi: null }).eq('id', id);
          if (error) {
            showToast('Tarih temizlenemedi: ' + error.message, true);
            return;
          }
          row.bitis_tarihi = null;
          showToast(`${row.email} süresiz yapıldı.`, false);
          drawRows();
        };
      });
    }

    searchEl.oninput = drawRows;
    filterEl.onchange = drawRows;
    if (classFilterEl) classFilterEl.onchange = drawRows;
    drawRows();

    container.querySelector('#pkaReloadBtn').onclick = () => mount(container, opts);
    container.querySelector('#pkaLogoutBtn').onclick = async () => {
      await client.auth.signOut();
      if (opts.onLogout) opts.onLogout();
      else renderLogin(container, opts);
    };
  }

  function openModal() {
    let modal = document.getElementById('pkaModalOverlay');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'pkaModalOverlay';
      modal.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(15,23,42,.65);backdrop-filter:blur(3px);display:flex;align-items:flex-start;justify-content:center;padding:84px 16px 24px;overflow-y:auto';
      modal.innerHTML = `<div id="pkaModalBox" style="width:100%;max-width:1180px;position:relative">
        <button type="button" id="pkaModalClose" style="position:absolute;top:28px;right:28px;z-index:5;background:rgba(255,255,255,.18);color:#fff;border:none;border-radius:8px;width:30px;height:30px;font-size:18px;line-height:1;cursor:pointer">×</button>
        <div id="pkaModalMount"></div>
      </div>`;
      document.body.appendChild(modal);
      modal.querySelector('#pkaModalClose').onclick = () => { stopTourPoll(); modal.style.display = 'none'; };
      modal.onclick = (e) => { if (e.target === modal) { stopTourPoll(); modal.style.display = 'none'; } };
    }
    modal.style.display = 'flex';
    mount(modal.querySelector('#pkaModalMount'), {
      onLogout: () => { location.reload(); }
    });
  }

  window.ProdilKelimeAdmin = { mount, openModal };
})();
