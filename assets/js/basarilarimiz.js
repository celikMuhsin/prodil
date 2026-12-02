/**
 * PRODİL Başarılarımız Sayfası — Üniversite Sıralamalı Dikey Liste ve Alt Etiketler
 * Veri kaynağı: data/basarilarimiz.js (window.PRODIL_BASARILAR)
 */
(function () {
    'use strict';

    // Üniversite sıralaması (YKS-YDT taban puanı ve akademik prestije göre iyiden aşağıya)
    const UNIVERSITY_RANK_ORDER = [
        'Boğaziçi Üniversitesi',
        'ODTÜ (Orta Doğu Teknik Üniversitesi)',
        'Hacettepe Üniversitesi',
        'Yıldız Teknik Üniversitesi',
        'İstanbul Üniversitesi',
        'Marmara Üniversitesi',
        'Ankara Üniversitesi',
        'Gazi Üniversitesi',
        'Ege Üniversitesi',
        'Dokuz Eylül Üniversitesi',
        'Bahçeşehir Üniversitesi',
        'Yeditepe Üniversitesi',
        'Anadolu Üniversitesi',
        'Bursa Uludağ Üniversitesi',
        'Akdeniz Üniversitesi',
        'Kocaeli Üniversitesi',
        'Sakarya Üniversitesi',
        'Ankara Sosyal Bilimler Üniversitesi',
        'Ankara Hacı Bayram Veli Üniversitesi',
        'Çanakkale Onsekiz Mart Üniversitesi',
        'Ondokuz Mayıs Üniversitesi',
        'Muğla Sıtkı Koçman Üniversitesi',
        'Erciyes Üniversitesi',
        'Selçuk Üniversitesi',
        'Aydın Adnan Menderes Üniversitesi',
        'Balıkesir Üniversitesi',
        'Trakya Üniversitesi',
        'Bolu Abant İzzet Baysal Üniversitesi',
        'Manisa Celal Bayar Üniversitesi',
        'Tekirdağ Namık Kemal Üniversitesi',
        'İstanbul 29 Mayıs Üniversitesi',
        'İstanbul Kültür Üniversitesi',
        'İstanbul Aydın Üniversitesi',
        'Atılım Üniversitesi',
        'İstanbul Okan Üniversitesi',
        'KTO Karatay Üniversitesi',
        'Atatürk Üniversitesi',
        'Süleyman Demirel Üniversitesi',
        'Düzce Üniversitesi',
        'Bandırma Onyedi Eylül Üniversitesi',
        'Zonguldak Bülent Ecevit Üniversitesi',
        'Burdur Mehmet Akif Ersoy Üniversitesi',
        'Afyon Kocatepe Üniversitesi',
        'Kütahya Dumlupınar Üniversitesi',
        'Trabzon Üniversitesi',
        'Sivas Cumhuriyet Üniversitesi',
        'Fırat Üniversitesi',
        'Tokat Gaziosmanpaşa Üniversitesi',
        'Kırıkkale Üniversitesi',
        'Kırklareli Üniversitesi',
        'Karabük Üniversitesi',
        'Ordu Üniversitesi',
        'Amasya Üniversitesi',
        'Bartın Üniversitesi',
        'Bilecik Şeyh Edebali Üniversitesi',
        'Uşak Üniversitesi',
        'Recep Tayyip Erdoğan Üniversitesi',
        'Kahramanmaraş Sütçü İmam Üniversitesi',
        'Sinop Üniversitesi',
        'Çankırı Karatekin Üniversitesi',
        'Yozgat Bozok Üniversitesi',
        'Osmaniye Korkut Ata Üniversitesi',
        'Gümüşhane Üniversitesi',
        'Artvin Çoruh Üniversitesi',
        'Bayburt Üniversitesi',
        'Kafkas Üniversitesi',
        'Ağrı İbrahim Çeçen Üniversitesi',
        'Siirt Üniversitesi',
        'Ankara Sosyal Bilimler Üniversitesi (KKTC)',
        'Uluslararası Kıbrıs Üniversitesi',
        'Lefke Avrupa Üniversitesi',
        'Girne Üniversitesi',
        'Girne Amerikan Üniversitesi',
        'Kırgızistan-Türkiye Manas Üniversitesi',
        'İstanbul Şişli Meslek Yüksekokulu',
    ];

    const UNI_RANK_MAP = new Map(UNIVERSITY_RANK_ORDER.map((u, idx) => [u, idx]));

    // Aynı üniversite içindeki bölüm önceliği
    const DEPT_PRIORITY = [
        'İngilizce Öğretmenliği',
        'İngilizce Mütercim ve Tercümanlık',
        'İngilizce - Fransızca Mütercim ve Tercümanlık',
        'İngiliz Dili ve Edebiyatı',
        'Amerikan Kültürü ve Edebiyatı',
        'Dilbilimi',
        'Karşılaştırmalı Edebiyat',
        'Almanca Öğretmenliği',
        'Fransızca Öğretmenliği',
        'Japonca Öğretmenliği',
        'Arapça Öğretmenliği',
        'Almanca Mütercim ve Tercümanlık',
        'Fransızca Mütercim ve Tercümanlık',
        'Arapça Mütercim ve Tercümanlık',
        'Alman Dili ve Edebiyatı',
        'Fransız Dili ve Edebiyatı',
        'Japon Dili ve Edebiyatı',
        'Kore Dili ve Edebiyatı',
        'Çin Dili ve Edebiyatı',
        'İspanyol Dili ve Edebiyatı',
        'Rus Dili ve Edebiyatı',
        'Arap Dili ve Edebiyatı',
        'Turizm Rehberliği',
        'Uygulamalı İngilizce Çevirmenlik',
    ];

    const DEPT_RANK_MAP = new Map(DEPT_PRIORITY.map((d, idx) => [d, idx]));

    // Alt kısımda ilk açılışta gösterilecek öne çıkan üniversite etiketleri
    const TOP_UNI_TAG_COUNT = 20;

    const state = {
        allData: [],
        university: 'all',
        department: 'all',
        showAllUnis: false,
    };

    const escapeHtml = (str) =>
        String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');

    const getUniRank = (uni) =>
        UNI_RANK_MAP.has(uni) ? UNI_RANK_MAP.get(uni) : 9999;

    const getDeptRank = (dept) =>
        DEPT_RANK_MAP.has(dept) ? DEPT_RANK_MAP.get(dept) : 9999;

    const els = {};

    function cacheDom() {
        els.preloader = document.getElementById('preloader');
        els.statTotalStudents = document.getElementById('stat-total-students');
        els.statTotalUnis = document.getElementById('stat-total-unis');
        els.statTotalDepts = document.getElementById('stat-total-depts');

        els.activeFilterBar = document.getElementById('active-filter-bar');
        els.activeFilterText = document.getElementById('active-filter-text');
        els.resetFiltersBtn = document.getElementById('reset-filters-btn');
        els.emptyResetBtn = document.getElementById('empty-reset-btn');

        els.winnersListWrapper = document.getElementById('winners-list-wrapper');
        els.winnersContainer = document.getElementById('winners-container');
        els.emptyState = document.getElementById('empty-state');

        els.deptTagsContainer = document.getElementById('dept-tags-container');
        els.uniTagsContainer = document.getElementById('uni-tags-container');
        els.toggleAllUnisBtn = document.getElementById('toggle-all-unis-btn');
    }

    function computeCounts(data) {
        const uniCounts = new Map();
        const deptCounts = new Map();

        data.forEach((item) => {
            uniCounts.set(item.university, (uniCounts.get(item.university) || 0) + 1);
            deptCounts.set(item.department, (deptCounts.get(item.department) || 0) + 1);
        });

        return { uniCounts, deptCounts };
    }

    function renderHeroStats() {
        const { uniCounts, deptCounts } = computeCounts(state.allData);
        els.statTotalStudents.textContent = state.allData.length;
        els.statTotalUnis.textContent = uniCounts.size;
        els.statTotalDepts.textContent = deptCounts.size;
    }

    function getFilteredAndSortedData() {
        return state.allData
            .filter((item) => {
                if (state.university !== 'all' && item.university !== state.university) return false;
                if (state.department !== 'all' && item.department !== state.department) return false;
                return true;
            })
            .sort((a, b) => {
                const uniDiff = getUniRank(a.university) - getUniRank(b.university);
                if (uniDiff !== 0) return uniDiff;

                const uniNameDiff = a.university.localeCompare(b.university, 'tr-TR');
                if (uniNameDiff !== 0) return uniNameDiff;

                const deptDiff = getDeptRank(a.department) - getDeptRank(b.department);
                if (deptDiff !== 0) return deptDiff;

                return b.year - a.year || a.name.localeCompare(b.name, 'tr-TR');
            });
    }

    function renderList() {
        const items = getFilteredAndSortedData();

        const hasActiveFilter = state.university !== 'all' || state.department !== 'all';
        els.activeFilterBar.classList.toggle('hidden', !hasActiveFilter);

        if (hasActiveFilter) {
            const parts = [];
            if (state.university !== 'all') parts.push(state.university);
            if (state.department !== 'all') parts.push(state.department);
            els.activeFilterText.innerHTML = `<i class="fa-solid fa-filter text-xs text-primary-700 mr-1.5"></i>${escapeHtml(parts.join(' • '))} <span class="text-gray-400 font-normal ml-1">(${items.length} öğrenci)</span>`;
        }

        if (items.length === 0) {
            els.winnersListWrapper.classList.add('hidden');
            els.emptyState.classList.remove('hidden');
            renderBottomTags();
            return;
        }

        els.winnersListWrapper.classList.remove('hidden');
        els.emptyState.classList.add('hidden');

        els.winnersContainer.innerHTML = items
            .map((item, idx) => {
                const scholarshipBadge = item.scholarship
                    ? `<span class="ml-1.5 inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold ${
                          item.scholarship === 'Tam Burslu'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/70'
                              : 'bg-blue-50 text-blue-700 border border-blue-200/70'
                      }">${escapeHtml(item.scholarship)}</span>`
                    : '';

                return `
                    <div class="grid grid-cols-1 md:grid-cols-12 md:items-center gap-1 md:gap-4 px-4 sm:px-5 py-3.5 hover:bg-blue-50/40 transition-colors">
                        <div class="md:col-span-4 flex items-center gap-3 min-w-0">
                            <span class="text-xs font-semibold text-gray-300 w-6 shrink-0 tabular-nums">${idx + 1}</span>
                            <span class="font-bold text-gray-900 text-sm sm:text-[15px] truncate" title="${escapeHtml(item.name)}">
                                ${escapeHtml(item.name)}
                            </span>
                        </div>
                        <div class="md:col-span-4 pl-9 md:pl-0">
                            <button type="button" data-quick-uni="${escapeHtml(item.university)}"
                                class="text-left text-xs sm:text-sm font-semibold text-primary-900 hover:underline leading-snug">
                                ${escapeHtml(item.university)}
                            </button>
                        </div>
                        <div class="md:col-span-4 pl-9 md:pl-0 flex flex-wrap items-center">
                            <button type="button" data-quick-dept="${escapeHtml(item.department)}"
                                class="text-left text-xs sm:text-sm text-gray-600 hover:text-primary-900 hover:underline leading-snug">
                                ${escapeHtml(item.department)}
                            </button>
                            ${scholarshipBadge}
                        </div>
                    </div>
                `;
            })
            .join('');

        renderBottomTags();
    }

    function renderBottomTags() {
        const { uniCounts, deptCounts } = computeCounts(state.allData);

        // 1. Bölüm Etiketleri (en çoktan aza)
        const sortedDepts = Array.from(deptCounts.entries()).sort(
            (a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'tr-TR')
        );

        els.deptTagsContainer.innerHTML = sortedDepts
            .map(([dept, count]) => {
                const active = state.department === dept;
                const cls = active
                    ? 'bg-accent-500 text-white border-accent-500 shadow-sm'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-blue-50 hover:text-primary-900 hover:border-blue-200';
                const badgeCls = active
                    ? 'bg-white/20 text-white'
                    : 'bg-primary-900/10 text-primary-900';

                return `
                    <button type="button" data-tag-dept="${escapeHtml(dept)}"
                        class="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs sm:text-sm font-semibold border transition-all cursor-pointer ${cls}">
                        <span>${escapeHtml(dept)}</span>
                        <span class="px-2 py-0.5 rounded-lg text-[11px] font-extrabold ${badgeCls}">${count} Öğrenci</span>
                    </button>
                `;
            })
            .join('');

        // 2. Üniversite Etiketleri (üniversite sırasına göre iyiden aşağıya)
        const allUnisRanked = Array.from(uniCounts.entries()).sort(
            (a, b) => getUniRank(a[0]) - getUniRank(b[0]) || a[0].localeCompare(b[0], 'tr-TR')
        );

        let visibleUnis;
        if (state.showAllUnis) {
            visibleUnis = allUnisRanked;
            els.toggleAllUnisBtn.textContent = 'Daha az göster';
        } else {
            visibleUnis = allUnisRanked.slice(0, TOP_UNI_TAG_COUNT);
            els.toggleAllUnisBtn.textContent = `Tüm üniversiteleri göster (${allUnisRanked.length})`;
        }

        els.uniTagsContainer.innerHTML = visibleUnis
            .map(([uni, count]) => {
                const active = state.university === uni;
                const cls = active
                    ? 'bg-primary-900 text-white border-primary-900 shadow-sm'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-blue-50 hover:text-primary-900 hover:border-blue-200';
                const badgeCls = active
                    ? 'bg-white/20 text-white'
                    : 'bg-primary-900/10 text-primary-900';

                return `
                    <button type="button" data-tag-uni="${escapeHtml(uni)}"
                        class="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs sm:text-sm font-semibold border transition-all cursor-pointer ${cls}">
                        <span>${escapeHtml(uni)}</span>
                        <span class="px-2 py-0.5 rounded-lg text-[11px] font-extrabold ${badgeCls}">${count} Öğrenci</span>
                    </button>
                `;
            })
            .join('');
    }

    function scrollToList() {
        const target =
            !els.activeFilterBar.classList.contains('hidden')
                ? els.activeFilterBar
                : els.winnersListWrapper;
        if (target) {
            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }

    function resetFilters() {
        state.university = 'all';
        state.department = 'all';
        renderList();
    }

    function bindEvents() {
        els.resetFiltersBtn.addEventListener('click', resetFilters);
        els.emptyResetBtn.addEventListener('click', resetFilters);

        // Liste içinden üniversite/bölüme tıklayınca hızlı filtrele
        els.winnersContainer.addEventListener('click', (e) => {
            const uniBtn = e.target.closest('[data-quick-uni]');
            if (uniBtn) {
                const uni = uniBtn.getAttribute('data-quick-uni');
                state.university = state.university === uni ? 'all' : uni;
                renderList();
                return;
            }
            const deptBtn = e.target.closest('[data-quick-dept]');
            if (deptBtn) {
                const dept = deptBtn.getAttribute('data-quick-dept');
                state.department = state.department === dept ? 'all' : dept;
                renderList();
            }
        });

        // Alt etiketlerden bölüm seçimi
        els.deptTagsContainer.addEventListener('click', (e) => {
            const btn = e.target.closest('[data-tag-dept]');
            if (!btn) return;
            const dept = btn.getAttribute('data-tag-dept');
            state.department = state.department === dept ? 'all' : dept;
            renderList();
            scrollToList();
        });

        // Alt etiketlerden üniversite seçimi
        els.uniTagsContainer.addEventListener('click', (e) => {
            const btn = e.target.closest('[data-tag-uni]');
            if (!btn) return;
            const uni = btn.getAttribute('data-tag-uni');
            state.university = state.university === uni ? 'all' : uni;
            renderList();
            scrollToList();
        });

        // Tüm üniversiteleri aç/kapat
        els.toggleAllUnisBtn.addEventListener('click', () => {
            state.showAllUnis = !state.showAllUnis;
            renderBottomTags();
        });
    }

    function init() {
        cacheDom();
        state.allData = Array.isArray(window.PRODIL_BASARILAR) ? window.PRODIL_BASARILAR : [];

        renderHeroStats();
        bindEvents();
        renderList();

        window.addEventListener('load', () => {
            setTimeout(() => {
                if (els.preloader) els.preloader.classList.add('hidden');
            }, 200);
        });
        setTimeout(() => {
            if (els.preloader) els.preloader.classList.add('hidden');
        }, 500);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
