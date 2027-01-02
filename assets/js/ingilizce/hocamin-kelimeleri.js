/* ============================================================================
 * Prodil — "Hocamın Kelimeleri" Modülü
 * Akıllı Tahta (3 Aşamalı Sunum), 10'lu Hızlı Tekrar, Mini Okuma Parçası,
 * Sesli Tekrar (Audio Loop) ve Tek Motor Test Stüdyosu Köprüsü.
 * ============================================================================ */
(function () {
  'use strict';

  const DATA = window.HOCAMIN_KELIMELERI;
  if (!DATA || !Array.isArray(DATA.packs) || !DATA.packs.length) return;

  const STORAGE_KEY = 'prodil_hocamin_mastery_v1';

  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function formatBold(text, cls = 'text-brand-900 font-bold bg-amber-100/80 px-1 rounded') {
    return esc(text).replace(/\*\*([^*]+)\*\*/g, `<strong class="${cls}">$1</strong>`);
  }

  function loadMastery() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    } catch {
      return {};
    }
  }
  function saveMastery(map) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
    } catch {}
    if (window.ProdilAuth && window.ProdilAuth.recordLexChange) {
      window.ProdilAuth.recordLexChange('hocam', map);
    }
  }

  /* ========== SESLİ OKUMA (Web Speech API) ========== */
  let preferredEnVoice = null;
  let preferredTrVoice = null;

  function pickVoices() {
    if (!('speechSynthesis' in window)) return;
    const vs = window.speechSynthesis.getVoices() || [];
    preferredEnVoice =
      vs.find(v => /en-GB/i.test(v.lang) && /Google|Natural|Online/i.test(v.name)) ||
      vs.find(v => /en-US/i.test(v.lang) && /Google|Natural|Online/i.test(v.name)) ||
      vs.find(v => /^en/i.test(v.lang)) ||
      null;
    preferredTrVoice =
      vs.find(v => /^tr/i.test(v.lang) && /Google|Natural|Online/i.test(v.name)) ||
      vs.find(v => /^tr/i.test(v.lang)) ||
      null;
  }
  if ('speechSynthesis' in window) {
    pickVoices();
    window.speechSynthesis.onvoiceschanged = pickVoices;
  }

  function speakText(text, lang = 'en-US', rate = 0.92, onEnd = null) {
    if (!('speechSynthesis' in window)) {
      if (onEnd) onEnd();
      return;
    }
    window.speechSynthesis.cancel();
    const clean = String(text || '').replace(/\*\*/g, '').trim();
    if (!clean) {
      if (onEnd) onEnd();
      return;
    }
    const u = new SpeechSynthesisUtterance(clean);
    u.lang = lang;
    u.rate = rate;
    if (lang.startsWith('en') && preferredEnVoice) u.voice = preferredEnVoice;
    if (lang.startsWith('tr') && preferredTrVoice) u.voice = preferredTrVoice;
    if (onEnd) {
      u.onend = onEnd;
      u.onerror = onEnd;
    }
    window.speechSynthesis.speak(u);
  }

  /* ========== DURUM (STATE) ========== */
  const state = {
    packIdx: 0,
    blockNo: 1,       // 0 = Tümü (100), 1..10 = 10'lu blok
    subView: 'list',  // 'list' | 'drill' | 'passage'
    search: '',
    filter: 'all',    // 'all' | 'osym' | 'unlearned' | 'learned'
    expandedIds: new Set(),
    mastery: loadMastery(), // id -> 'known' | 'review'
    // 10'lu Hızlı Tekrar (T1-T10)
    drillDir: 'en',   // 'en' | 'tr'
    drillRevealed: new Set(),
    drillOrder: [],
    drillTimerSec: 60,
    drillTimerLeft: 60,
    drillTimerRunning: false,
    drillTimerHandle: null,
    // Mini Okuma Parçası
    showPassageTr: false,
    // Sesli Dinleme Döngüsü (Audio Loop)
    audioPlaying: false,
    audioIdx: 0,
    audioTimer: null,
    // Akıllı Tahta (Tam Ekran Sunum)
    boardOpen: false,
    boardMode: 'card', // 'card' | 'drill' | 'passage'
    boardIdx: 0,
    boardStage: 1,     // 1: Kelime, 2: Bağlam Cümlesi, 3: Türkçe + Eş/Zıt + YDT Tuzağı
    boardTeamOn: false,
    teamA: 0,
    teamB: 0
  };

  function getPack() {
    return DATA.packs[state.packIdx] || DATA.packs[0];
  }

  function getBlockWords(pack = getPack(), blockNo = state.blockNo) {
    if (!blockNo) return pack.words;
    return pack.words.filter(w => w.block === blockNo);
  }

  function getFilteredWords() {
    const pack = getPack();
    const base = getBlockWords(pack, state.blockNo);
    const q = state.search.trim().toLowerCase();
    return base.filter(w => {
      if (state.filter === 'osym' && !(w.osym && w.osym.years > 0)) return false;
      if (state.filter === 'learned' && state.mastery[w.id] !== 'known') return false;
      if (state.filter === 'unlearned' && state.mastery[w.id] === 'known') return false;
      if (!q) return true;
      return (
        w.en.toLowerCase().includes(q) ||
        w.tr.toLowerCase().includes(q) ||
        (w.variants || []).some(v => v.toLowerCase().includes(q)) ||
        (w.synonyms || []).some(s => s.toLowerCase().includes(q))
      );
    });
  }

  function stopAudioLoop() {
    state.audioPlaying = false;
    if (state.audioTimer) {
      clearTimeout(state.audioTimer);
      state.audioTimer = null;
    }
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    updateAudioBar();
  }

  function stepAudioLoop() {
    if (!state.audioPlaying) return;
    const words = getBlockWords(getPack(), state.blockNo || 1);
    if (!words.length) {
      stopAudioLoop();
      return;
    }
    if (state.audioIdx >= words.length) state.audioIdx = 0;
    const w = words[state.audioIdx];
    updateAudioBar(w);
    speakText(w.en, 'en-US', 0.9, () => {
      if (!state.audioPlaying) return;
      state.audioTimer = setTimeout(() => {
        if (!state.audioPlaying) return;
        speakText(w.tr, 'tr-TR', 0.98, () => {
          if (!state.audioPlaying) return;
          state.audioTimer = setTimeout(() => {
            if (!state.audioPlaying) return;
            state.audioIdx = (state.audioIdx + 1) % words.length;
            stepAudioLoop();
          }, 1200);
        });
      }, 1700);
    });
  }

  function toggleAudioLoop() {
    if (state.audioPlaying) {
      stopAudioLoop();
    } else {
      state.audioPlaying = true;
      state.audioIdx = 0;
      stepAudioLoop();
    }
  }

  function updateAudioBar(curWord = null) {
    const bar = document.getElementById('hkAudioBar');
    const btn = document.getElementById('hkBtnAudio');
    if (btn) {
      btn.classList.toggle('bg-emerald-600', state.audioPlaying);
      btn.classList.toggle('text-white', state.audioPlaying);
      btn.classList.toggle('border-emerald-600', state.audioPlaying);
      btn.classList.toggle('bg-white', !state.audioPlaying);
      btn.classList.toggle('text-slate-700', !state.audioPlaying);
      btn.classList.toggle('border-slate-200', !state.audioPlaying);
      btn.innerHTML = state.audioPlaying
        ? '<i class="fa-solid fa-stop text-xs"></i><span>Dinlemeyi Durdur</span>'
        : '<i class="fa-solid fa-headphones text-xs text-emerald-600"></i><span>Sesli Dinle</span>';
    }
    if (bar) {
      bar.classList.toggle('hidden', !state.audioPlaying);
      if (state.audioPlaying && curWord) {
        bar.innerHTML = `
          <div class="flex items-center justify-between gap-3 flex-wrap">
            <div class="flex items-center gap-2.5 min-w-0">
              <span class="inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse shrink-0"></span>
              <span class="text-xs font-bold text-emerald-900">Sesli Tekrar Aktif:</span>
              <span class="text-sm font-extrabold text-brand-900 truncate">${esc(curWord.en)}</span>
              <span class="text-xs text-slate-500 truncate">— ${esc(curWord.tr)}</span>
            </div>
            <button type="button" id="hkAudioStopInline" class="px-2.5 py-1 rounded-lg bg-white border border-emerald-300 text-xs font-semibold text-emerald-800 hover:bg-emerald-100">Durdur</button>
          </div>`;
        const st = document.getElementById('hkAudioStopInline');
        if (st) st.onclick = stopAudioLoop;
      }
    }
  }

  /* ========== 10'LU HIZLI TEKRAR ZAMANLAYICISI ========== */
  function stopDrillTimer() {
    state.drillTimerRunning = false;
    if (state.drillTimerHandle) {
      clearInterval(state.drillTimerHandle);
      state.drillTimerHandle = null;
    }
  }

  function resetDrillOrder(shuffleIt = false) {
    const words = getBlockWords(getPack(), state.blockNo || 1);
    const ids = words.map(w => w.id);
    if (shuffleIt) {
      for (let i = ids.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [ids[i], ids[j]] = [ids[j], ids[i]];
      }
    }
    state.drillOrder = ids;
    state.drillRevealed.clear();
  }

  function toggleDrillTimer() {
    if (state.drillTimerRunning) {
      stopDrillTimer();
      renderMain();
      if (state.boardOpen) renderBoard();
      return;
    }
    if (state.drillTimerLeft <= 0) state.drillTimerLeft = state.drillTimerSec;
    state.drillTimerRunning = true;
    state.drillTimerHandle = setInterval(() => {
      state.drillTimerLeft = Math.max(0, state.drillTimerLeft - 1);
      const tEls = document.querySelectorAll('.hk-drill-clock');
      tEls.forEach(el => {
        el.textContent = `${state.drillTimerLeft} sn`;
        el.classList.toggle('text-crimson-600', state.drillTimerLeft <= 10);
      });
      if (state.drillTimerLeft <= 0) {
        stopDrillTimer();
        renderMain();
        if (state.boardOpen) renderBoard();
      }
    }, 1000);
    renderMain();
    if (state.boardOpen) renderBoard();
  }

  /* ========== TEK MOTOR TEST STÜDYOSU KÖPRÜSÜ ========== */
  function launchSingleEngineTest(testType = 'vocab') {
    stopAudioLoop();
    stopDrillTimer();
    const pack = getPack();
    if (typeof window.openHocamInTestStudio === 'function') {
      window.openHocamInTestStudio({
        packCode: pack.code,
        blockNo: state.blockNo, // 0 = tüm paket, 1..10 = o 10'lu blok
        testType
      });
    }
  }

  /* ========== ANA SEKME RENDER ========== */
  function posBadgeClass(posKey) {
    switch (posKey) {
      case 'Fiil': return 'bg-blue-50 text-blue-700 border-blue-200/80';
      case 'Isim': return 'bg-violet-50 text-violet-700 border-violet-200/80';
      case 'Sifat': return 'bg-teal-50 text-teal-700 border-teal-200/80';
      case 'Zarf': return 'bg-sky-50 text-sky-700 border-sky-200/80';
      case 'pv': return 'bg-amber-50 text-amber-800 border-amber-200/90';
      default: return 'bg-rose-50 text-rose-700 border-rose-200/80';
    }
  }

  function renderWordCard(w) {
    const isExp = state.expandedIds.has(w.id);
    const known = state.mastery[w.id] === 'known';
    const hasOsym = w.osym && w.osym.years > 0;
    const varsHtml = (w.variants && w.variants.length)
      ? `<div class="flex flex-wrap items-center gap-1 mt-1">${w.variants.map(v => `<span class="text-[11px] font-medium px-2 py-0.5 rounded-md bg-brand-50 text-brand-800 border border-brand-900/10">= ${esc(v)}</span>`).join('')}</div>`
      : '';

    return `
      <div class="bg-white rounded-2xl border ${known ? 'border-emerald-200 bg-emerald-50/20' : 'border-slate-200/90'} shadow-soft hover:shadow-card-hover transition overflow-hidden" data-wid="${w.id}">
        <div class="p-3.5 sm:p-4 flex items-start justify-between gap-3">
          <div class="min-w-0 flex-1">
            <div class="flex items-center flex-wrap gap-1.5">
              <span class="text-xs font-bold text-slate-400 tabular-nums">${w.order}.</span>
              <button type="button" class="hk-speak-btn inline-flex items-center justify-center w-6 h-6 rounded-lg bg-brand-50 hover:bg-brand-900 text-brand-800 hover:text-white transition shrink-0" data-speak="${esc(w.en)}" title="İngilizce telaffuzu dinle">
                <i class="fa-solid fa-volume-high text-[11px]"></i>
              </button>
              <h3 class="font-display text-base sm:text-lg font-extrabold text-brand-950 tracking-tight">${esc(w.en)}</h3>
              <span class="text-[11px] text-slate-400 font-mono">${esc(w.ipa)}</span>
              <span class="text-[10px] font-bold px-2 py-0.5 rounded-full border ${posBadgeClass(w.posKey)}">${esc(w.pos)}</span>
              <span class="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-600">${esc(w.level)}</span>
              ${hasOsym ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-crimson-50 text-crimson-600 border border-crimson-500/20" title="2000–2026 ÖSYM sınavlarında ${w.osym.total} kez geçti"><i class="fa-solid fa-bullseye text-[9px] mr-1"></i>ÖSYM ${w.osym.years} yıl</span>` : ''}
            </div>
            ${varsHtml}
            <p class="mt-2 text-sm sm:text-[15px] font-semibold text-slate-800">${esc(w.tr)}</p>
          </div>

          <div class="flex items-center gap-1.5 shrink-0">
            <button type="button" class="hk-known-btn px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition ${known ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-slate-500 border-slate-200 hover:border-emerald-400 hover:text-emerald-700'}" data-known="${w.id}" title="${known ? 'Öğrenildi işaretini kaldır' : 'Biliyorum olarak işaretle'}">
              <i class="fa-solid ${known ? 'fa-check' : 'fa-check'} text-[11px]"></i>
              <span class="hidden sm:inline ml-1">${known ? 'Biliyorum' : 'İşaretle'}</span>
            </button>
            <button type="button" class="hk-exp-btn w-8 h-8 rounded-xl border border-slate-200 bg-slate-50 hover:bg-brand-50 text-slate-600 hover:text-brand-900 flex items-center justify-center transition" data-exp="${w.id}" title="Detay, örnek cümle ve YDT tuzağı">
              <i class="fa-solid fa-chevron-down text-xs transition-transform ${isExp ? 'rotate-180' : ''}"></i>
            </button>
          </div>
        </div>

        ${isExp ? `
        <div class="px-4 pb-4 pt-3 border-t border-slate-100 bg-slate-50/70 space-y-2.5 text-xs sm:text-[13px]">
          <div class="bg-white rounded-xl border border-slate-200/80 p-3 space-y-1">
            <div class="flex items-center justify-between gap-2">
              <span class="text-[11px] font-bold uppercase tracking-wider text-brand-700">YDT Örnek Cümle</span>
              <button type="button" class="hk-speak-btn text-[11px] font-semibold text-brand-800 hover:text-brand-950 inline-flex items-center gap-1" data-speak="${esc(w.example_en)}">
                <i class="fa-solid fa-volume-high text-[10px]"></i><span>Cümleyi Dinle</span>
              </button>
            </div>
            <p class="text-slate-900 leading-relaxed">${formatBold(w.example_en)}</p>
            <p class="text-slate-500 italic leading-relaxed">${esc(w.example_tr)}</p>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
            ${(w.synonyms && w.synonyms.length) ? `<div class="bg-white rounded-xl border border-slate-200/70 p-2.5"><span class="font-bold text-emerald-700">Eş Anlam:</span> <span class="text-slate-700">${esc(w.synonyms.join(', '))}</span></div>` : ''}
            ${(w.antonyms && w.antonyms.length) ? `<div class="bg-white rounded-xl border border-slate-200/70 p-2.5"><span class="font-bold text-rose-700">Zıt Anlam:</span> <span class="text-slate-700">${esc(w.antonyms.join(', '))}</span></div>` : ''}
            ${w.col ? `<div class="bg-white rounded-xl border border-slate-200/70 p-2.5"><span class="font-bold text-brand-800">Eşdizim (Collocation):</span> <span class="text-slate-700">${esc(w.col)}</span></div>` : ''}
            ${w.wf ? `<div class="bg-white rounded-xl border border-slate-200/70 p-2.5"><span class="font-bold text-violet-700">Kök Ailesi:</span> <span class="text-slate-700">${esc(w.wf)}</span></div>` : ''}
          </div>

          ${w.trap ? `
          <div class="rounded-xl bg-amber-50 border border-amber-200/90 p-2.5 text-amber-950 flex items-start gap-2">
            <i class="fa-solid fa-triangle-exclamation text-amber-600 mt-0.5 shrink-0"></i>
            <div><span class="font-bold">YDT İpucu / Tuzak:</span> ${esc(w.trap)}</div>
          </div>` : ''}
        </div>` : ''}
      </div>`;
  }

  function renderDrillView() {
    const pack = getPack();
    const blkNo = state.blockNo || 1;
    const words = getBlockWords(pack, blkNo);
    const byId = new Map(words.map(w => [w.id, w]));
    if (state.drillOrder.length !== words.length || !state.drillOrder.every(id => byId.has(id))) {
      resetDrillOrder(false);
    }
    const ordered = state.drillOrder.map(id => byId.get(id)).filter(Boolean);

    return `
      <div class="bg-white rounded-2xl border border-slate-200/90 shadow-soft p-4 sm:p-5 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <h3 class="font-display text-base sm:text-lg font-extrabold text-brand-950">
              <i class="fa-solid fa-bolt text-amber-500 mr-1.5"></i>10'lu Hızlı Tekrar — ${esc(pack.code)} Blok ${blkNo}
            </h3>
            <p class="text-xs text-slate-500">Eski T1–T6 tekrar slaytlarının etkileşimli sürümü: Kelimeye tıkla, karşılığını kontrol et!</p>
          </div>
          <div class="flex flex-wrap items-center gap-1.5">
            <div class="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 p-0.5 text-xs">
              <button type="button" id="hkDrillDirEn" class="px-2.5 py-1 rounded-lg font-semibold ${state.drillDir === 'en' ? 'bg-brand-900 text-white' : 'text-slate-600'}">EN → TR</button>
              <button type="button" id="hkDrillDirTr" class="px-2.5 py-1 rounded-lg font-semibold ${state.drillDir === 'tr' ? 'bg-brand-900 text-white' : 'text-slate-600'}">TR → EN</button>
            </div>
            <button type="button" id="hkDrillShuffle" class="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1">
              <i class="fa-solid fa-shuffle text-[11px]"></i><span>Karıştır</span>
            </button>
            <button type="button" id="hkDrillRevealAll" class="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1">
              <i class="fa-solid fa-eye text-[11px]"></i><span>${state.drillRevealed.size === ordered.length ? 'Gizle' : 'Hepsini Aç'}</span>
            </button>
            <button type="button" id="hkDrillTimerBtn" class="px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition ${state.drillTimerRunning ? 'bg-crimson-600 text-white' : 'bg-brand-900 text-white hover:bg-brand-800'}">
              <i class="fa-solid ${state.drillTimerRunning ? 'fa-pause' : 'fa-stopwatch'} text-[11px]"></i>
              <span class="hk-drill-clock tabular-nums">${state.drillTimerLeft} sn</span>
            </button>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          ${ordered.map((w, i) => {
            const rev = state.drillRevealed.has(w.id);
            const front = state.drillDir === 'en' ? w.en : w.tr;
            const back = state.drillDir === 'en' ? w.tr : w.en;
            return `
              <button type="button" class="hk-drill-item text-left p-3.5 sm:p-4 rounded-2xl border transition ${rev ? 'bg-brand-50/70 border-brand-900/30' : 'bg-slate-50/60 border-slate-200 hover:border-brand-900/40 hover:bg-white'}" data-did="${w.id}">
                <div class="flex items-center justify-between gap-2">
                  <div class="flex items-center gap-2.5 min-w-0">
                    <span class="w-6 h-6 rounded-lg bg-brand-900 text-white text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">${i + 1}</span>
                    <span class="font-display text-base sm:text-lg font-extrabold text-brand-950 truncate">${esc(front)}</span>
                  </div>
                  <span class="text-[11px] font-semibold ${rev ? 'text-emerald-700' : 'text-slate-400'} shrink-0">
                    ${rev ? '<i class="fa-solid fa-eye"></i>' : 'Tıkla'}
                  </span>
                </div>
                ${rev ? `<div class="mt-2 pl-8 text-sm font-bold text-brand-800">${esc(back)}</div>` : ''}
              </button>`;
          }).join('')}
        </div>
      </div>`;
  }

  function renderSinglePassageCard(pack, blk) {
    const words = getBlockWords(pack, blk.block);
    return `
      <div class="bg-white rounded-2xl border border-slate-200/90 shadow-soft p-5 sm:p-6 space-y-4">
        <div class="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <span class="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-brand-700 bg-brand-50 px-2.5 py-1 rounded-full">
              <i class="fa-solid fa-book-open text-[10px]"></i>${esc(blk.title)}
            </span>
            <h3 class="font-display text-lg sm:text-xl font-extrabold text-brand-950 mt-2">${esc(blk.passage_title)}</h3>
          </div>
          <div class="flex items-center gap-2">
            <button type="button" class="hk-passage-speak px-3 py-1.5 rounded-xl bg-brand-900 hover:bg-brand-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition" data-pblk="${blk.block}">
              <i class="fa-solid fa-volume-high text-[11px]"></i><span>Parçayı Dinle</span>
            </button>
            <button type="button" class="hk-passage-toggle-tr px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 transition">
              <i class="fa-solid fa-language text-xs"></i><span>${state.showPassageTr ? 'Çeviriyi Gizle' : 'Türkçe Çeviri'}</span>
            </button>
          </div>
        </div>

        <p class="text-base sm:text-[17px] leading-8 text-slate-800 font-normal">
          ${formatBold(blk.passage_en, 'font-extrabold text-brand-950 bg-amber-100 px-1.5 py-0.5 rounded-md border-b-2 border-amber-400')}
        </p>

        ${state.showPassageTr ? `
        <div class="rounded-2xl bg-slate-50 border border-slate-200/80 p-4 text-sm leading-7 text-slate-700">
          <div class="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">Türkçe Çeviri</div>
          ${esc(blk.passage_tr)}
        </div>` : ''}

        <div class="pt-3 border-t border-slate-100">
          <div class="text-xs font-bold text-slate-500 mb-2">Bu Parçadaki 10 Hedef Kelime:</div>
          <div class="flex flex-wrap gap-1.5">
            ${words.map(w => `
              <button type="button" class="hk-speak-btn px-2.5 py-1 rounded-xl bg-slate-50 hover:bg-brand-50 border border-slate-200 text-xs transition inline-flex items-center gap-1.5" data-speak="${esc(w.en)}">
                <span class="font-bold text-brand-900">${esc(w.en)}</span>
                <span class="text-slate-500">· ${esc(w.tr.split(',')[0])}</span>
              </button>`).join('')}
          </div>
        </div>
      </div>`;
  }

  function renderPassageView() {
    const pack = getPack();
    const blocks = pack.blocks || [];
    if (!blocks.length) return '';
    if (state.blockNo === 0) {
      return `<div class="space-y-4">${blocks.map(b => renderSinglePassageCard(pack, b)).join('')}</div>`;
    }
    const blk = blocks.find(b => b.block === state.blockNo) || blocks[0];
    return renderSinglePassageCard(pack, blk);
  }

  function renderMain() {
    const root = document.getElementById('tab-hocam');
    if (!root) return;
    const pack = getPack();
    const knownCount = pack.words.filter(w => state.mastery[w.id] === 'known').length;
    const pct = Math.round((knownCount / Math.max(1, pack.words.length)) * 100);
    const filtered = getFilteredWords();

    root.innerHTML = `
      <!-- Üst Bilgi ve Ana Aksiyon Kartı -->
      <div class="bg-white rounded-2xl border border-slate-200/90 shadow-soft p-4 sm:p-5 space-y-4">
        <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div class="space-y-1">
            <div class="flex items-center flex-wrap gap-2">
              <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-brand-900 text-white text-[11px] font-bold">
                <i class="fa-solid fa-chalkboard-user text-[10px]"></i>Hocamın Kelimeleri
              </span>
            </div>
            <div class="flex items-center gap-3 text-xs text-slate-500 flex-wrap">
              <span><b class="text-brand-900">${pack.word_count}</b> kelime · <b class="text-crimson-600">${pack.osym_matched_count}</b> tanesi ÖSYM'de çıktı</span>
              <span>·</span>
              <span>İlerleme: <b class="text-emerald-700">${knownCount}/${pack.word_count}</b> (%${pct})</span>
            </div>
          </div>

          <!-- 4 Ana Çalışma Modu Butonu -->
          <div class="flex flex-wrap items-center gap-2">
            <button type="button" id="hkBtnBoard" class="px-3.5 py-2 rounded-xl bg-brand-900 hover:bg-brand-800 text-white text-xs font-bold shadow-sm transition inline-flex items-center gap-2">
              <i class="fa-solid fa-display text-xs text-amber-300"></i><span>Akıllı Tahta Modu</span>
            </button>
            <button type="button" id="hkBtnAudio" class="px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 transition inline-flex items-center gap-1.5">
              <i class="fa-solid fa-headphones text-xs text-emerald-600"></i><span>Sesli Dinle</span>
            </button>
            <div class="pdrop relative" id="hkTestDrop">
              <button type="button" id="hkBtnTestMenu" class="px-3.5 py-2 rounded-xl bg-crimson-600 hover:bg-crimson-500 text-white text-xs font-bold shadow-sm transition inline-flex items-center gap-1.5">
                <i class="fa-solid fa-pen-to-square text-xs"></i>
                <span>Bu Setten Test Çöz</span>
                <i class="fa-solid fa-chevron-down text-[10px] opacity-80"></i>
              </button>
              <div id="hkTestMenu" class="hidden absolute right-0 mt-1.5 w-56 bg-white border border-slate-200 rounded-2xl shadow-popover p-1.5 z-50 space-y-0.5 text-xs">
                <button type="button" data-hktest="vocab" class="w-full text-left px-3 py-2 rounded-xl hover:bg-brand-50 font-semibold text-slate-800 flex items-center gap-2"><i class="fa-solid fa-language w-4 text-brand-700"></i>Kelime Testi (EN/TR)</button>
                <button type="button" data-hktest="syn" class="w-full text-left px-3 py-2 rounded-xl hover:bg-brand-50 font-semibold text-slate-800 flex items-center gap-2"><i class="fa-solid fa-equals w-4 text-emerald-600"></i>Eş Anlam Testi</button>
                <button type="button" data-hktest="ant" class="w-full text-left px-3 py-2 rounded-xl hover:bg-brand-50 font-semibold text-slate-800 flex items-center gap-2"><i class="fa-solid fa-not-equal w-4 text-rose-600"></i>Zıt Anlam Testi</button>
                <button type="button" data-hktest="colloc" class="w-full text-left px-3 py-2 rounded-xl hover:bg-brand-50 font-semibold text-slate-800 flex items-center gap-2"><i class="fa-solid fa-puzzle-piece w-4 text-violet-600"></i>Eşdizimlilik / Kalıp</button>
                <button type="button" data-hktest="wordfam" class="w-full text-left px-3 py-2 rounded-xl hover:bg-brand-50 font-semibold text-slate-800 flex items-center gap-2"><i class="fa-solid fa-sitemap w-4 text-sky-600"></i>Kelime Ailesi</button>
                <button type="button" data-hktest="spell" class="w-full text-left px-3 py-2 rounded-xl hover:bg-brand-50 font-semibold text-slate-800 flex items-center gap-2"><i class="fa-solid fa-keyboard w-4 text-amber-600"></i>Yazma Pratiği</button>
                <button type="button" data-hktest="sprint" class="w-full text-left px-3 py-2 rounded-xl hover:bg-brand-50 font-semibold text-slate-800 flex items-center gap-2"><i class="fa-solid fa-bolt w-4 text-crimson-600"></i>60 Sn Hızlı Sprint</button>
              </div>
            </div>
          </div>
        </div>

        <!-- İlerleme Çubuğu -->
        <div class="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
          <div class="h-full bg-gradient-to-r from-brand-800 to-emerald-500 transition-all duration-300" style="width:${pct}%"></div>
        </div>

        <!-- Sesli Dinleme Aktif Barı -->
        <div id="hkAudioBar" class="hidden rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5"></div>

        <!-- Paket + 10'lu Blok Seçici -->
        <div class="flex flex-wrap items-center gap-2 pt-1">
          <div class="pdrop relative" id="hkPackDrop">
            <button type="button" id="hkPackDropBtn" class="pdrop-btn inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-white hover:border-brand-900/30 text-xs font-bold text-brand-900 shadow-2xs transition">
              <i class="fa-solid fa-layer-group text-[11px] text-brand-700"></i>
              <span>${esc(pack.code)} (${pack.word_count} Kelime)</span>
              <i class="fa-solid fa-chevron-down pdrop-chevron text-[10px] text-slate-400 transition-transform duration-150"></i>
            </button>
            <div id="hkPackMenu" class="pdrop-menu absolute left-0 mt-1.5 min-w-[215px] bg-white border border-slate-200/90 rounded-2xl shadow-popover p-1.5 z-50 space-y-0.5">
              ${DATA.packs.map((p, idx) => {
                const act = idx === state.packIdx;
                return `<button type="button" data-packidx="${idx}" class="w-full text-left px-3 py-2 rounded-xl flex items-center justify-between gap-2 text-xs transition ${act ? 'bg-brand-50 text-brand-900 font-bold' : 'hover:bg-slate-50 text-slate-700 font-medium'}">
                  <span>${esc(p.code)} (${p.word_count} Kelime)</span>
                  ${act ? '<i class="fa-solid fa-check text-brand-900 text-[11px]"></i>' : ''}
                </button>`;
              }).join('')}
            </div>
          </div>

          <div class="flex items-center gap-1 overflow-x-auto no-scrollbar py-0.5 flex-1">
            <button type="button" data-blk="0" class="hk-blk-btn shrink-0 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition ${state.blockNo === 0 ? 'bg-brand-900 text-white border-brand-900' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}">Tümü (100)</button>
            ${Array.from({ length: pack.block_count || 10 }, (_, i) => i + 1).map(n => `
              <button type="button" data-blk="${n}" class="hk-blk-btn shrink-0 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition ${state.blockNo === n ? 'bg-brand-900 text-white border-brand-900' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}">Blok ${n}</button>
            `).join('')}
          </div>
        </div>

        <!-- Alt Görünüm Sekmeleri (Liste / 10'lu Tekrar / Mini Okuma Parçası) + Arama -->
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2 border-t border-slate-100">
          <div class="inline-flex items-center gap-1 bg-slate-100/90 p-1 rounded-xl self-start">
            <button type="button" data-sview="list" class="hk-sview-btn px-3 py-1.5 rounded-lg text-xs font-bold transition ${state.subView === 'list' ? 'bg-white text-brand-950 shadow-2xs' : 'text-slate-600 hover:text-brand-900'}">
              <i class="fa-solid fa-list-ul mr-1.5 text-[11px]"></i>Kelime Kartları
            </button>
            <button type="button" data-sview="drill" class="hk-sview-btn px-3 py-1.5 rounded-lg text-xs font-bold transition ${state.subView === 'drill' ? 'bg-white text-brand-950 shadow-2xs' : 'text-slate-600 hover:text-brand-900'}">
              <i class="fa-solid fa-bolt mr-1.5 text-[11px] text-amber-500"></i>10'lu Tekrar
            </button>
            <button type="button" data-sview="passage" class="hk-sview-btn px-3 py-1.5 rounded-lg text-xs font-bold transition ${state.subView === 'passage' ? 'bg-white text-brand-950 shadow-2xs' : 'text-slate-600 hover:text-brand-900'}">
              <i class="fa-solid fa-book-open mr-1.5 text-[11px] text-brand-700"></i>Mini Okuma Parçası
            </button>
          </div>

          ${state.subView === 'list' ? `
          <div class="flex items-center gap-2 flex-wrap">
            <div class="relative flex-1 sm:w-52">
              <i class="fa-solid fa-magnifying-glass text-slate-400 text-xs absolute left-3 top-1/2 -translate-y-1/2"></i>
              <input id="hkSearch" type="text" value="${esc(state.search)}" placeholder="Kelime veya anlam ara..." class="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-brand-900">
            </div>
            <select id="hkFilterSel" class="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700">
              <option value="all" ${state.filter === 'all' ? 'selected' : ''}>Tümü (${filtered.length})</option>
              <option value="osym" ${state.filter === 'osym' ? 'selected' : ''}>ÖSYM'de Çıkanlar</option>
              <option value="unlearned" ${state.filter === 'unlearned' ? 'selected' : ''}>Henüz Bilmediklerim</option>
              <option value="learned" ${state.filter === 'learned' ? 'selected' : ''}>Bildiklerim</option>
            </select>
          </div>` : ''}
        </div>
      </div>

      <!-- İçerik Alanı -->
      ${state.subView === 'list'
        ? `<div class="space-y-2.5">${filtered.length ? filtered.map(renderWordCard).join('') : '<div class="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">Bu filtreye uyan kelime bulunamadı.</div>'}</div>`
        : state.subView === 'drill'
          ? renderDrillView()
          : renderPassageView()
      }
    `;

    bindMainEvents();
    updateAudioBar();
  }

  function bindMainEvents() {
    const packDrop = document.getElementById('hkPackDrop');
    const packBtn = document.getElementById('hkPackDropBtn');
    if (packDrop && packBtn) {
      packBtn.onclick = e => {
        e.stopPropagation();
        packDrop.classList.toggle('open');
      };
      document.querySelectorAll('#hkPackMenu [data-packidx]').forEach(btn => {
        btn.onclick = () => {
          state.packIdx = +btn.dataset.packidx;
          state.blockNo = 1;
          resetDrillOrder(false);
          renderMain();
        };
      });
    }

    document.querySelectorAll('.hk-blk-btn').forEach(btn => {
      btn.onclick = () => {
        state.blockNo = +btn.dataset.blk;
        if (state.blockNo === 0 && state.subView === 'drill') {
          state.subView = 'list';
        }
        resetDrillOrder(false);
        renderMain();
      };
    });

    document.querySelectorAll('.hk-sview-btn').forEach(btn => {
      btn.onclick = () => {
        state.subView = btn.dataset.sview;
        if (state.subView === 'drill' && state.blockNo === 0) state.blockNo = 1;
        renderMain();
      };
    });

    const searchEl = document.getElementById('hkSearch');
    if (searchEl) {
      searchEl.oninput = () => {
        state.search = searchEl.value;
        renderMain();
        const el = document.getElementById('hkSearch');
        if (el) {
          el.focus();
          el.setSelectionRange(el.value.length, el.value.length);
        }
      };
    }

    const filtEl = document.getElementById('hkFilterSel');
    if (filtEl) {
      filtEl.onchange = () => {
        state.filter = filtEl.value;
        renderMain();
      };
    }

    document.querySelectorAll('.hk-speak-btn').forEach(btn => {
      btn.onclick = e => {
        e.stopPropagation();
        speakText(btn.dataset.speak, 'en-US', 0.9);
      };
    });

    document.querySelectorAll('.hk-exp-btn').forEach(btn => {
      btn.onclick = () => {
        const id = btn.dataset.exp;
        if (state.expandedIds.has(id)) state.expandedIds.delete(id);
        else state.expandedIds.add(id);
        renderMain();
      };
    });

    document.querySelectorAll('.hk-known-btn').forEach(btn => {
      btn.onclick = () => {
        const id = btn.dataset.known;
        if (state.mastery[id] === 'known') delete state.mastery[id];
        else state.mastery[id] = 'known';
        saveMastery(state.mastery);
        renderMain();
      };
    });

    const boardBtn = document.getElementById('hkBtnBoard');
    if (boardBtn) boardBtn.onclick = () => openSmartBoard();

    const audioBtn = document.getElementById('hkBtnAudio');
    if (audioBtn) audioBtn.onclick = () => toggleAudioLoop();

    const testMenuBtn = document.getElementById('hkBtnTestMenu');
    const testMenu = document.getElementById('hkTestMenu');
    if (testMenuBtn && testMenu) {
      testMenuBtn.onclick = e => {
        e.stopPropagation();
        testMenu.classList.toggle('hidden');
      };
      document.querySelectorAll('#hkTestMenu [data-hktest]').forEach(item => {
        item.onclick = () => {
          testMenu.classList.add('hidden');
          launchSingleEngineTest(item.dataset.hktest);
        };
      });
    }

    // Drill events
    const dEn = document.getElementById('hkDrillDirEn');
    const dTr = document.getElementById('hkDrillDirTr');
    if (dEn) dEn.onclick = () => { state.drillDir = 'en'; state.drillRevealed.clear(); renderMain(); };
    if (dTr) dTr.onclick = () => { state.drillDir = 'tr'; state.drillRevealed.clear(); renderMain(); };
    const dShuf = document.getElementById('hkDrillShuffle');
    if (dShuf) dShuf.onclick = () => { resetDrillOrder(true); renderMain(); };
    const dRev = document.getElementById('hkDrillRevealAll');
    if (dRev) {
      dRev.onclick = () => {
        if (state.drillRevealed.size === state.drillOrder.length) state.drillRevealed.clear();
        else state.drillOrder.forEach(id => state.drillRevealed.add(id));
        renderMain();
      };
    }
    const dTimer = document.getElementById('hkDrillTimerBtn');
    if (dTimer) dTimer.onclick = () => toggleDrillTimer();
    document.querySelectorAll('.hk-drill-item').forEach(btn => {
      btn.onclick = () => {
        const id = btn.dataset.did;
        if (state.drillRevealed.has(id)) state.drillRevealed.delete(id);
        else state.drillRevealed.add(id);
        renderMain();
      };
    });

    // Passage events
    document.querySelectorAll('.hk-passage-speak').forEach(btn => {
      btn.onclick = () => {
        const pack = getPack();
        const blkNo = +btn.dataset.pblk || state.blockNo || 1;
        const blk = (pack.blocks || []).find(b => b.block === blkNo);
        if (blk) speakText(blk.passage_en, 'en-US', 0.88);
      };
    });
    document.querySelectorAll('.hk-passage-toggle-tr').forEach(btn => {
      btn.onclick = () => { state.showPassageTr = !state.showPassageTr; renderMain(); };
    });
  }

  /* ========== TAM EKRAN AKILLI TAHTA MODU (16:9 PROJEKSİYON) ========== */
  function ensureBoardOverlay() {
    let el = document.getElementById('hkSmartBoardOverlay');
    if (!el) {
      el = document.createElement('div');
      el.id = 'hkSmartBoardOverlay';
      el.className = 'hidden fixed inset-0 z-[120] bg-[#041935] text-white flex flex-col select-none';
      document.body.appendChild(el);
    }
    return el;
  }

  function openSmartBoard() {
    stopAudioLoop();
    state.boardOpen = true;
    state.boardMode = 'card';
    state.boardIdx = 0;
    state.boardStage = 1;
    if (state.blockNo === 0) state.blockNo = 1;
    resetDrillOrder(false);
    const el = ensureBoardOverlay();
    el.classList.remove('hidden');
    document.body.classList.add('overflow-hidden');
    renderBoard();
  }

  function closeSmartBoard() {
    state.boardOpen = false;
    stopDrillTimer();
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
    const el = document.getElementById('hkSmartBoardOverlay');
    if (el) el.classList.add('hidden');
    document.body.classList.remove('overflow-hidden');
  }

  function advanceBoardStage() {
    const words = getBlockWords(getPack(), state.blockNo || 1);
    if (state.boardMode !== 'card') return;
    if (state.boardStage < 3) {
      state.boardStage++;
      renderBoard();
    } else if (state.boardIdx < words.length - 1) {
      state.boardIdx++;
      state.boardStage = 1;
      renderBoard();
    } else {
      // 10. kelimeden sonra doğrudan 10'lu Hızlı Tekrar'a geç!
      state.boardMode = 'drill';
      resetDrillOrder(false);
      renderBoard();
    }
  }

  function renderBoard() {
    const el = ensureBoardOverlay();
    const pack = getPack();
    const blkNo = state.blockNo || 1;
    const words = getBlockWords(pack, blkNo);
    const w = words[state.boardIdx] || words[0];
    const blk = (pack.blocks || []).find(b => b.block === blkNo) || pack.blocks[0];

    const teamBar = state.boardTeamOn ? `
      <div class="flex items-center gap-3 bg-white/10 border border-white/15 rounded-xl px-3 py-1">
        <div class="flex items-center gap-1.5">
          <span class="text-xs font-bold text-sky-300">Takım A</span>
          <button type="button" id="hkTeamAMinus" class="w-6 h-6 rounded bg-white/10 hover:bg-white/20 text-xs font-bold">-</button>
          <span class="font-display text-base font-extrabold tabular-nums w-6 text-center">${state.teamA}</span>
          <button type="button" id="hkTeamAPlus" class="w-6 h-6 rounded bg-emerald-500/80 hover:bg-emerald-500 text-xs font-bold">+</button>
        </div>
        <span class="text-white/30">|</span>
        <div class="flex items-center gap-1.5">
          <span class="text-xs font-bold text-amber-300">Takım B</span>
          <button type="button" id="hkTeamBMinus" class="w-6 h-6 rounded bg-white/10 hover:bg-white/20 text-xs font-bold">-</button>
          <span class="font-display text-base font-extrabold tabular-nums w-6 text-center">${state.teamB}</span>
          <button type="button" id="hkTeamBPlus" class="w-6 h-6 rounded bg-emerald-500/80 hover:bg-emerald-500 text-xs font-bold">+</button>
        </div>
      </div>` : '';

    let bodyHtml = '';
    if (state.boardMode === 'card' && w) {
      const varsHtml = (w.variants && w.variants.length)
        ? `<div class="flex flex-wrap items-center justify-center gap-2 mt-3">${w.variants.map(v => `<span class="px-3.5 py-1 rounded-full bg-white/10 border border-white/20 text-sky-200 text-lg sm:text-xl font-semibold">= ${esc(v)}</span>`).join('')}</div>`
        : '';

      bodyHtml = `
        <div id="hkBoardStageArea" class="flex-1 flex flex-col items-center justify-center px-6 sm:px-14 py-6 text-center cursor-pointer max-w-5xl mx-auto w-full">
          <!-- Üst Rozetler -->
          <div class="flex items-center justify-center flex-wrap gap-2 mb-4">
            <span class="px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs sm:text-sm font-bold text-sky-200">${esc(pack.code)} · Blok ${blkNo} · ${state.boardIdx + 1}/${words.length}</span>
            <span class="px-3 py-1 rounded-full bg-sky-500/20 border border-sky-400/30 text-xs sm:text-sm font-bold text-sky-200">${esc(w.pos)} · ${esc(w.level)}</span>
            ${(w.osym && w.osym.years > 0) ? `<span class="px-3 py-1 rounded-full bg-crimson-500/25 border border-crimson-500/50 text-xs sm:text-sm font-bold text-rose-200"><i class="fa-solid fa-bullseye mr-1"></i>ÖSYM'de ${w.osym.years} yıl çıktı</span>` : ''}
          </div>

          <!-- AŞAMA 1: KELİME -->
          <div class="flex items-center justify-center gap-4">
            <h1 class="font-display text-5xl sm:text-7xl lg:text-8xl font-extrabold tracking-tight text-white drop-shadow">${esc(w.en)}</h1>
            <button type="button" id="hkBoardSpeak" class="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-amber-400 hover:bg-amber-300 text-brand-950 flex items-center justify-center shadow-lg transition shrink-0" title="Sesli Oku (S)">
              <i class="fa-solid fa-volume-high text-xl sm:text-2xl"></i>
            </button>
          </div>
          <div class="text-base sm:text-xl font-mono text-sky-200/80 mt-2">${esc(w.ipa)}</div>
          ${varsHtml}

          <!-- AŞAMA 2: BAĞLAM CÜMLESİ -->
          <div class="mt-8 w-full transition-all duration-300 ${state.boardStage >= 2 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3 pointer-events-none'}">
            <div class="rounded-2xl bg-white/[0.08] border border-white/15 px-6 py-4 sm:py-5">
              <div class="text-[11px] font-bold uppercase tracking-widest text-amber-300 mb-1.5">Bağlamdan Tahmin Et</div>
              <p class="text-xl sm:text-2xl lg:text-3xl leading-relaxed text-blue-50 font-medium">${formatBold(w.example_en, 'text-amber-300 font-extrabold underline decoration-amber-400/70 underline-offset-4')}</p>
            </div>
          </div>

          <!-- AŞAMA 3: TÜRKÇE + EŞ/ZIT + TUZAK -->
          <div class="mt-5 w-full space-y-3 transition-all duration-300 ${state.boardStage >= 3 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3 pointer-events-none'}">
            <div class="rounded-2xl bg-emerald-500/20 border border-emerald-400/40 px-6 py-4">
              <div class="text-3xl sm:text-4xl lg:text-5xl font-display font-extrabold text-emerald-200">${esc(w.tr)}</div>
              <div class="mt-2 text-sm sm:text-base text-emerald-100/90 italic">${esc(w.example_tr)}</div>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
              ${(w.synonyms && w.synonyms.length) ? `<div class="rounded-xl bg-white/[0.07] border border-white/10 px-4 py-2.5 text-sm sm:text-base"><span class="font-bold text-sky-300">Eş Anlam:</span> ${esc(w.synonyms.join(', '))}</div>` : ''}
              ${(w.antonyms && w.antonyms.length) ? `<div class="rounded-xl bg-white/[0.07] border border-white/10 px-4 py-2.5 text-sm sm:text-base"><span class="font-bold text-rose-300">Zıt Anlam:</span> ${esc(w.antonyms.join(', '))}</div>` : ''}
            </div>
            ${w.trap ? `<div class="rounded-xl bg-amber-400/15 border border-amber-400/40 px-5 py-3 text-sm sm:text-base text-amber-100 text-left flex items-start gap-2.5"><i class="fa-solid fa-triangle-exclamation text-amber-300 mt-1 shrink-0"></i><span><b class="text-amber-200">YDT Tuzağı:</b> ${esc(w.trap)}</span></div>` : ''}
          </div>
        </div>

        <!-- Alt Tahta Kontrol Barı -->
        <div class="px-6 py-3.5 border-t border-white/10 bg-[#031227] flex items-center justify-between gap-3 flex-wrap">
          <div class="text-xs text-sky-200/75 hidden sm:flex items-center gap-3">
            <span><kbd class="px-1.5 py-0.5 rounded bg-white/10 font-mono">Boşluk</kbd> Aşama Aç (${state.boardStage}/3)</span>
            <span><kbd class="px-1.5 py-0.5 rounded bg-white/10 font-mono">← →</kbd> Gezin</span>
            <span><kbd class="px-1.5 py-0.5 rounded bg-white/10 font-mono">S</kbd> Dinle</span>
          </div>
          <div class="flex items-center gap-2 mx-auto sm:mx-0">
            <button type="button" id="hkBoardPrev" class="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-sm font-bold disabled:opacity-30" ${state.boardIdx <= 0 ? 'disabled' : ''}>← Önceki</button>
            <button type="button" id="hkBoardAdvance" class="px-6 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-brand-950 text-sm font-extrabold shadow">
              ${state.boardStage === 1 ? 'Cümleyi Göster' : state.boardStage === 2 ? 'Anlam & Tuzağı Aç' : (state.boardIdx < words.length - 1 ? 'Sonraki Kelime →' : "10'lu Tekrara Geç ⚡")}
            </button>
            <button type="button" id="hkBoardNext" class="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-sm font-bold disabled:opacity-30" ${state.boardIdx >= words.length - 1 ? 'disabled' : ''}>Sonraki →</button>
          </div>
        </div>`;
    } else if (state.boardMode === 'drill') {
      const byId = new Map(words.map(x => [x.id, x]));
      const ordered = state.drillOrder.map(id => byId.get(id)).filter(Boolean);
      bodyHtml = `
        <div class="flex-1 flex flex-col justify-center px-6 sm:px-12 py-6 max-w-6xl mx-auto w-full space-y-5">
          <div class="flex items-center justify-between flex-wrap gap-3">
            <div>
              <h2 class="font-display text-2xl sm:text-3xl font-extrabold text-amber-300">⚡ 10'lu Hızlı Tekrar — ${esc(pack.code)} Blok ${blkNo}</h2>
              <p class="text-sm text-sky-200/80">Sınıfça hızlı tarama: Tıklanan kelimenin Türkçe karşılığı açılır.</p>
            </div>
            <div class="flex items-center gap-2">
              <button type="button" id="hkBoardDrillShuffle" class="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs sm:text-sm font-bold">Karıştır</button>
              <button type="button" id="hkBoardDrillRevAll" class="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs sm:text-sm font-bold">Hepsini Aç / Gizle</button>
              <button type="button" id="hkBoardDrillTimer" class="px-4 py-2 rounded-xl ${state.drillTimerRunning ? 'bg-crimson-500' : 'bg-amber-400 text-brand-950'} text-sm font-extrabold tabular-nums">
                <i class="fa-solid fa-stopwatch mr-1.5"></i><span class="hk-drill-clock">${state.drillTimerLeft} sn</span>
              </button>
            </div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            ${ordered.map((item, i) => {
              const rev = state.drillRevealed.has(item.id);
              return `
                <button type="button" class="hk-bdrill-item text-left px-5 py-4 rounded-2xl border transition ${rev ? 'bg-emerald-500/20 border-emerald-400/50' : 'bg-white/[0.08] border-white/15 hover:bg-white/[0.14]'}" data-bdid="${item.id}">
                  <div class="flex items-center justify-between gap-3">
                    <div class="flex items-center gap-3 min-w-0">
                      <span class="w-8 h-8 rounded-xl bg-amber-400 text-brand-950 font-extrabold text-base flex items-center justify-center shrink-0">${i + 1}</span>
                      <span class="font-display text-2xl sm:text-3xl font-extrabold text-white truncate">${esc(item.en)}</span>
                    </div>
                  </div>
                  ${rev ? `<div class="mt-2 pl-11 text-xl font-bold text-emerald-200">${esc(item.tr)}</div>` : ''}
                </button>`;
            }).join('')}
          </div>
        </div>`;
    } else if (state.boardMode === 'passage' && blk) {
      bodyHtml = `
        <div class="flex-1 flex flex-col justify-center px-6 sm:px-14 py-6 max-w-5xl mx-auto w-full space-y-5">
          <div class="flex items-center justify-between flex-wrap gap-3">
            <div>
              <span class="text-xs font-bold uppercase tracking-widest text-amber-300">${esc(blk.title)}</span>
              <h2 class="font-display text-2xl sm:text-4xl font-extrabold text-white mt-1">${esc(blk.passage_title)}</h2>
            </div>
            <div class="flex items-center gap-2">
              <button type="button" id="hkBoardPassSpeak" class="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-brand-950 text-sm font-extrabold"><i class="fa-solid fa-volume-high mr-1.5"></i>Dinle</button>
              <button type="button" id="hkBoardPassTr" class="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-sm font-bold">${state.showPassageTr ? 'Çeviriyi Gizle' : 'Türkçe Çeviri'}</button>
            </div>
          </div>
          <div class="rounded-3xl bg-white/[0.08] border border-white/15 p-6 sm:p-8 text-xl sm:text-2xl lg:text-[27px] leading-[1.8] text-blue-50">
            ${formatBold(blk.passage_en, 'text-amber-300 font-extrabold underline decoration-amber-400/70 underline-offset-4')}
          </div>
          ${state.showPassageTr ? `<div class="rounded-2xl bg-emerald-500/15 border border-emerald-400/35 p-5 text-base sm:text-lg leading-relaxed text-emerald-100">${esc(blk.passage_tr)}</div>` : ''}
        </div>`;
    }

    el.innerHTML = `
      <!-- Üst Tahta Şeridi -->
      <div class="px-4 sm:px-6 py-3 border-b border-white/10 bg-[#031227] flex items-center justify-between gap-2 flex-wrap">
        <div class="flex items-center gap-2">
          <span class="font-display font-extrabold text-sm sm:text-base tracking-tight text-white">PRODİL <span class="text-amber-300">Akıllı Tahta</span></span>
          <select id="hkBoardBlkSel" class="ml-2 px-2.5 py-1 rounded-lg bg-white/10 border border-white/15 text-xs font-bold text-white">
            ${Array.from({ length: pack.block_count || 10 }, (_, i) => i + 1).map(n => `<option value="${n}" class="text-slate-900" ${n === blkNo ? 'selected' : ''}>${esc(pack.code)} · Blok ${n}</option>`).join('')}
          </select>
        </div>

        <div class="flex items-center gap-1.5">
          <button type="button" data-bmode="card" class="hk-bmode px-3 py-1.5 rounded-lg text-xs font-bold ${state.boardMode === 'card' ? 'bg-amber-400 text-brand-950' : 'bg-white/10 hover:bg-white/20'}">Kartlar</button>
          <button type="button" data-bmode="drill" class="hk-bmode px-3 py-1.5 rounded-lg text-xs font-bold ${state.boardMode === 'drill' ? 'bg-amber-400 text-brand-950' : 'bg-white/10 hover:bg-white/20'}">10'lu Tekrar</button>
          <button type="button" data-bmode="passage" class="hk-bmode px-3 py-1.5 rounded-lg text-xs font-bold ${state.boardMode === 'passage' ? 'bg-amber-400 text-brand-950' : 'bg-white/10 hover:bg-white/20'}">Mini Parça</button>
          <button type="button" id="hkBoardTeamToggle" class="px-3 py-1.5 rounded-lg text-xs font-bold ${state.boardTeamOn ? 'bg-emerald-500 text-white' : 'bg-white/10 hover:bg-white/20'}" title="Sınıf Yarışma Skoru"><i class="fa-solid fa-trophy mr-1"></i>Skor</button>
          <button type="button" id="hkBoardFs" class="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold" title="Tam Ekran (F)"><i class="fa-solid fa-expand"></i></button>
          <button type="button" id="hkBoardClose" class="px-3 py-1.5 rounded-lg bg-crimson-600 hover:bg-crimson-500 text-xs font-bold"><i class="fa-solid fa-xmark mr-1"></i>Çıkış</button>
        </div>
        ${teamBar}
      </div>
      ${bodyHtml}
    `;

    bindBoardEvents();
  }

  function bindBoardEvents() {
    const closeBtn = document.getElementById('hkBoardClose');
    if (closeBtn) closeBtn.onclick = closeSmartBoard;

    const fsBtn = document.getElementById('hkBoardFs');
    if (fsBtn) {
      fsBtn.onclick = () => {
        const el = document.getElementById('hkSmartBoardOverlay');
        if (!document.fullscreenElement && el && el.requestFullscreen) el.requestFullscreen().catch(() => {});
        else if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
      };
    }

    const blkSel = document.getElementById('hkBoardBlkSel');
    if (blkSel) {
      blkSel.onchange = () => {
        state.blockNo = +blkSel.value;
        state.boardIdx = 0;
        state.boardStage = 1;
        resetDrillOrder(false);
        renderBoard();
        renderMain();
      };
    }

    document.querySelectorAll('.hk-bmode').forEach(b => {
      b.onclick = () => {
        state.boardMode = b.dataset.bmode;
        if (state.boardMode === 'drill') resetDrillOrder(false);
        renderBoard();
      };
    });

    const teamTog = document.getElementById('hkBoardTeamToggle');
    if (teamTog) teamTog.onclick = () => { state.boardTeamOn = !state.boardTeamOn; renderBoard(); };
    const tAPlus = document.getElementById('hkTeamAPlus');
    const tAMinus = document.getElementById('hkTeamAMinus');
    const tBPlus = document.getElementById('hkTeamBPlus');
    const tBMinus = document.getElementById('hkTeamBMinus');
    if (tAPlus) tAPlus.onclick = () => { state.teamA++; renderBoard(); };
    if (tAMinus) tAMinus.onclick = () => { state.teamA = Math.max(0, state.teamA - 1); renderBoard(); };
    if (tBPlus) tBPlus.onclick = () => { state.teamB++; renderBoard(); };
    if (tBMinus) tBMinus.onclick = () => { state.teamB = Math.max(0, state.teamB - 1); renderBoard(); };

    const stageArea = document.getElementById('hkBoardStageArea');
    if (stageArea) {
      stageArea.onclick = e => {
        if (e.target.closest('button')) return;
        advanceBoardStage();
      };
    }
    const advBtn = document.getElementById('hkBoardAdvance');
    if (advBtn) advBtn.onclick = advanceBoardStage;
    const prevBtn = document.getElementById('hkBoardPrev');
    if (prevBtn) prevBtn.onclick = () => { if (state.boardIdx > 0) { state.boardIdx--; state.boardStage = 1; renderBoard(); } };
    const nextBtn = document.getElementById('hkBoardNext');
    if (nextBtn) {
      nextBtn.onclick = () => {
        const words = getBlockWords(getPack(), state.blockNo || 1);
        if (state.boardIdx < words.length - 1) { state.boardIdx++; state.boardStage = 1; renderBoard(); }
      };
    }
    const spBtn = document.getElementById('hkBoardSpeak');
    if (spBtn) {
      spBtn.onclick = e => {
        e.stopPropagation();
        const words = getBlockWords(getPack(), state.blockNo || 1);
        const w = words[state.boardIdx];
        if (w) speakText(w.en, 'en-US', 0.88);
      };
    }

    // Board Drill
    const bdShuf = document.getElementById('hkBoardDrillShuffle');
    if (bdShuf) bdShuf.onclick = () => { resetDrillOrder(true); renderBoard(); };
    const bdRev = document.getElementById('hkBoardDrillRevAll');
    if (bdRev) {
      bdRev.onclick = () => {
        if (state.drillRevealed.size === state.drillOrder.length) state.drillRevealed.clear();
        else state.drillOrder.forEach(id => state.drillRevealed.add(id));
        renderBoard();
      };
    }
    const bdTimer = document.getElementById('hkBoardDrillTimer');
    if (bdTimer) bdTimer.onclick = () => toggleDrillTimer();
    document.querySelectorAll('.hk-bdrill-item').forEach(btn => {
      btn.onclick = () => {
        const id = btn.dataset.bdid;
        if (state.drillRevealed.has(id)) state.drillRevealed.delete(id);
        else state.drillRevealed.add(id);
        renderBoard();
      };
    });

    // Board Passage
    const bpSpeak = document.getElementById('hkBoardPassSpeak');
    if (bpSpeak) {
      bpSpeak.onclick = () => {
        const blk = (getPack().blocks || []).find(b => b.block === (state.blockNo || 1));
        if (blk) speakText(blk.passage_en, 'en-US', 0.86);
      };
    }
    const bpTr = document.getElementById('hkBoardPassTr');
    if (bpTr) bpTr.onclick = () => { state.showPassageTr = !state.showPassageTr; renderBoard(); };
  }

  /* ========== KLAVYE KISAYOLLARI (AKILLI TAHTA) ========== */
  document.addEventListener('keydown', e => {
    if (!state.boardOpen) return;
    if (e.key === 'Escape') { closeSmartBoard(); return; }
    if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowDown') {
      e.preventDefault();
      advanceBoardStage();
    } else if (e.key === 'ArrowRight') {
      const words = getBlockWords(getPack(), state.blockNo || 1);
      if (state.boardIdx < words.length - 1) { state.boardIdx++; state.boardStage = 1; renderBoard(); }
    } else if (e.key === 'ArrowLeft') {
      if (state.boardIdx > 0) { state.boardIdx--; state.boardStage = 1; renderBoard(); }
    } else if (e.key.toLowerCase() === 's') {
      const words = getBlockWords(getPack(), state.blockNo || 1);
      const w = words[state.boardIdx];
      if (w) speakText(w.en, 'en-US', 0.88);
    } else if (e.key.toLowerCase() === 'r') {
      state.boardMode = 'drill'; resetDrillOrder(false); renderBoard();
    } else if (e.key.toLowerCase() === 'p') {
      state.boardMode = 'passage'; renderBoard();
    } else if (e.key.toLowerCase() === 'f') {
      const el = document.getElementById('hkSmartBoardOverlay');
      if (!document.fullscreenElement && el && el.requestFullscreen) el.requestFullscreen().catch(() => {});
    }
  });

  document.addEventListener('click', () => {
    const m = document.getElementById('hkTestMenu');
    if (m) m.classList.add('hidden');
    const pd = document.getElementById('hkPackDrop');
    if (pd) pd.classList.remove('open');
  });

  // İlk render
  window.renderHocaminKelimeleri = renderMain;
  renderMain();
})();
