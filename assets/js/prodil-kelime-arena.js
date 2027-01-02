/**
 * Prodil Eğitim Portalı - Faz 3: 4'lü Liderlik Kürsüsü & 1v1 60 Sn Meydan Okuma (Düello)
 */
(function () {
  const SUPABASE_URL = 'https://pcmrtzhopgmgipkztbyv.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_t2KAWMvkEEJfFmti4We8KQ_j_7ep75G';
  let sb = null;
  let realtimeSub = null;
  let duelTimer = null;

  function getClient() {
    if (!sb && window.supabase && window.supabase.createClient) {
      sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
    }
    return sb;
  }

  function esc(s) {
    return String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  }

  function currentWeekKey() {
    const d = new Date();
    const utc = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    const dayNum = utc.getUTCDay() || 7;
    utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
    const weekNo = Math.ceil((((utc - yearStart) / 86400000) + 1) / 7);
    return `${utc.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
  }

  function shortMeaning(tr) {
    if (!tr) return '';
    return String(tr).split(/\.\s+/)[0].replace(/\s*\([^)]*\)/g, '').split(/[;,]/).map(x => x.trim()).filter(Boolean).slice(0, 2).join(', ');
  }

  // Mulberry32 — iki öğrenciye birebir aynı 30 soruyu üretir
  function mulberry32(a) {
    let t = a >>> 0;
    return function () {
      t += 0x6D2B79F5;
      let r = Math.imul(t ^ (t >>> 15), 1 | t);
      r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  }

  function buildSeededQuestions(seed, count = 30) {
    const rng = mulberry32(Number(seed) || 12345);
    const all = (window.YDT_RADAR && Array.isArray(window.YDT_RADAR.words)) ? window.YDT_RADAR.words : [];
    const pool = all
      .filter(w => w && !w.sw && w.tr && shortMeaning(w.tr).length >= 2)
      .slice(0, 600); // İlk 600 kelime havuzu — ücretsiz/premium kullanıcıların ikisinde de uyumlu çalışır

    const idxs = pool.map((_, i) => i);
    for (let i = idxs.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = idxs[i]; idxs[i] = idxs[j]; idxs[j] = tmp;
    }

    const total = Math.min(count, idxs.length);
    const qs = [];
    for (let q = 0; q < total; q++) {
      const target = pool[idxs[q]];
      const correctTr = shortMeaning(target.tr);
      const opts = [correctTr];
      let guard = 0;
      while (opts.length < 4 && guard < 80) {
        guard++;
        const cand = pool[Math.floor(rng() * pool.length)];
        const m = shortMeaning(cand.tr);
        if (cand.l !== target.l && m.length >= 2 && !opts.includes(m)) {
          opts.push(m);
        }
      }
      for (let i = opts.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        const tmp = opts[i]; opts[i] = opts[j]; opts[j] = tmp;
      }
      qs.push({ word: target.l, pos: target.p || '', opts, answer: correctTr });
    }
    return qs;
  }

  function avatarHtml(obj, size = 30) {
    if (window.ProdilProfile && window.ProdilProfile.renderAvatarHtml) {
      return window.ProdilProfile.renderAvatarHtml(obj, size);
    }
    return `<span style="width:${size}px;height:${size}px;border-radius:999px;background:#07264D;color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:12px;font-weight:800">?</span>`;
  }

  function injectStyles() {
    if (document.getElementById('pka2-styles')) return;
    const st = document.createElement('style');
    st.id = 'pka2-styles';
    st.textContent = `
      .pka2-overlay{position:fixed;inset:0;z-index:9999;background:rgba(15,23,42,.68);backdrop-filter:blur(3px);display:flex;align-items:flex-start;justify-content:center;padding:84px 14px 24px;overflow-y:auto;font-family:Inter,system-ui,-apple-system,sans-serif}
      .pka2-modal{background:#fff;border:1px solid #e2e8f0;border-radius:18px;box-shadow:0 22px 54px rgba(15,23,42,.28);width:100%;max-width:780px;overflow:hidden;color:#0f172a}
      .pka2-head{background:#07264D;color:#fff;padding:15px 20px;display:flex;align-items:center;justify-content:space-between;gap:12px}
      .pka2-head h3{margin:0;font-size:16px;font-weight:800}
      .pka2-head p{margin:2px 0 0;font-size:11.5px;color:#bfdbfe}
      .pka2-close{background:rgba(255,255,255,.16);color:#fff;border:none;border-radius:8px;width:30px;height:30px;font-size:18px;line-height:1;cursor:pointer}
      .pka2-close:hover{background:rgba(255,255,255,.28)}
      .pka2-tabs{display:flex;gap:6px;padding:10px 18px;border-bottom:1px solid #e2e8f0;background:#f8fafc;overflow-x:auto}
      .pka2-tab{border:none;background:transparent;color:#475569;font-size:12.5px;font-weight:700;padding:8px 13px;border-radius:10px;cursor:pointer;white-space:nowrap}
      .pka2-tab.active{background:#07264D;color:#fff}
      .pka2-subtabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px}
      .pka2-subtab{border:1px solid #cbd5e1;background:#fff;color:#334155;font-size:11.5px;font-weight:700;padding:6px 10px;border-radius:999px;cursor:pointer}
      .pka2-subtab.active{background:#eff6ff;border-color:#1d4ed8;color:#1d4ed8}
      .pka2-body{padding:16px 20px}
      .pka2-list{display:grid;gap:8px}
      .pka2-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border:1px solid #e2e8f0;border-radius:12px;background:#fff}
      .pka2-row.me{background:#eff6ff;border-color:#93c5fd}
      .pka2-row-left{display:flex;align-items:center;gap:10px;min-width:0}
      .pka2-rank{width:28px;text-align:center;font-size:14px;font-weight:800;color:#475569;flex-shrink:0}
      .pka2-name{font-size:13px;font-weight:700;color:#0f172a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .pka2-sub{font-size:11px;color:#64748b}
      .pka2-score{font-size:14px;font-weight:800;color:#07264D;white-space:nowrap}
      .pka2-btn{border:none;border-radius:9px;padding:7px 11px;font-size:11.5px;font-weight:700;cursor:pointer;white-space:nowrap}
      .pka2-btn-primary{background:#07264D;color:#fff}
      .pka2-btn-green{background:#059669;color:#fff}
      .pka2-btn-red{background:#dc2626;color:#fff}
      .pka2-btn-ghost{background:#f1f5f9;color:#334155;border:1px solid #cbd5e1}
      .pka2-note{font-size:11px;color:#64748b;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:8px 11px;margin-top:12px}
      .pka2-msg{padding:10px 12px;border-radius:10px;font-size:12px;font-weight:600;margin-bottom:10px}
      .pka2-msg.warn{background:#fffbeb;color:#b45309;border:1px solid #fcd34d}
      .pka2-msg.err{background:#fef2f2;color:#b91c1c;border:1px solid #fecaca}
      .pka2-msg.ok{background:#ecfdf5;color:#047857;border:1px solid #a7f3d0}
      .pka2-badge{display:inline-flex;align-items:center;padding:3px 8px;border-radius:999px;font-size:10.5px;font-weight:700}
      .pka2-badge.win{background:#dcfce7;color:#15803d}
      .pka2-badge.lose{background:#fee2e2;color:#b91c1c}
      .pka2-badge.draw{background:#f1f5f9;color:#475569}
      .pka2-badge.wait{background:#fffbeb;color:#b45309}
      .pka2-search{width:100%;box-sizing:border-box;padding:8px 12px;border:1px solid #cbd5e1;border-radius:10px;font-size:13px;margin-bottom:10px}
      .pka2-match-bar{display:flex;align-items:center;justify-content:space-between;background:#07264D;color:#fff;padding:10px 14px;border-radius:12px;margin-bottom:14px;font-size:13px;font-weight:800}
      .pka2-word{text-align:center;font-size:26px;font-weight:900;color:#07264D;margin:10px 0 4px}
      .pka2-opts{display:grid;gap:8px;margin-top:14px}
      .pka2-opt{text-align:left;padding:11px 14px;border-radius:12px;border:1.5px solid #cbd5e1;background:#fff;font-size:13px;font-weight:600;color:#0f172a;cursor:pointer;transition:.12s}
      .pka2-opt:hover{border-color:#07264D;background:#f8fafc}
      .pka2-opt.ok{background:#dcfce7;border-color:#16a34a;color:#14532d}
      .pka2-opt.bad{background:#fee2e2;border-color:#dc2626;color:#7f1d1d}
    `;
    document.head.appendChild(st);
  }

  function stopDuelTimer() {
    if (duelTimer) {
      clearInterval(duelTimer);
      duelTimer = null;
    }
  }

  async function refreshBadge(userId) {
    const badge = document.getElementById('prodilArenaBadge');
    if (!userId) {
      if (badge) badge.classList.add('hidden');
      return;
    }
    const client = getClient();
    if (!client) return;
    try {
      const { data, error } = await client
        .from('duellolar')
        .select('id, challenger_id, opponent_id, status, challenger_score, opponent_score')
        .or(`challenger_id.eq.${userId},opponent_id.eq.${userId}`)
        .in('status', ['pending', 'accepted']);
      if (error || !data) return;
      const pendingCount = data.filter(d => {
        if (d.opponent_id === userId && d.opponent_score === null) return true;
        if (d.challenger_id === userId && d.challenger_score === null) return true;
        return false;
      }).length;
      if (badge) {
        badge.textContent = String(pendingCount);
        badge.classList.toggle('hidden', pendingCount === 0);
      }

      if (!realtimeSub) {
        realtimeSub = client
          .channel('prodil-duels-' + userId)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'duellolar' }, () => {
            refreshBadge(userId);
          })
          .subscribe();
      }
    } catch (_) {}
  }

  function openModal(user, student) {
    injectStyles();
    if (!user) {
      if (window.ProdilAuth && window.ProdilAuth.openAuthModal) window.ProdilAuth.openAuthModal();
      return;
    }

    let overlay = document.getElementById('pka2Overlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'pka2Overlay';
      overlay.className = 'pka2-overlay';
      document.body.appendChild(overlay);
      overlay.onclick = (e) => {
        if (e.target === overlay) { stopDuelTimer(); overlay.style.display = 'none'; }
      };
    }

    let mainTab = 'leaders';
    let boardType = 'sprint';
    let classScope = '';
    let activeMatch = null;
    let oppsCache = [];
    let duelsCache = [];

    function renderShell(contentHtml) {
      overlay.style.display = 'flex';
      overlay.innerHTML = `
        <div class="pka2-modal">
          <div class="pka2-head">
            <div>
              <h3>🏆 Prodil Arena — Liderlik &amp; 1v1 Düello</h3>
              <p>Hafta: ${esc(currentWeekKey())} • Eşit sorularla adil yarış</p>
            </div>
            <button type="button" class="pka2-close" id="pka2CloseBtn">×</button>
          </div>
          ${activeMatch ? '' : `
            <div class="pka2-tabs">
              <button type="button" class="pka2-tab ${mainTab === 'leaders' ? 'active' : ''}" data-mt="leaders">🏆 Liderlik Kürsüsü</button>
              <button type="button" class="pka2-tab ${mainTab === 'duels' ? 'active' : ''}" data-mt="duels">⚔️ 1v1 Meydan Okuma</button>
            </div>
          `}
          <div class="pka2-body" id="pka2Body">${contentHtml}</div>
        </div>
      `;
      overlay.querySelector('#pka2CloseBtn').onclick = () => {
        stopDuelTimer();
        activeMatch = null;
        overlay.style.display = 'none';
      };
      overlay.querySelectorAll('[data-mt]').forEach(btn => {
        btn.onclick = () => {
          mainTab = btn.dataset.mt;
          if (mainTab === 'leaders') loadLeaderboard();
          else loadDuels();
        };
      });
    }

    async function loadLeaderboard() {
      const boards = [
        { id: 'sprint', label: '⚡ 60 Sn Sprint', unit: 'doğru' },
        { id: 'weekly', label: '🏆 Haftalık XP', unit: 'XP' },
        { id: 'streak', label: '🔥 Günlük Seri', unit: 'gün' },
        { id: 'duel', label: '⚔️ Düello', unit: 'galibiyet' }
      ];
      const curMeta = boards.find(b => b.id === boardType) || boards[0];

      renderShell(`
        <div class="pka2-subtabs">
          ${boards.map(b => `<button type="button" class="pka2-subtab ${boardType === b.id ? 'active' : ''}" data-bt="${b.id}">${b.label}</button>`).join('')}
        </div>
        <div style="text-align:center;color:#64748b;font-size:12.5px;padding:18px">Sıralama yükleniyor...</div>
      `);
      overlay.querySelectorAll('[data-bt]').forEach(b => {
        b.onclick = () => { boardType = b.dataset.bt; loadLeaderboard(); };
      });

      const client = getClient();
      const mySinif = String(student?.sinif || '').trim();
      const scopeBar = mySinif ? `
        <div style="display:flex;gap:6px;margin-bottom:10px">
          <button type="button" class="pka2-subtab ${classScope === '' ? 'active' : ''}" data-scope="">🌐 Tüm Prodil</button>
          <button type="button" class="pka2-subtab ${classScope === mySinif ? 'active' : ''}" data-scope="${esc(mySinif)}">🏫 Sadece ${esc(mySinif)}</button>
        </div>` : '';
      let { data, error } = await client.rpc('get_leaderboard', { board_type: boardType, week_id: currentWeekKey(), p_sinif: classScope });
      if (error && /p_sinif|function/i.test(error.message || '')) {
        const fb = await client.rpc('get_leaderboard', { board_type: boardType, week_id: currentWeekKey() });
        data = fb.data;
        error = fb.error;
      }

      if (error) {
        renderShell(`
          <div class="pka2-subtabs">
            ${boards.map(b => `<button type="button" class="pka2-subtab ${boardType === b.id ? 'active' : ''}" data-bt="${b.id}">${b.label}</button>`).join('')}
          </div>
          <div class="pka2-msg warn">⚠️ Liderlik tablosu henüz kurulmamış. Supabase SQL Editor'da <strong>scripts/supabase_arena_update.sql</strong> dosyasını çalıştırın. (${esc(error.message)})</div>
        `);
        overlay.querySelectorAll('[data-bt]').forEach(b => { b.onclick = () => { boardType = b.dataset.bt; loadLeaderboard(); }; });
        return;
      }

      const list = data || [];
      const medal = (idx) => idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `${idx + 1}.`;

      renderShell(`
        ${scopeBar}
        <div class="pka2-subtabs">
          ${boards.map(b => `<button type="button" class="pka2-subtab ${boardType === b.id ? 'active' : ''}" data-bt="${b.id}">${b.label}</button>`).join('')}
        </div>
        <div class="pka2-list">
          ${list.length ? list.map((r, i) => `
            <div class="pka2-row ${r.is_me ? 'me' : ''}">
              <div class="pka2-row-left">
                <div class="pka2-rank">${medal(i)}</div>
                ${avatarHtml(r, 32)}
                <div style="min-width:0">
                  <div class="pka2-name">${esc(r.display_name)} ${r.is_me ? '<span style="color:#1d4ed8;font-size:11px">(Sen)</span>' : ''}</div>
                  <div class="pka2-sub">${boardType === 'duel' ? `${r.sub_value || 0} maç oynadı` : `${Number(r.sub_value || 0).toLocaleString('tr-TR')} kelime`}</div>
                </div>
              </div>
              <div class="pka2-score">${Number(r.score || 0).toLocaleString('tr-TR')} <span style="font-size:11px;font-weight:600;color:#64748b">${curMeta.unit}</span></div>
            </div>
          `).join('') : `<div style="text-align:center;color:#64748b;font-size:12.5px;padding:18px">Bu tabloda henüz skor yok. İlk sırayı sen kap!</div>`}
        </div>
        <div class="pka2-note">
          <strong>Adil XP Kuralı:</strong> Normal kart +1 XP (hızlı işaretleme hariç) · Test doğrusu +5 XP · Yanlışlarını düzeltme +10 XP · Düello galibiyeti +25 XP. Haftalık XP her Pazartesi sıfırlanır.
        </div>
      `);
      overlay.querySelectorAll('[data-bt]').forEach(b => {
        b.onclick = () => { boardType = b.dataset.bt; loadLeaderboard(); };
      });
      overlay.querySelectorAll('[data-scope]').forEach(b => {
        b.onclick = () => { classScope = b.dataset.scope; loadLeaderboard(); };
      });
    }

    async function loadDuels() {
      renderShell(`<div style="text-align:center;color:#64748b;font-size:12.5px;padding:18px">Meydan okumalar yükleniyor...</div>`);
      const client = getClient();
      const [duelRes, oppRes] = await Promise.all([
        client.from('duellolar').select('*').or(`challenger_id.eq.${user.id},opponent_id.eq.${user.id}`).order('created_at', { ascending: false }).limit(30),
        client.rpc('get_duel_opponents')
      ]);

      if (duelRes.error || oppRes.error) {
        const msg = duelRes.error?.message || oppRes.error?.message || '';
        renderShell(`<div class="pka2-msg warn">⚠️ Düello sistemi henüz kurulmamış. Supabase SQL Editor'da <strong>scripts/supabase_arena_update.sql</strong> dosyasını çalıştırın. (${esc(msg)})</div>`);
        return;
      }

      duelsCache = duelRes.data || [];
      oppsCache = oppRes.data || [];
      const oppMap = new Map(oppsCache.map(o => [o.id, o]));
      refreshBadge(user.id);

      const activeDuels = duelsCache.filter(d => d.status !== 'completed' && d.status !== 'declined');
      const pastDuels = duelsCache.filter(d => d.status === 'completed');

      renderShell(`
        <div style="margin-bottom:16px;padding:12px 14px;border-radius:12px;border:1.5px solid #c7d2fe;background:#eef2ff">
          <div style="font-size:13px;font-weight:800;color:#1e3a8a;margin-bottom:6px">📺 Sınıf Turnuvasına Katıl (4 Haneli Oda Kodu)</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <input type="text" id="pka2RoomCode" maxlength="6" placeholder="Örn: 4821" style="flex:1;min-width:120px;padding:8px 12px;border:1px solid #a5b4fc;border-radius:9px;font-size:14px;font-weight:800;letter-spacing:2px;text-transform:uppercase" />
            <button type="button" class="pka2-btn pka2-btn-primary" id="pka2JoinRoomBtn" style="padding:8px 16px">Katıl &amp; Başla</button>
          </div>
          <div id="pka2RoomMsg" style="margin-top:6px;font-size:11.5px;font-weight:600;color:#b91c1c"></div>
        </div>

        <div style="margin-bottom:16px">
          <div style="font-size:13px;font-weight:800;color:#07264D;margin-bottom:8px">Aktif &amp; Bekleyen Kapışmalar (${activeDuels.length})</div>
          <div class="pka2-list" id="pka2ActiveList">
            ${activeDuels.length ? activeDuels.map(d => {
              const iAmChallenger = d.challenger_id === user.id;
              const otherId = iAmChallenger ? d.opponent_id : d.challenger_id;
              const other = oppMap.get(otherId) || { display_name: 'Rakip', avatar_preset: 'owl' };
              const myScore = iAmChallenger ? d.challenger_score : d.opponent_score;
              const canPlay = myScore === null;
              return `<div class="pka2-row">
                <div class="pka2-row-left">
                  ${avatarHtml(other, 32)}
                  <div>
                    <div class="pka2-name">${esc(other.display_name)}</div>
                    <div class="pka2-sub">${iAmChallenger ? 'Sen meydan okudun' : 'Sana meydan okudu!'} ${myScore !== null ? `• Skorun: ${myScore}` : ''}</div>
                  </div>
                </div>
                <div style="display:flex;gap:6px;align-items:center">
                  ${canPlay ? `
                    <button type="button" class="pka2-btn pka2-btn-green" data-play-duel="${d.id}">${iAmChallenger ? 'Skorunu Oyna' : 'Kabul Et & Oyna'}</button>
                    ${!iAmChallenger && d.status === 'pending' ? `<button type="button" class="pka2-btn pka2-btn-ghost" data-decline-duel="${d.id}">Reddet</button>` : ''}
                  ` : `<span class="pka2-badge wait">Rakip bekleniyor</span>`}
                </div>
              </div>`;
            }).join('') : `<div class="pka2-sub">Şu an bekleyen bir kapışma yok. Aşağıdan bir rakip seçip meydan oku!</div>`}
          </div>
        </div>

        <div style="margin-bottom:16px">
          <div style="font-size:13px;font-weight:800;color:#07264D;margin-bottom:8px">Yeni Meydan Okuma (60 Sn · Aynı 30 Soru)</div>
          <input type="search" class="pka2-search" id="pka2OppSearch" placeholder="Rakip ara..." />
          <div class="pka2-list" id="pka2OppList" style="max-height:220px;overflow-y:auto"></div>
        </div>

        ${pastDuels.length ? `
          <div>
            <div style="font-size:13px;font-weight:800;color:#07264D;margin-bottom:8px">Son Kapışma Sonuçları</div>
            <div class="pka2-list">
              ${pastDuels.slice(0, 8).map(d => {
                const iAmChallenger = d.challenger_id === user.id;
                const other = oppMap.get(iAmChallenger ? d.opponent_id : d.challenger_id) || { display_name: 'Rakip', avatar_preset: 'owl' };
                const myS = iAmChallenger ? d.challenger_score : d.opponent_score;
                const opS = iAmChallenger ? d.opponent_score : d.challenger_score;
                const badge = d.winner_id === user.id
                  ? `<span class="pka2-badge win">Kazandın (+25 XP)</span>`
                  : (d.winner_id === null ? `<span class="pka2-badge draw">Berabere</span>` : `<span class="pka2-badge lose">Kaybettin</span>`);
                return `<div class="pka2-row">
                  <div class="pka2-row-left">
                    ${avatarHtml(other, 28)}
                    <div><div class="pka2-name">${esc(other.display_name)}</div><div class="pka2-sub">${myS} – ${opS}</div></div>
                  </div>
                  ${badge}
                </div>`;
              }).join('')}
            </div>
          </div>
        ` : ''}
      `);

      const drawOpps = () => {
        const q = (overlay.querySelector('#pka2OppSearch')?.value || '').trim().toLowerCase();
        const filtered = oppsCache.filter(o => !q || String(o.display_name || '').toLowerCase().includes(q));
        const listEl = overlay.querySelector('#pka2OppList');
        if (!listEl) return;
        listEl.innerHTML = filtered.length ? filtered.map(o => `
          <div class="pka2-row">
            <div class="pka2-row-left">
              ${avatarHtml(o, 30)}
              <div>
                <div class="pka2-name">${esc(o.display_name)}</div>
                <div class="pka2-sub">⚡ Sprint: ${o.sprint_best || 0} • ⚔️ Galibiyet: ${o.duel_wins || 0}</div>
              </div>
            </div>
            <button type="button" class="pka2-btn pka2-btn-primary" data-challenge="${o.id}">⚔️ Meydan Oku</button>
          </div>
        `).join('') : `<div class="pka2-sub">Rakip bulunamadı.</div>`;

        listEl.querySelectorAll('[data-challenge]').forEach(btn => {
          btn.onclick = async () => {
            btn.disabled = true;
            btn.textContent = 'Oluşturuluyor...';
            const seed = Math.floor(Math.random() * 2000000000) + 1;
            const { data: created, error } = await client
              .from('duellolar')
              .insert({ challenger_id: user.id, opponent_id: btn.dataset.challenge, seed, status: 'pending' })
              .select()
              .single();
            if (error || !created) {
              btn.disabled = false;
              btn.textContent = '⚔️ Meydan Oku';
              alert('Düello başlatılamadı: ' + (error?.message || 'Bilinmeyen hata'));
              return;
            }
            runDuelMatch(created);
          };
        });
      };

      const searchInp = overlay.querySelector('#pka2OppSearch');
      if (searchInp) searchInp.oninput = drawOpps;
      drawOpps();

      const joinBtn = overlay.querySelector('#pka2JoinRoomBtn');
      if (joinBtn) {
        joinBtn.onclick = async () => {
          const code = (overlay.querySelector('#pka2RoomCode')?.value || '').trim().toUpperCase();
          const msgEl = overlay.querySelector('#pka2RoomMsg');
          if (!code) { msgEl.textContent = 'Lütfen öğretmenin paylaştığı oda kodunu girin.'; return; }
          joinBtn.disabled = true;
          const { data: room, error } = await client.from('turnuvalar').select('*').eq('kod', code).eq('aktif', true).maybeSingle();
          joinBtn.disabled = false;
          if (error || !room) {
            msgEl.textContent = error ? error.message : 'Aktif turnuva bulunamadı. Kodu kontrol edin.';
            return;
          }
          runDuelMatch({ id: 'room:' + room.kod, seed: room.seed, tournamentCode: room.kod, tournamentTitle: room.baslik });
        };
      }

      overlay.querySelectorAll('[data-play-duel]').forEach(btn => {
        btn.onclick = () => {
          const d = duelsCache.find(x => x.id === btn.dataset.playDuel);
          if (d) runDuelMatch(d);
        };
      });

      overlay.querySelectorAll('[data-decline-duel]').forEach(btn => {
        btn.onclick = async () => {
          await client.from('duellolar').update({ status: 'declined', updated_at: new Date().toISOString() }).eq('id', btn.dataset.declineDuel);
          loadDuels();
        };
      });
    }

    function runDuelMatch(duel) {
      stopDuelTimer();
      const qs = buildSeededQuestions(duel.seed, 30);
      if (!qs.length) {
        alert('Düello için yeterli kelime bulunamadı.');
        return;
      }
      activeMatch = duel;
      let idx = 0;
      let right = 0;
      let wrong = 0;
      let sec = 60;
      let finished = false;
      let locked = false;

      async function finishMatch() {
        if (finished) return;
        finished = true;
        stopDuelTimer();
        renderShell(`<div style="text-align:center;padding:24px"><div style="font-size:16px;font-weight:800;color:#07264D">Skorun kaydediliyor...</div></div>`);
        const client = getClient();

        if (duel.tournamentCode) {
          const { error: tErr } = await client.from('turnuva_skorlari').upsert(
            { kod: duel.tournamentCode, user_id: user.id, score: right, wrong },
            { onConflict: 'kod,user_id' }
          );
          const { data: board } = await client.rpc('get_tournament_board', { p_kod: duel.tournamentCode });
          activeMatch = null;
          if (tErr) {
            renderShell(`<div class="pka2-msg err">Turnuva skoru kaydedilemedi: ${esc(tErr.message)}</div><button type="button" class="pka2-btn pka2-btn-primary" id="pka2BackDuels">Geri Dön</button>`);
            overlay.querySelector('#pka2BackDuels').onclick = loadDuels;
            return;
          }
          const rows = board || [];
          const medal = (i) => i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}.`;
          renderShell(`
            <div style="text-align:center;padding:12px 0 16px">
              <div style="font-size:32px">📺</div>
              <h3 style="margin:4px 0;font-size:19px;font-weight:900;color:#07264D">${esc(duel.tournamentTitle || 'Sınıf Turnuvası')} — ${right}D / ${wrong}Y</h3>
              <div class="pka2-sub">Oda Kodu: <strong>${esc(duel.tournamentCode)}</strong></div>
            </div>
            <div class="pka2-list">
              ${rows.map((r, i) => `
                <div class="pka2-row ${r.user_id === user.id ? 'me' : ''}">
                  <div class="pka2-row-left">
                    <div class="pka2-rank">${medal(i)}</div>
                    ${avatarHtml(r, 28)}
                    <div class="pka2-name">${esc(r.display_name)}</div>
                  </div>
                  <div class="pka2-score">${r.score}D <span style="font-size:11px;color:#64748b">/ ${r.wrong}Y</span></div>
                </div>
              `).join('')}
            </div>
            <div style="text-align:center;margin-top:14px"><button type="button" class="pka2-btn pka2-btn-primary" id="pka2BackDuels">Düellolara Dön</button></div>
          `);
          overlay.querySelector('#pka2BackDuels').onclick = loadDuels;
          return;
        }

        const { data: updated, error } = await client.rpc('submit_duel_score', {
          p_duel_id: duel.id,
          p_right: right,
          p_wrong: wrong,
          p_week_id: currentWeekKey()
        });
        activeMatch = null;
        refreshBadge(user.id);

        if (error) {
          renderShell(`<div class="pka2-msg err">Skor kaydedilemedi: ${esc(error.message)}</div><button type="button" class="pka2-btn pka2-btn-primary" id="pka2BackDuels">Düellolara Dön</button>`);
          overlay.querySelector('#pka2BackDuels').onclick = loadDuels;
          return;
        }

        let verdict = 'Skorun kaydedildi! Rakibinin tamamlaması bekleniyor.';
        if (updated && updated.status === 'completed') {
          if (updated.winner_id === user.id) verdict = '🎉 Tebrikler, düelloyu KAZANDIN! (+25 XP)';
          else if (updated.winner_id === null) verdict = '🤝 Berabere! Çok yakın bir kapışma oldu. (+5 XP)';
          else verdict = 'Bu sefer rakip kazandı. Bir dahakine rövanş sende! (+5 XP)';
        }

        renderShell(`
          <div style="text-align:center;padding:22px">
            <div style="font-size:40px">⚔️</div>
            <h3 style="margin:6px 0;font-size:20px;font-weight:900;color:#07264D">${right} Doğru · ${wrong} Yanlış</h3>
            <p style="font-size:13px;color:#334155;margin:8px 0 18px">${esc(verdict)}</p>
            <button type="button" class="pka2-btn pka2-btn-primary" id="pka2BackDuels" style="padding:10px 18px">Düellolara Dön</button>
          </div>
        `);
        overlay.querySelector('#pka2BackDuels').onclick = loadDuels;
      }

      function renderQuestion() {
        if (idx >= qs.length) { finishMatch(); return; }
        const q = qs[idx];
        renderShell(`
          <div class="pka2-match-bar">
            <span>⏱ ${sec}s</span>
            <span>Soru ${idx + 1} / ${qs.length}</span>
            <span>✅ ${right} · ❌ ${wrong}</span>
          </div>
          <div class="pka2-word">${esc(q.word)}</div>
          <div style="text-align:center;font-size:11.5px;color:#64748b;font-weight:600">${esc(q.pos)}</div>
          <div class="pka2-opts">
            ${q.opts.map((opt, oi) => `<button type="button" class="pka2-opt" data-oi="${oi}">${esc(opt)}</button>`).join('')}
          </div>
        `);
        overlay.querySelectorAll('.pka2-opt').forEach(btn => {
          btn.onclick = () => {
            if (locked || finished) return;
            locked = true;
            const picked = q.opts[Number(btn.dataset.oi)];
            const ok = picked === q.answer;
            if (ok) { right++; btn.classList.add('ok'); }
            else {
              wrong++;
              btn.classList.add('bad');
              overlay.querySelectorAll('.pka2-opt').forEach(b => {
                if (q.opts[Number(b.dataset.oi)] === q.answer) b.classList.add('ok');
              });
            }
            setTimeout(() => {
              idx++;
              locked = false;
              if (!finished) renderQuestion();
            }, 350);
          };
        });
      }

      renderQuestion();
      duelTimer = setInterval(() => {
        sec--;
        if (sec <= 0) {
          finishMatch();
          return;
        }
        const barFirst = overlay.querySelector('.pka2-match-bar span');
        if (barFirst) barFirst.textContent = `⏱ ${sec}s`;
      }, 1000);
    }

    loadLeaderboard();
  }

  window.ProdilArena = { openModal, refreshBadge, currentWeekKey };
})();
