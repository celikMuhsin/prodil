/**
 * PRODİL YDS & YÖKDİL Başarı Arşivi Modülü
 * Veri kaynağı: data/yds_basarilarimiz.js (window.PRODIL_YDS_BASARILAR)
 */
(function () {
    'use strict';

    const SCORE_BANDS = [
        { id: '80+', label: '80 ve Üzeri', test: (s) => s >= 80 },
        { id: '70-79', label: '70 – 79,75', test: (s) => s >= 70 && s < 80 },
        { id: '60-69', label: '60 – 69,75', test: (s) => s >= 60 && s < 70 },
        { id: '50-59', label: '50 – 59,75', test: (s) => s >= 50 && s < 60 },
    ];

    const state = {
        allData: [],
        selectedExams: new Set(),
        selectedBands: new Set(),
        openDropdown: null,
    };

    const escapeHtml = (str) =>
        String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');

    const formatScore = (num) => {
        const fixed = Number(num).toFixed(2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1');
        return fixed.replace('.', ',');
    };

    const getBandId = (score) => {
        const b = SCORE_BANDS.find((x) => x.test(score));
        return b ? b.id : '50-59';
    };

    const els = {};

    function cacheDom() {
        els.preloader = document.getElementById('preloader');
        els.statTotal = document.getElementById('stat-yds-total');
        els.statTop = document.getElementById('stat-yds-top');

        els.activeFilterBar = document.getElementById('active-filter-bar');
        els.activeFilterText = document.getElementById('active-filter-text');
        els.resetFiltersBtn = document.getElementById('reset-filters-btn');
        els.footerResetBtn = document.getElementById('footer-reset-btn');
        els.emptyResetBtn = document.getElementById('empty-reset-btn');

        els.container = document.getElementById('yds-container');
        els.listFooterTotal = document.getElementById('list-footer-total');
        els.footerTotalText = document.getElementById('footer-total-text');
        els.emptyState = document.getElementById('empty-state');

        els.btnFilterExam = document.getElementById('btn-filter-exam');
        els.badgeFilterExam = document.getElementById('badge-filter-exam');
        els.dropdownExam = document.getElementById('dropdown-exam');
        els.examClearAll = document.getElementById('exam-clear-all');
        els.examCheckboxList = document.getElementById('exam-checkbox-list');
        els.examDropdownTotal = document.getElementById('exam-dropdown-total');
        els.examDropdownClose = document.getElementById('exam-dropdown-close');

        els.btnFilterBand = document.getElementById('btn-filter-band');
        els.badgeFilterBand = document.getElementById('badge-filter-band');
        els.dropdownBand = document.getElementById('dropdown-band');
        els.bandClearAll = document.getElementById('band-clear-all');
        els.bandCheckboxList = document.getElementById('band-checkbox-list');
        els.bandDropdownTotal = document.getElementById('band-dropdown-total');
        els.bandDropdownClose = document.getElementById('band-dropdown-close');
    }

    function getFilteredData() {
        return state.allData
            .filter((item) => {
                if (state.selectedExams.size > 0 && !state.selectedExams.has(item.exam)) return false;
                if (state.selectedBands.size > 0 && !state.selectedBands.has(getBandId(item.score))) return false;
                return true;
            })
            .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, 'tr-TR'));
    }

    function renderHeroStats() {
        els.statTotal.textContent = state.allData.length;
        const maxScore = state.allData.reduce((m, r) => Math.max(m, r.score), 0);
        els.statTop.textContent = maxScore > 0 ? formatScore(maxScore) : '—';
    }

    function renderExamDropdown() {
        const base =
            state.selectedBands.size > 0
                ? state.allData.filter((i) => state.selectedBands.has(getBandId(i.score)))
                : state.allData;

        const exams = ['YDS', 'YÖKDİL'];
        els.examCheckboxList.innerHTML = exams
            .map((ex) => {
                const count = base.filter((i) => i.exam === ex).length;
                const checked = state.selectedExams.has(ex);
                return `
                    <label class="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg hover:bg-blue-50/60 cursor-pointer select-none">
                        <span class="flex items-center gap-2">
                            <input type="checkbox" value="${ex}" ${checked ? 'checked' : ''}
                                class="exam-checkbox w-4 h-4 rounded text-primary-900 accent-[#003366] cursor-pointer">
                            <span class="text-xs font-semibold text-gray-800">${ex}</span>
                        </span>
                        <span class="text-[11px] font-bold text-gray-400 tabular-nums">${count}</span>
                    </label>
                `;
            })
            .join('');

        els.examDropdownTotal.textContent = `Toplam ${getFilteredData().length} kayıt`;
    }

    function renderBandDropdown() {
        const base =
            state.selectedExams.size > 0
                ? state.allData.filter((i) => state.selectedExams.has(i.exam))
                : state.allData;

        els.bandCheckboxList.innerHTML = SCORE_BANDS.map((b) => {
            const count = base.filter((i) => b.test(i.score)).length;
            const checked = state.selectedBands.has(b.id);
            return `
                <label class="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg hover:bg-blue-50/60 cursor-pointer select-none">
                    <span class="flex items-center gap-2">
                        <input type="checkbox" value="${b.id}" ${checked ? 'checked' : ''}
                            class="band-checkbox w-4 h-4 rounded text-primary-900 accent-[#003366] cursor-pointer">
                        <span class="text-xs font-semibold text-gray-800">${b.label}</span>
                    </span>
                    <span class="text-[11px] font-bold text-gray-400 tabular-nums">${count}</span>
                </label>
            `;
        }).join('');

        els.bandDropdownTotal.textContent = `Toplam ${getFilteredData().length} kayıt`;
    }

    function updateFilterBadges() {
        const eCount = state.selectedExams.size;
        els.badgeFilterExam.classList.toggle('hidden', eCount === 0);
        els.badgeFilterExam.textContent = eCount;
        els.btnFilterExam.classList.toggle('border-primary-900', eCount > 0);
        els.btnFilterExam.classList.toggle('text-primary-900', eCount > 0);
        els.btnFilterExam.classList.toggle('bg-blue-50', eCount > 0);

        const bCount = state.selectedBands.size;
        els.badgeFilterBand.classList.toggle('hidden', bCount === 0);
        els.badgeFilterBand.textContent = bCount;
        els.btnFilterBand.classList.toggle('border-accent-500', bCount > 0);
        els.btnFilterBand.classList.toggle('text-accent-500', bCount > 0);
        els.btnFilterBand.classList.toggle('bg-red-50', bCount > 0);
    }

    function renderList() {
        const items = getFilteredData();
        const hasFilter = state.selectedExams.size > 0 || state.selectedBands.size > 0;

        updateFilterBadges();
        els.activeFilterBar.classList.toggle('hidden', !hasFilter);
        els.footerResetBtn.classList.toggle('hidden', !hasFilter);

        if (hasFilter) {
            const parts = [];
            if (state.selectedExams.size > 0) parts.push(Array.from(state.selectedExams).join(', '));
            if (state.selectedBands.size > 0) {
                const labels = SCORE_BANDS.filter((b) => state.selectedBands.has(b.id)).map((b) => b.label);
                parts.push(labels.join(', '));
            }
            els.activeFilterText.innerHTML = `<i class="fa-solid fa-filter text-xs text-primary-700 mr-1.5"></i>${escapeHtml(parts.join(' • '))} <span class="text-gray-400 font-normal ml-1">(${items.length} kayıt)</span>`;
        }

        els.footerTotalText.innerHTML = `
            <i class="fa-solid fa-award text-primary-700 mr-2"></i>
            Toplam: <span class="text-accent-500">${items.length}</span> Başarı Kaydı
        `;

        if (items.length === 0) {
            els.container.innerHTML = '';
            els.listFooterTotal.classList.add('hidden');
            els.emptyState.classList.remove('hidden');
        } else {
            els.listFooterTotal.classList.remove('hidden');
            els.emptyState.classList.add('hidden');

            els.container.innerHTML = items
                .map((item, idx) => {
                    const examBadge =
                        item.exam === 'YÖKDİL'
                            ? 'bg-indigo-50 text-indigo-700 border border-indigo-200/70'
                            : 'bg-blue-50 text-primary-900 border border-blue-200/70';

                    const scoreColor =
                        item.score >= 80
                            ? 'text-accent-500'
                            : item.score >= 70
                            ? 'text-primary-900'
                            : 'text-slate-700';

                    return `
                        <div class="grid grid-cols-12 items-center gap-2 md:gap-4 px-4 sm:px-5 py-3 hover:bg-blue-50/40 transition-colors">
                            <div class="col-span-6 flex items-center gap-3 min-w-0">
                                <span class="text-xs font-semibold text-gray-300 w-6 shrink-0 tabular-nums">${idx + 1}</span>
                                <span class="font-bold text-gray-900 text-sm sm:text-[15px] truncate" title="${escapeHtml(item.name)}">
                                    ${escapeHtml(item.name)}
                                </span>
                            </div>
                            <div class="col-span-3">
                                <span class="inline-flex items-center px-2.5 py-0.5 rounded-lg text-[11px] font-bold ${examBadge}">
                                    ${escapeHtml(item.exam)}
                                </span>
                            </div>
                            <div class="col-span-3 text-right">
                                <span class="text-sm sm:text-base font-black tabular-nums ${scoreColor}">
                                    ${formatScore(item.score)}
                                </span>
                            </div>
                        </div>
                    `;
                })
                .join('');
        }

        if (state.openDropdown === 'exam') renderExamDropdown();
        if (state.openDropdown === 'band') renderBandDropdown();
    }

    function toggleDropdown(which) {
        if (state.openDropdown === which) {
            closeDropdowns();
            return;
        }
        closeDropdowns();
        state.openDropdown = which;
        if (which === 'exam') {
            renderExamDropdown();
            els.dropdownExam.classList.remove('hidden');
            els.btnFilterExam.setAttribute('aria-expanded', 'true');
        } else if (which === 'band') {
            renderBandDropdown();
            els.dropdownBand.classList.remove('hidden');
            els.btnFilterBand.setAttribute('aria-expanded', 'true');
        }
    }

    function closeDropdowns() {
        state.openDropdown = null;
        els.dropdownExam.classList.add('hidden');
        els.dropdownBand.classList.add('hidden');
        els.btnFilterExam.setAttribute('aria-expanded', 'false');
        els.btnFilterBand.setAttribute('aria-expanded', 'false');
    }

    function resetFilters() {
        state.selectedExams.clear();
        state.selectedBands.clear();
        renderList();
    }

    function bindEvents() {
        els.btnFilterExam.addEventListener('click', (e) => {
            e.stopPropagation();
            toggleDropdown('exam');
        });
        els.btnFilterBand.addEventListener('click', (e) => {
            e.stopPropagation();
            toggleDropdown('band');
        });

        els.dropdownExam.addEventListener('click', (e) => e.stopPropagation());
        els.dropdownBand.addEventListener('click', (e) => e.stopPropagation());

        els.examDropdownClose.addEventListener('click', closeDropdowns);
        els.bandDropdownClose.addEventListener('click', closeDropdowns);
        document.addEventListener('click', closeDropdowns);
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') closeDropdowns();
        });

        els.examCheckboxList.addEventListener('change', (e) => {
            if (!e.target.classList.contains('exam-checkbox')) return;
            if (e.target.checked) state.selectedExams.add(e.target.value);
            else state.selectedExams.delete(e.target.value);
            renderList();
        });
        els.examClearAll.addEventListener('click', () => {
            state.selectedExams.clear();
            renderList();
        });

        els.bandCheckboxList.addEventListener('change', (e) => {
            if (!e.target.classList.contains('band-checkbox')) return;
            if (e.target.checked) state.selectedBands.add(e.target.value);
            else state.selectedBands.delete(e.target.value);
            renderList();
        });
        els.bandClearAll.addEventListener('click', () => {
            state.selectedBands.clear();
            renderList();
        });

        els.resetFiltersBtn.addEventListener('click', resetFilters);
        els.footerResetBtn.addEventListener('click', resetFilters);
        els.emptyResetBtn.addEventListener('click', resetFilters);
    }

    function init() {
        cacheDom();
        state.allData = Array.isArray(window.PRODIL_YDS_BASARILAR) ? window.PRODIL_YDS_BASARILAR : [];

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
