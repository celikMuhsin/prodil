/**
 * PRODİL Başarılarımız Sayfası — Üniversite Sıralamalı Dikey Liste ve Sütun Başlığı Çoklu Checkbox Filtreleri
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
        'TED Üniversitesi',
        'İstanbul Medipol Üniversitesi',
        'Anadolu Üniversitesi',
        'Eskişehir Osmangazi Üniversitesi',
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
        'Pamukkale Üniversitesi',
        'Aydın Adnan Menderes Üniversitesi',
        'Alanya Alaaddin Keykubat Üniversitesi',
        'Balıkesir Üniversitesi',
        'Trakya Üniversitesi',
        'Bolu Abant İzzet Baysal Üniversitesi',
        'Manisa Celal Bayar Üniversitesi',
        'Tekirdağ Namık Kemal Üniversitesi',
        'İstanbul 29 Mayıs Üniversitesi',
        'İstanbul Kültür Üniversitesi',
        'İstanbul Aydın Üniversitesi',
        'Atılım Üniversitesi',
        'Ufuk Üniversitesi',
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
        'Aksaray Üniversitesi',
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

    // Bölüm sıralaması (öncelik / tercih sırasına göre iyiden aşağıya)
    const DEPT_PRIORITY = [
        'İngilizce Öğretmenliği',
        'İngilizce Mütercim ve Tercümanlık',
        'İngilizce - Fransızca Mütercim ve Tercümanlık',
        'İngiliz Dili ve Edebiyatı',
        'Amerikan Kültürü ve Edebiyatı',
        'İngiliz Dilbilimi',
        'Dilbilimi',
        'Karşılaştırmalı Edebiyat',
        'Almanca Öğretmenliği',
        'Fransızca Öğretmenliği',
        'Japonca Öğretmenliği',
        'Arapça Öğretmenliği',
        'Almanca Mütercim ve Tercümanlık',
        'Almanca Çeviribilim',
        'Fransızca Mütercim ve Tercümanlık',
        'Arapça Mütercim ve Tercümanlık',
        'Alman Dili ve Edebiyatı',
        'Fransız Dili ve Edebiyatı',
        'Japon Dili ve Edebiyatı',
        'Kore Dili ve Edebiyatı',
        'Çin Dili ve Edebiyatı',
        'Sinoloji',
        'İspanyol Dili ve Edebiyatı',
        'Rus Dili ve Edebiyatı',
        'Arap Dili ve Edebiyatı',
        'Turizm Rehberliği',
        'Uygulamalı İngilizce Çevirmenlik',
    ];

    const DEPT_RANK_MAP = new Map(DEPT_PRIORITY.map((d, idx) => [d, idx]));

    const state = {
        allData: [],
        selectedUnis: new Set(),  // Boşsa tüm üniversiteler
        selectedDepts: new Set(), // Boşsa tüm bölümler
        uniSearch: '',
        deptSearch: '',
        openDropdown: null,       // 'uni' | 'dept' | null
    };

    const trNorm = (str) =>
        String(str || '')
            .replace(/İ/g, 'i')
            .replace(/I/g, 'ı')
            .toLocaleLowerCase('tr-TR')
            .trim();

    const escapeHtml = (str) =>
        String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');

    const getUniRank = (uni) => (UNI_RANK_MAP.has(uni) ? UNI_RANK_MAP.get(uni) : 9999);
    const getDeptRank = (dept) => (DEPT_RANK_MAP.has(dept) ? DEPT_RANK_MAP.get(dept) : 9999);

    const els = {};

    function cacheDom() {
        els.preloader = document.getElementById('preloader');
        els.statTotalStudents = document.getElementById('stat-total-students');
        els.statTotalUnis = document.getElementById('stat-total-unis');
        els.statTotalDepts = document.getElementById('stat-total-depts');

        els.activeFilterBar = document.getElementById('active-filter-bar');
        els.activeFilterText = document.getElementById('active-filter-text');
        els.resetFiltersBtn = document.getElementById('reset-filters-btn');
        els.footerResetBtn = document.getElementById('footer-reset-btn');
        els.emptyResetBtn = document.getElementById('empty-reset-btn');

        els.winnersListWrapper = document.getElementById('winners-list-wrapper');
        els.winnersContainer = document.getElementById('winners-container');
        els.listFooterTotal = document.getElementById('list-footer-total');
        els.footerTotalText = document.getElementById('footer-total-text');
        els.emptyState = document.getElementById('empty-state');

        // Üniversite dropdown
        els.btnFilterUni = document.getElementById('btn-filter-uni');
        els.badgeFilterUni = document.getElementById('badge-filter-uni');
        els.dropdownUni = document.getElementById('dropdown-uni');
        els.searchUniDropdown = document.getElementById('search-uni-dropdown');
        els.uniSelectAll = document.getElementById('uni-select-all');
        els.uniClearAll = document.getElementById('uni-clear-all');
        els.uniCheckboxList = document.getElementById('uni-checkbox-list');
        els.uniDropdownTotal = document.getElementById('uni-dropdown-total');
        els.uniDropdownClose = document.getElementById('uni-dropdown-close');

        // Bölüm dropdown
        els.btnFilterDept = document.getElementById('btn-filter-dept');
        els.badgeFilterDept = document.getElementById('badge-filter-dept');
        els.dropdownDept = document.getElementById('dropdown-dept');
        els.searchDeptDropdown = document.getElementById('search-dept-dropdown');
        els.deptSelectAll = document.getElementById('dept-select-all');
        els.deptClearAll = document.getElementById('dept-clear-all');
        els.deptCheckboxList = document.getElementById('dept-checkbox-list');
        els.deptDropdownTotal = document.getElementById('dept-dropdown-total');
        els.deptDropdownClose = document.getElementById('dept-dropdown-close');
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
                if (state.selectedUnis.size > 0 && !state.selectedUnis.has(item.university)) {
                    return false;
                }
                if (state.selectedDepts.size > 0 && !state.selectedDepts.has(item.department)) {
                    return false;
                }
                return true;
            })
            .sort((a, b) => {
                const uniDiff = getUniRank(a.university) - getUniRank(b.university);
                if (uniDiff !== 0) return uniDiff;

                const uniNameDiff = a.university.localeCompare(b.university, 'tr-TR');
                if (uniNameDiff !== 0) return uniNameDiff;

                const rankA = typeof a.rankOrder === 'number' ? a.rankOrder : 999999;
                const rankB = typeof b.rankOrder === 'number' ? b.rankOrder : 999999;
                if (rankA !== rankB) return rankA - rankB;

                const deptDiff = getDeptRank(a.department) - getDeptRank(b.department);
                if (deptDiff !== 0) return deptDiff;

                return b.year - a.year || a.name.localeCompare(b.name, 'tr-TR');
            });
    }

    function renderUniDropdown() {
        // Bölüm filtresi varsa ona göre, yoksa tüm veriye göre sayıları göster
        const baseData =
            state.selectedDepts.size > 0
                ? state.allData.filter((i) => state.selectedDepts.has(i.department))
                : state.allData;
        const { uniCounts } = computeCounts(baseData);
        const { uniCounts: allUniCounts } = computeCounts(state.allData);

        const q = trNorm(state.uniSearch);
        const allUnisRanked = Array.from(allUniCounts.keys())
            .sort((a, b) => getUniRank(a) - getUniRank(b) || a.localeCompare(b, 'tr-TR'))
            .filter((u) => !q || trNorm(u).includes(q));

        els.uniCheckboxList.innerHTML = allUnisRanked
            .map((uni) => {
                const checked = state.selectedUnis.has(uni);
                const count = uniCounts.get(uni) || 0;
                const dimmed = count === 0 && !checked ? 'opacity-45' : '';
                return `
                    <label class="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg hover:bg-blue-50/60 cursor-pointer select-none transition-colors ${dimmed}">
                        <span class="flex items-center gap-2 min-w-0">
                            <input type="checkbox" value="${escapeHtml(uni)}" ${checked ? 'checked' : ''}
                                class="uni-checkbox w-4 h-4 rounded text-primary-900 accent-[#003366] shrink-0 cursor-pointer">
                            <span class="text-xs font-semibold text-gray-800 truncate" title="${escapeHtml(uni)}">${escapeHtml(uni)}</span>
                        </span>
                        <span class="text-[11px] font-bold text-gray-400 shrink-0 tabular-nums">${count}</span>
                    </label>
                `;
            })
            .join('');

        // Dropdown alt toplamı
        const filteredCount = getFilteredAndSortedData().length;
        if (state.selectedUnis.size > 0) {
            els.uniDropdownTotal.textContent = `${state.selectedUnis.size} üniv. • Toplam ${filteredCount} öğrenci`;
        } else {
            els.uniDropdownTotal.textContent = `Toplam ${filteredCount} öğrenci`;
        }
    }

    function renderDeptDropdown() {
        const baseData =
            state.selectedUnis.size > 0
                ? state.allData.filter((i) => state.selectedUnis.has(i.university))
                : state.allData;
        const { deptCounts } = computeCounts(baseData);
        const { deptCounts: allDeptCounts } = computeCounts(state.allData);

        const q = trNorm(state.deptSearch);
        const allDeptsRanked = Array.from(allDeptCounts.keys())
            .sort((a, b) => getDeptRank(a) - getDeptRank(b) || a.localeCompare(b, 'tr-TR'))
            .filter((d) => !q || trNorm(d).includes(q));

        els.deptCheckboxList.innerHTML = allDeptsRanked
            .map((dept) => {
                const checked = state.selectedDepts.has(dept);
                const count = deptCounts.get(dept) || 0;
                const dimmed = count === 0 && !checked ? 'opacity-45' : '';
                return `
                    <label class="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg hover:bg-blue-50/60 cursor-pointer select-none transition-colors ${dimmed}">
                        <span class="flex items-center gap-2 min-w-0">
                            <input type="checkbox" value="${escapeHtml(dept)}" ${checked ? 'checked' : ''}
                                class="dept-checkbox w-4 h-4 rounded text-primary-900 accent-[#003366] shrink-0 cursor-pointer">
                            <span class="text-xs font-semibold text-gray-800 truncate" title="${escapeHtml(dept)}">${escapeHtml(dept)}</span>
                        </span>
                        <span class="text-[11px] font-bold text-gray-400 shrink-0 tabular-nums">${count}</span>
                    </label>
                `;
            })
            .join('');

        const filteredCount = getFilteredAndSortedData().length;
        if (state.selectedDepts.size > 0) {
            els.deptDropdownTotal.textContent = `${state.selectedDepts.size} bölüm • Toplam ${filteredCount} öğrenci`;
        } else {
            els.deptDropdownTotal.textContent = `Toplam ${filteredCount} öğrenci`;
        }
    }

    function updateFilterBadges() {
        const uCount = state.selectedUnis.size;
        els.badgeFilterUni.classList.toggle('hidden', uCount === 0);
        els.badgeFilterUni.textContent = uCount;
        els.btnFilterUni.classList.toggle('border-primary-900', uCount > 0);
        els.btnFilterUni.classList.toggle('text-primary-900', uCount > 0);
        els.btnFilterUni.classList.toggle('bg-blue-50', uCount > 0);

        const dCount = state.selectedDepts.size;
        els.badgeFilterDept.classList.toggle('hidden', dCount === 0);
        els.badgeFilterDept.textContent = dCount;
        els.btnFilterDept.classList.toggle('border-accent-500', dCount > 0);
        els.btnFilterDept.classList.toggle('text-accent-500', dCount > 0);
        els.btnFilterDept.classList.toggle('bg-red-50', dCount > 0);
    }

    function renderList() {
        const items = getFilteredAndSortedData();
        const hasActiveFilter = state.selectedUnis.size > 0 || state.selectedDepts.size > 0;

        updateFilterBadges();
        els.activeFilterBar.classList.toggle('hidden', !hasActiveFilter);
        els.footerResetBtn.classList.toggle('hidden', !hasActiveFilter);

        if (hasActiveFilter) {
            const parts = [];
            if (state.selectedUnis.size > 0) {
                const uList = Array.from(state.selectedUnis);
                parts.push(
                    uList.length <= 2
                        ? uList.join(', ')
                        : `${uList.slice(0, 2).join(', ')} +${uList.length - 2} üniversite`
                );
            }
            if (state.selectedDepts.size > 0) {
                const dList = Array.from(state.selectedDepts);
                parts.push(
                    dList.length <= 2
                        ? dList.join(', ')
                        : `${dList.slice(0, 2).join(', ')} +${dList.length - 2} bölüm`
                );
            }
            els.activeFilterText.innerHTML = `<i class="fa-solid fa-filter text-xs text-primary-700 mr-1.5"></i>${escapeHtml(parts.join(' • '))} <span class="text-gray-400 font-normal ml-1">(${items.length} öğrenci)</span>`;
        }

        // Alt toplam çubuğu
        const uniqueUnisCount = new Set(items.map((i) => i.university)).size;
        els.footerTotalText.innerHTML = `
            <i class="fa-solid fa-users text-primary-700 mr-2"></i>
            Toplam: <span class="text-accent-500">${items.length}</span> Öğrenci
            <span class="text-xs font-medium text-gray-400 ml-2">(${uniqueUnisCount} üniversite)</span>
        `;

        if (items.length === 0) {
            els.winnersContainer.innerHTML = '';
            els.listFooterTotal.classList.add('hidden');
            els.emptyState.classList.remove('hidden');
        } else {
            els.listFooterTotal.classList.remove('hidden');
            els.emptyState.classList.add('hidden');

            els.winnersContainer.innerHTML = items
                .map((item, idx) => {
                    const rankBadge = item.rankBadge
                        ? `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-amber-100 text-amber-800 border border-amber-300/70 shrink-0">
                               <i class="fa-solid fa-trophy text-[9px] text-amber-600"></i>${escapeHtml(item.rankBadge)}
                           </span>`
                        : '';

                    const specialBadge = item.badge
                        ? `<span class="ml-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200/70">
                               <i class="fa-solid fa-award text-[9px]"></i>${escapeHtml(item.badge)}
                           </span>`
                        : '';

                    const scholarshipBadge = item.scholarship
                        ? `<span class="ml-1.5 inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold ${
                              item.scholarship === 'Tam Burslu'
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/70'
                                  : 'bg-blue-50 text-blue-700 border border-blue-200/70'
                          }">${escapeHtml(item.scholarship)}</span>`
                        : '';

                    return `
                        <div class="grid grid-cols-1 md:grid-cols-12 md:items-center gap-1 md:gap-4 px-4 sm:px-5 py-3.5 hover:bg-blue-50/40 transition-colors">
                            <div class="md:col-span-4 flex flex-wrap items-center gap-2 min-w-0">
                                <span class="text-xs font-semibold text-gray-300 w-6 shrink-0 tabular-nums">${idx + 1}</span>
                                <span class="font-bold text-gray-900 text-sm sm:text-[15px]" title="${escapeHtml(item.name)}">
                                    ${escapeHtml(item.name)}
                                </span>
                                ${rankBadge}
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
                                ${specialBadge}
                            </div>
                        </div>
                    `;
                })
                .join('');
        }

        if (state.openDropdown === 'uni') renderUniDropdown();
        if (state.openDropdown === 'dept') renderDeptDropdown();
    }

    function toggleDropdown(which) {
        if (state.openDropdown === which) {
            closeDropdowns();
            return;
        }
        closeDropdowns();
        state.openDropdown = which;
        if (which === 'uni') {
            renderUniDropdown();
            els.dropdownUni.classList.remove('hidden');
            els.btnFilterUni.setAttribute('aria-expanded', 'true');
            setTimeout(() => els.searchUniDropdown.focus(), 50);
        } else if (which === 'dept') {
            renderDeptDropdown();
            els.dropdownDept.classList.remove('hidden');
            els.btnFilterDept.setAttribute('aria-expanded', 'true');
            setTimeout(() => els.searchDeptDropdown.focus(), 50);
        }
    }

    function closeDropdowns() {
        state.openDropdown = null;
        els.dropdownUni.classList.add('hidden');
        els.dropdownDept.classList.add('hidden');
        els.btnFilterUni.setAttribute('aria-expanded', 'false');
        els.btnFilterDept.setAttribute('aria-expanded', 'false');
    }

    function resetFilters() {
        state.selectedUnis.clear();
        state.selectedDepts.clear();
        state.uniSearch = '';
        state.deptSearch = '';
        els.searchUniDropdown.value = '';
        els.searchDeptDropdown.value = '';
        renderList();
    }

    function bindEvents() {
        els.btnFilterUni.addEventListener('click', (e) => {
            e.stopPropagation();
            toggleDropdown('uni');
        });

        els.btnFilterDept.addEventListener('click', (e) => {
            e.stopPropagation();
            toggleDropdown('dept');
        });

        els.dropdownUni.addEventListener('click', (e) => e.stopPropagation());
        els.dropdownDept.addEventListener('click', (e) => e.stopPropagation());

        els.uniDropdownClose.addEventListener('click', closeDropdowns);
        els.deptDropdownClose.addEventListener('click', closeDropdowns);

        document.addEventListener('click', closeDropdowns);
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') closeDropdowns();
        });

        // Üniversite dropdown arama & checkboxlar
        els.searchUniDropdown.addEventListener('input', (e) => {
            state.uniSearch = e.target.value;
            renderUniDropdown();
        });

        els.uniCheckboxList.addEventListener('change', (e) => {
            if (!e.target.classList.contains('uni-checkbox')) return;
            const val = e.target.value;
            if (e.target.checked) state.selectedUnis.add(val);
            else state.selectedUnis.delete(val);
            renderList();
        });

        els.uniSelectAll.addEventListener('click', () => {
            els.uniCheckboxList.querySelectorAll('.uni-checkbox').forEach((cb) => {
                state.selectedUnis.add(cb.value);
            });
            renderList();
        });

        els.uniClearAll.addEventListener('click', () => {
            state.selectedUnis.clear();
            renderList();
        });

        // Bölüm dropdown arama & checkboxlar
        els.searchDeptDropdown.addEventListener('input', (e) => {
            state.deptSearch = e.target.value;
            renderDeptDropdown();
        });

        els.deptCheckboxList.addEventListener('change', (e) => {
            if (!e.target.classList.contains('dept-checkbox')) return;
            const val = e.target.value;
            if (e.target.checked) state.selectedDepts.add(val);
            else state.selectedDepts.delete(val);
            renderList();
        });

        els.deptSelectAll.addEventListener('click', () => {
            els.deptCheckboxList.querySelectorAll('.dept-checkbox').forEach((cb) => {
                state.selectedDepts.add(cb.value);
            });
            renderList();
        });

        els.deptClearAll.addEventListener('click', () => {
            state.selectedDepts.clear();
            renderList();
        });

        // Sıfırlama butonları
        els.resetFiltersBtn.addEventListener('click', resetFilters);
        els.footerResetBtn.addEventListener('click', resetFilters);
        els.emptyResetBtn.addEventListener('click', resetFilters);

        // Liste içinden üniversite/bölüme tıklayınca hızlı filtrele
        els.winnersContainer.addEventListener('click', (e) => {
            const uniBtn = e.target.closest('[data-quick-uni]');
            if (uniBtn) {
                const uni = uniBtn.getAttribute('data-quick-uni');
                if (state.selectedUnis.size === 1 && state.selectedUnis.has(uni)) {
                    state.selectedUnis.clear();
                } else {
                    state.selectedUnis = new Set([uni]);
                }
                renderList();
                return;
            }
            const deptBtn = e.target.closest('[data-quick-dept]');
            if (deptBtn) {
                const dept = deptBtn.getAttribute('data-quick-dept');
                if (state.selectedDepts.size === 1 && state.selectedDepts.has(dept)) {
                    state.selectedDepts.clear();
                } else {
                    state.selectedDepts = new Set([dept]);
                }
                renderList();
            }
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
