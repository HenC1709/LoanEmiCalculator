(function () {
    'use strict';

    const state = {
        tenureUnit: 'years',
        currencySymbol: '$',
        currencyLocale: 'en-US',
        currentResult: null,
        selectedYearFilter: 'all',
        scenarios: [],
        debounceTimer: null
    };

    const dom = {
        html: document.documentElement,
        mobileMenuBtn: document.getElementById('btn-mobile-menu'),
        siteNav: document.getElementById('site-nav'),
        themeBtn: document.getElementById('btn-theme-toggle'),
        themeLabel: document.getElementById('theme-label'),
        currencySelect: document.getElementById('currency-select'),
        formulaBtn: document.getElementById('btn-formula'),
        footerFormulaBtn: document.getElementById('btn-footer-formula'),
        formulaDialog: document.getElementById('dialogo-formula'),
        closeDialogBtn: document.getElementById('btn-close-dialog'),
        form: document.getElementById('loan-form'),
        presetBtns: Array.from(document.querySelectorAll('.preset-btn')),
        inputPrincipal: document.getElementById('input-principal'),
        rangePrincipal: document.getElementById('range-principal'),
        inputRate: document.getElementById('input-rate'),
        rangeRate: document.getElementById('range-rate'),
        inputTenure: document.getElementById('input-tenure'),
        rangeTenure: document.getElementById('range-tenure'),
        tenureUnitSuffix: document.getElementById('tenure-unit-suffix'),
        tenureEquivalent: document.getElementById('tenure-equivalent'),
        unitYearsBtn: document.getElementById('unit-years'),
        unitMonthsBtn: document.getElementById('unit-months'),
        tenureMinusBtn: document.getElementById('tenure-minus'),
        tenurePlusBtn: document.getElementById('tenure-plus'),
        selectStartMonth: document.getElementById('select-start-month'),
        inputStartYear: document.getElementById('input-start-year'),
        inputExtraMonthly: document.getElementById('input-extra-monthly'),
        inputExtraYearly: document.getElementById('input-extra-yearly'),
        inputOneTimeAmount: document.getElementById('input-onetime-amount'),
        inputOneTimeMonth: document.getElementById('input-onetime-month'),
        clearPrepayBtn: document.getElementById('btn-clear-prepay'),
        resetBtn: document.getElementById('btn-reset'),
        saveScenarioBtn: document.getElementById('btn-save-scenario'),
        clearScenariosBtn: document.getElementById('btn-clear-scenarios'),
        exportCsvBtn: document.getElementById('btn-export-csv'),
        errorSummary: document.getElementById('error-summary'),
        errorSummaryList: document.getElementById('error-summary-list'),
        calcLoadingBadge: document.getElementById('calc-loading-badge'),
        resMonthlyEmi: document.getElementById('res-monthly-emi'),
        resEmiSubnote: document.getElementById('res-emi-subnote'),
        resPrincipal: document.getElementById('res-principal'),
        resTotalInterest: document.getElementById('res-total-interest'),
        resTotalPayment: document.getElementById('res-total-payment'),
        resPrincipalPct: document.getElementById('res-principal-pct'),
        resInterestPct: document.getElementById('res-interest-pct'),
        svgBarPrincipal: document.getElementById('svg-bar-principal'),
        svgBarInterest: document.getElementById('svg-bar-interest'),
        yearlyChartSvg: document.getElementById('yearly-chart-svg'),
        chartCaption: document.getElementById('chart-caption'),
        prepaymentCallout: document.getElementById('prepayment-callout'),
        savingsDetailText: document.getElementById('savings-detail-text'),
        prepInterestSaved: document.getElementById('prep-interest-saved'),
        prepMonthsSaved: document.getElementById('prep-months-saved'),
        tabYearly: document.getElementById('tab-yearly'),
        tabMonthly: document.getElementById('tab-monthly'),
        panelYearly: document.getElementById('panel-yearly'),
        panelMonthly: document.getElementById('panel-monthly'),
        yearFilterWrap: document.getElementById('year-filter-wrap'),
        selectYearFilter: document.getElementById('select-year-filter'),
        tbodyYearly: document.getElementById('tbody-yearly'),
        tbodyMonthly: document.getElementById('tbody-monthly'),
        scheduleLoading: document.getElementById('schedule-loading'),
        scheduleError: document.getElementById('schedule-error'),
        scheduleErrorMsg: document.getElementById('schedule-error-msg'),
        scheduleEmpty: document.getElementById('schedule-empty'),
        scenariosEmpty: document.getElementById('scenarios-empty'),
        scenariosGrid: document.getElementById('scenarios-grid'),
        navScenarioCount: document.getElementById('nav-scenario-count'),
        livePolite: document.getElementById('live-polite')
    };

    function announce(message) {
        if (!dom.livePolite) return;
        dom.livePolite.textContent = '';
        requestAnimationFrame(function () {
            dom.livePolite.textContent = message;
        });
    }

    function formatMoney(value) {
        const num = Number(value || 0);
        return state.currencySymbol + num.toLocaleString(state.currencyLocale, {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    }

    function formatDuration(months) {
        const total = Number(months || 0);
        if (total <= 0) return '0 meses';
        const yrs = Math.floor(total / 12);
        const rem = total % 12;
        if (yrs === 0) return rem === 1 ? '1 mes' : rem + ' meses';
        const yrText = yrs === 1 ? '1 año' : yrs + ' años';
        if (rem === 0) return yrText;
        return yrText + ' y ' + (rem === 1 ? '1 mes' : rem + ' meses');
    }

    function getTenureMonths() {
        const raw = Number(dom.inputTenure.value);
        if (!Number.isFinite(raw)) return NaN;
        return state.tenureUnit === 'years' ? Math.round(raw * 12) : Math.round(raw);
    }

    function updateTenureHelper() {
        const months = getTenureMonths();
        if (!Number.isFinite(months) || months < 1) {
            dom.tenureEquivalent.textContent = 'Ingresa un plazo válido entre 1 y 480 meses.';
            return;
        }
        if (state.tenureUnit === 'years') {
            dom.tenureEquivalent.innerHTML = 'Equivale a <strong>' + months + ' cuotas mensuales</strong> (máximo 40 años / 480 meses).';
        } else {
            const yearsApprox = (months / 12).toFixed(1).replace(/\.0$/, '');
            dom.tenureEquivalent.innerHTML = 'Equivale a <strong>' + yearsApprox + ' años</strong> (máximo 480 meses).';
        }
    }

    function syncThemeUi() {
        const current = dom.html.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
        const isDark = current === 'dark';
        dom.themeBtn.setAttribute('aria-pressed', String(isDark));
        dom.themeLabel.textContent = isDark ? 'Modo claro' : 'Modo oscuro';
    }

    function toggleTheme() {
        const next = dom.html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        dom.html.setAttribute('data-theme', next);
        try {
            localStorage.setItem('cuotaclara-theme', next);
        } catch (e) { }
        syncThemeUi();
        announce(next === 'dark' ? 'Modo oscuro activado.' : 'Modo claro activado.');
    }

    function setFieldError(inputEl, errorElId, message) {
        const errorEl = document.getElementById(errorElId);
        if (!inputEl || !errorEl) return;
        if (message) {
            inputEl.setAttribute('aria-invalid', 'true');
            errorEl.textContent = '⚠ ' + message;
            errorEl.hidden = false;
        } else {
            inputEl.removeAttribute('aria-invalid');
            errorEl.textContent = '';
            errorEl.hidden = true;
        }
    }

    function clearAllErrors() {
        const pairs = [
            [dom.inputPrincipal, 'err-principal'],
            [dom.inputRate, 'err-rate'],
            [dom.inputTenure, 'err-tenure'],
            [dom.inputStartYear, 'err-start-year'],
            [dom.inputExtraMonthly, 'err-extra-monthly'],
            [dom.inputExtraYearly, 'err-extra-yearly'],
            [dom.inputOneTimeAmount, 'err-onetime-amount'],
            [dom.inputOneTimeMonth, 'err-onetime-month']
        ];
        pairs.forEach(function (pair) {
            setFieldError(pair[0], pair[1], '');
        });
        dom.errorSummary.hidden = true;
        dom.errorSummaryList.innerHTML = '';
        dom.scheduleError.hidden = true;
    }

    function collectAndValidate(focusOnError) {
        clearAllErrors();
        const messages = [];
        let firstInvalid = null;

        function fail(inputEl, errId, text) {
            setFieldError(inputEl, errId, text);
            messages.push(text);
            if (!firstInvalid) firstInvalid = inputEl;
        }

        const principal = Number(dom.inputPrincipal.value);
        if (dom.inputPrincipal.value.trim() === '' || !Number.isFinite(principal) || principal < 100 || principal > 100000000) {
            fail(dom.inputPrincipal, 'err-principal', 'Ingresa un capital entre 100 y 100,000,000.');
        }

        const rate = Number(dom.inputRate.value);
        if (dom.inputRate.value.trim() === '' || !Number.isFinite(rate) || rate < 0 || rate > 60) {
            fail(dom.inputRate, 'err-rate', 'La tasa anual debe estar entre 0% y 60%.');
        }

        const tenureMonths = getTenureMonths();
        if (dom.inputTenure.value.trim() === '' || !Number.isFinite(tenureMonths) || tenureMonths < 1 || tenureMonths > 480) {
            fail(dom.inputTenure, 'err-tenure', 'El plazo debe estar entre 1 y 480 meses (hasta 40 años).');
        }

        const startYear = Number(dom.inputStartYear.value);
        if (!Number.isInteger(startYear) || startYear < 2000 || startYear > 2100) {
            fail(dom.inputStartYear, 'err-start-year', 'El año de inicio debe estar entre 2000 y 2100.');
        }

        const extraMonthly = Number(dom.inputExtraMonthly.value || 0);
        if (!Number.isFinite(extraMonthly) || extraMonthly < 0 || (Number.isFinite(principal) && extraMonthly > principal)) {
            fail(dom.inputExtraMonthly, 'err-extra-monthly', 'El abono mensual extra debe estar entre 0 y el capital del préstamo.');
        }

        const extraYearly = Number(dom.inputExtraYearly.value || 0);
        if (!Number.isFinite(extraYearly) || extraYearly < 0 || (Number.isFinite(principal) && extraYearly > principal)) {
            fail(dom.inputExtraYearly, 'err-extra-yearly', 'El abono anual extra debe estar entre 0 y el capital del préstamo.');
        }

        const oneTimeAmount = Number(dom.inputOneTimeAmount.value || 0);
        if (!Number.isFinite(oneTimeAmount) || oneTimeAmount < 0 || (Number.isFinite(principal) && oneTimeAmount > principal)) {
            fail(dom.inputOneTimeAmount, 'err-onetime-amount', 'El abono único debe estar entre 0 y el capital del préstamo.');
        }

        const oneTimeMonth = Number(dom.inputOneTimeMonth.value || 1);
        if (oneTimeAmount > 0 && (!Number.isInteger(oneTimeMonth) || oneTimeMonth < 1 || (Number.isFinite(tenureMonths) && oneTimeMonth > tenureMonths))) {
            fail(dom.inputOneTimeMonth, 'err-onetime-month', 'El mes del abono único debe estar entre 1 y el plazo total en meses.');
        }

        if (messages.length > 0) {
            dom.errorSummaryList.innerHTML = messages.map(function (m) {
                return '<li>' + m + '</li>';
            }).join('');
            dom.errorSummary.hidden = false;
            dom.scheduleErrorMsg.textContent = messages[0];
            dom.scheduleError.hidden = false;
            if (focusOnError && firstInvalid) {
                firstInvalid.focus();
            }
            return null;
        }

        const strategyEl = document.querySelector('input[name="strategy"]:checked');
        return {
            principal: principal,
            annualInterestRate: rate,
            tenureMonths: tenureMonths,
            startYear: startYear,
            startMonth: Number(dom.selectStartMonth.value),
            extraMonthlyPayment: extraMonthly,
            extraYearlyPayment: extraYearly,
            oneTimePayment: oneTimeAmount,
            oneTimePaymentMonth: Number.isInteger(oneTimeMonth) && oneTimeMonth >= 1 ? oneTimeMonth : 1,
            strategy: strategyEl ? strategyEl.value : 'ReduceTenure'
        };
    }

    function renderYearlyChart(yearlyRows, totalPrincipal) {
        const svg = dom.yearlyChartSvg;
        if (!svg || !yearlyRows || yearlyRows.length === 0) return;

        const width = 640;
        const height = 230;
        const padLeft = 52;
        const padRight = 18;
        const padTop = 18;
        const padBottom = 34;
        const plotW = width - padLeft - padRight;
        const plotH = height - padTop - padBottom;

        const maxAnnualOutflow = Math.max.apply(null, yearlyRows.map(function (r) {
            return Number(r.totalPaid) || 1;
        }));
        const maxBalance = Math.max(Number(totalPrincipal) || 1, 1);

        const count = yearlyRows.length;
        const slotW = plotW / count;
        const barW = Math.max(4, Math.min(26, slotW * 0.62));

        const parts = [];

        [0, 0.5, 1].forEach(function (ratio) {
            const y = padTop + plotH - ratio * plotH;
            const labelPct = Math.round(ratio * 100) + '%';
            parts.push('<line x1="' + padLeft + '" y1="' + y.toFixed(1) + '" x2="' + (width - padRight) + '" y2="' + y.toFixed(1) + '" stroke="var(--border-hairline)" stroke-width="1" />');
            parts.push('<text x="' + (padLeft - 8) + '" y="' + (y + 4).toFixed(1) + '" text-anchor="end" font-size="11" fill="var(--text-secondary)">' + labelPct + '</text>');
        });

        const balancePoints = [];
        const labelEvery = count <= 10 ? 1 : (count <= 22 ? 2 : 5);

        yearlyRows.forEach(function (row, idx) {
            const centerX = padLeft + idx * slotW + slotW / 2;
            const barX = centerX - barW / 2;

            const principalTotal = Number(row.principalPaid) + Number(row.extraPaid);
            const interestTotal = Number(row.interestPaid);

            const pH = (principalTotal / maxAnnualOutflow) * (plotH * 0.88);
            const iH = (interestTotal / maxAnnualOutflow) * (plotH * 0.88);

            const pY = padTop + plotH - pH;
            const iY = pY - iH;

            parts.push('<rect x="' + barX.toFixed(1) + '" y="' + pY.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + Math.max(0, pH).toFixed(1) + '" fill="var(--brand-primary)" />');
            if (iH > 0.4) {
                parts.push('<rect x="' + barX.toFixed(1) + '" y="' + iY.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + iH.toFixed(1) + '" fill="url(#patron-interes)" stroke="var(--interest-color)" stroke-width="0.6" />');
            }

            const balY = padTop + plotH - (Number(row.closingBalance) / maxBalance) * plotH;
            balancePoints.push(centerX.toFixed(1) + ',' + balY.toFixed(1));

            if (idx === 0 || idx === count - 1 || (row.yearNumber % labelEvery === 0)) {
                parts.push('<text x="' + centerX.toFixed(1) + '" y="' + (height - 10) + '" text-anchor="middle" font-size="11" fill="var(--text-secondary)">A' + row.yearNumber + '</text>');
            }
        });

        if (balancePoints.length > 1) {
            parts.push('<polyline fill="none" stroke="var(--text-primary)" stroke-width="2.4" points="' + balancePoints.join(' ') + '" />');
        }
        balancePoints.forEach(function (pt) {
            const coords = pt.split(',');
            parts.push('<circle cx="' + coords[0] + '" cy="' + coords[1] + '" r="3" fill="var(--bg-surface)" stroke="var(--text-primary)" stroke-width="2" />');
        });

        svg.innerHTML = '<title id="chart-title-svg">Gráfico anual de capital pagado, interés pagado y saldo restante</title>' + parts.join('');
    }

    function populateYearFilter(yearlyRows) {
        const previous = state.selectedYearFilter;
        const options = ['<option value="all">Todos los años (' + yearlyRows.length + ')</option>'];
        yearlyRows.forEach(function (yr) {
            options.push('<option value="' + yr.yearNumber + '">Año ' + yr.yearNumber + ' (' + yr.calendarYear + ')</option>');
        });
        dom.selectYearFilter.innerHTML = options.join('');

        const stillExists = previous === 'all' || yearlyRows.some(function (y) { return String(y.yearNumber) === String(previous); });
        state.selectedYearFilter = stillExists ? previous : 'all';
        dom.selectYearFilter.value = state.selectedYearFilter;
    }

    function renderTables(result) {
        dom.tbodyYearly.innerHTML = result.yearlySchedule.map(function (row) {
            return '<tr>' +
                '<td><strong>Año ' + row.yearNumber + '</strong> <span class="muted-cell">(' + row.calendarYear + ')</span></td>' +
                '<td class="num tabular">' + formatMoney(row.openingBalance) + '</td>' +
                '<td class="num tabular">' + formatMoney(row.principalPaid) + '</td>' +
                '<td class="num tabular">' + formatMoney(row.extraPaid) + '</td>' +
                '<td class="num tabular interest-cell">' + formatMoney(row.interestPaid) + '</td>' +
                '<td class="num tabular">' + formatMoney(row.totalPaid) + '</td>' +
                '<td class="num tabular">' + formatMoney(row.closingBalance) + '</td>' +
                '<td class="num tabular">' + Number(row.paidOffPercent).toFixed(1) + '%</td>' +
                '</tr>';
        }).join('');

        const filteredMonthly = state.selectedYearFilter === 'all'
            ? result.monthlySchedule
            : result.monthlySchedule.filter(function (m) {
                return String(m.yearNumber) === String(state.selectedYearFilter);
            });

        if (filteredMonthly.length === 0) {
            dom.scheduleEmpty.hidden = false;
            dom.tbodyMonthly.innerHTML = '';
        } else {
            dom.scheduleEmpty.hidden = true;
            dom.tbodyMonthly.innerHTML = filteredMonthly.map(function (row) {
                return '<tr>' +
                    '<td class="tabular">' + row.monthNumber + '</td>' +
                    '<td>' + row.periodLabel + '</td>' +
                    '<td class="num tabular">' + formatMoney(row.openingBalance) + '</td>' +
                    '<td class="num tabular">' + formatMoney(row.scheduledPayment) + '</td>' +
                    '<td class="num tabular">' + formatMoney(row.principalPortion) + '</td>' +
                    '<td class="num tabular interest-cell">' + formatMoney(row.interestPortion) + '</td>' +
                    '<td class="num tabular">' + formatMoney(row.extraPayment) + '</td>' +
                    '<td class="num tabular">' + formatMoney(row.closingBalance) + '</td>' +
                    '</tr>';
            }).join('');
        }
    }

    function renderResult(result) {
        state.currentResult = result;

        const displayedEmi = result.strategy === 'ReduceEmi' && result.totalExtraPaid > 0
            ? result.finalMonthlyEmi
            : result.baseMonthlyEmi;

        dom.resMonthlyEmi.textContent = formatMoney(displayedEmi);

        const monthlyRatePct = (Number(result.annualInterestRate) / 12).toFixed(3);
        let subnote = 'Tasa mensual efectiva: <strong class="tabular">' + monthlyRatePct + '%</strong> · Última cuota en <strong>' + result.payoffLabelEffective + '</strong>';
        if (result.strategy === 'ReduceEmi' && result.totalExtraPaid > 0 && result.finalMonthlyEmi !== result.baseMonthlyEmi) {
            subnote = 'Cuota inicial: <strong class="tabular">' + formatMoney(result.baseMonthlyEmi) + '</strong> → Recalculada a <strong class="tabular">' + formatMoney(result.finalMonthlyEmi) + '</strong> · Cierre en <strong>' + result.payoffLabelEffective + '</strong>';
        }
        dom.resEmiSubnote.innerHTML = subnote;

        dom.resPrincipal.textContent = formatMoney(result.principalAmount);
        dom.resTotalInterest.textContent = formatMoney(result.totalInterestEffective);
        dom.resTotalPayment.textContent = formatMoney(result.totalPaymentEffective);

        const pPct = Number(result.principalSharePercent);
        const iPct = Number(result.interestSharePercent);
        dom.resPrincipalPct.textContent = pPct.toFixed(1) + '%';
        dom.resInterestPct.textContent = iPct.toFixed(1) + '%';

        const pWidth = Math.round((pPct / 100) * 600);
        const iWidth = Math.max(0, 600 - pWidth);
        dom.svgBarPrincipal.setAttribute('width', String(pWidth));
        dom.svgBarInterest.setAttribute('x', String(pWidth));
        dom.svgBarInterest.setAttribute('width', String(iWidth));

        dom.chartCaption.textContent = formatDuration(result.effectiveMonths);
        renderYearlyChart(result.yearlySchedule, result.principalAmount);

        dom.prepInterestSaved.textContent = formatMoney(result.interestSaved);
        dom.prepMonthsSaved.textContent = formatDuration(result.monthsSaved);

        if (result.totalExtraPaid > 0) {
            dom.prepaymentCallout.hidden = false;
            if (result.strategy === 'ReduceTenure') {
                dom.savingsDetailText.textContent =
                    'Al abonar ' + formatMoney(result.totalExtraPaid) + ' extra a capital, ahorras ' +
                    formatMoney(result.interestSaved) + ' en intereses y liquidas el préstamo ' +
                    formatDuration(result.monthsSaved) + ' antes (de ' + result.payoffLabelBaseline + ' a ' + result.payoffLabelEffective + ').';
            } else {
                dom.savingsDetailText.textContent =
                    'Al abonar ' + formatMoney(result.totalExtraPaid) + ' extra a capital, ahorras ' +
                    formatMoney(result.interestSaved) + ' en intereses y tu cuota mensual baja de ' +
                    formatMoney(result.baseMonthlyEmi) + ' a ' + formatMoney(result.finalMonthlyEmi) + '.';
            }
        } else {
            dom.prepaymentCallout.hidden = true;
            dom.savingsDetailText.textContent = '';
        }

        populateYearFilter(result.yearlySchedule);
        renderTables(result);
    }

    async function requestCalculation(focusOnError) {
        const payload = collectAndValidate(focusOnError);
        if (!payload) return;

        dom.calcLoadingBadge.hidden = false;
        dom.scheduleLoading.hidden = false;

        try {
            const response = await fetch('/api/loan/calculate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (!response.ok) {
                const problem = await response.json().catch(function () { return null; });
                const serverMsg = problem && problem.title
                    ? problem.title
                    : 'No fue posible calcular el préstamo en este momento.';
                dom.scheduleErrorMsg.textContent = serverMsg;
                dom.scheduleError.hidden = false;
                return;
            }

            const result = await response.json();
            renderResult(result);
        } catch (err) {
            dom.scheduleErrorMsg.textContent = 'Se perdió la conexión con el servidor local de cálculo. Intenta nuevamente.';
            dom.scheduleError.hidden = false;
        } finally {
            dom.calcLoadingBadge.hidden = true;
            dom.scheduleLoading.hidden = true;
        }
    }

    function scheduleLiveCalculation() {
        clearTimeout(state.debounceTimer);
        state.debounceTimer = setTimeout(function () {
            requestCalculation(false);
        }, 160);
    }

    function switchTab(targetTab) {
        const isYearly = targetTab === 'yearly';
        dom.tabYearly.setAttribute('aria-selected', String(isYearly));
        dom.tabYearly.setAttribute('tabindex', isYearly ? '0' : '-1');
        dom.tabMonthly.setAttribute('aria-selected', String(!isYearly));
        dom.tabMonthly.setAttribute('tabindex', !isYearly ? '0' : '-1');

        dom.panelYearly.hidden = !isYearly;
        dom.panelMonthly.hidden = isYearly;
        dom.yearFilterWrap.hidden = isYearly;
    }

    function renderScenarios() {
        dom.navScenarioCount.textContent = String(state.scenarios.length);
        if (state.scenarios.length === 0) {
            dom.scenariosEmpty.hidden = false;
            dom.scenariosGrid.hidden = true;
            dom.clearScenariosBtn.hidden = true;
            dom.scenariosGrid.innerHTML = '';
            return;
        }

        dom.scenariosEmpty.hidden = true;
        dom.scenariosGrid.hidden = false;
        dom.clearScenariosBtn.hidden = false;

        dom.scenariosGrid.innerHTML = state.scenarios.map(function (sc, idx) {
            return '<article class="scenario-card">' +
                '<div class="scenario-card-head">' +
                '<h3>Escenario ' + (idx + 1) + '</h3>' +
                '<span class="muted-cell tabular">' + sc.rate + '% · ' + formatDuration(sc.effectiveMonths) + '</span>' +
                '</div>' +
                '<p class="scenario-emi tabular">' + formatMoney(sc.monthlyEmi) + ' <span class="muted-cell">/ mes</span></p>' +
                '<dl class="scenario-dl">' +
                '<dt>Capital</dt><dd class="tabular">' + formatMoney(sc.principal) + '</dd>' +
                '<dt>Interés total</dt><dd class="tabular interest-cell">' + formatMoney(sc.totalInterest) + '</dd>' +
                '<dt>Abonos extra</dt><dd class="tabular">' + formatMoney(sc.totalExtra) + '</dd>' +
                '<dt>Total pagado</dt><dd class="tabular">' + formatMoney(sc.totalPayment) + '</dd>' +
                '</dl>' +
                '<div class="scenario-actions">' +
                '<button type="button" class="btn-outline" data-load-scenario="' + sc.id + '">Cargar valores</button>' +
                '<button type="button" class="btn-subtle" data-remove-scenario="' + sc.id + '" aria-label="Eliminar escenario ' + (idx + 1) + '">Quitar</button>' +
                '</div>' +
                '</article>';
        }).join('');
    }

    function saveCurrentScenario() {
        const payload = collectAndValidate(true);
        if (!payload || !state.currentResult) return;

        const r = state.currentResult;
        const entry = {
            id: String(Date.now()) + '-' + Math.random().toString(36).slice(2, 6),
            request: payload,
            principal: r.principalAmount,
            rate: r.annualInterestRate,
            effectiveMonths: r.effectiveMonths,
            monthlyEmi: r.strategy === 'ReduceEmi' && r.totalExtraPaid > 0 ? r.finalMonthlyEmi : r.baseMonthlyEmi,
            totalInterest: r.totalInterestEffective,
            totalExtra: r.totalExtraPaid,
            totalPayment: r.totalPaymentEffective
        };

        if (state.scenarios.length >= 3) {
            state.scenarios.shift();
        }
        state.scenarios.push(entry);
        renderScenarios();
        announce('Escenario guardado en el comparador.');
        document.getElementById('escenarios').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    function applyScenarioRequest(req) {
        dom.inputPrincipal.value = String(req.principal);
        dom.rangePrincipal.value = String(Math.min(1000000, Math.max(1000, req.principal)));
        dom.inputRate.value = String(req.annualInterestRate);
        dom.rangeRate.value = String(Math.min(35, Math.max(0, req.annualInterestRate)));

        if (req.tenureMonths % 12 === 0) {
            setTenureUnit('years', req.tenureMonths / 12);
        } else {
            setTenureUnit('months', req.tenureMonths);
        }

        dom.selectStartMonth.value = String(req.startMonth);
        dom.inputStartYear.value = String(req.startYear);
        dom.inputExtraMonthly.value = String(req.extraMonthlyPayment);
        dom.inputExtraYearly.value = String(req.extraYearlyPayment);
        dom.inputOneTimeAmount.value = String(req.oneTimePayment);
        dom.inputOneTimeMonth.value = String(req.oneTimePaymentMonth);

        const radio = document.querySelector('input[name="strategy"][value="' + req.strategy + '"]');
        if (radio) radio.checked = true;

        requestCalculation(false);
        document.getElementById('calculadora').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function setTenureUnit(unit, explicitValue) {
        const currentMonths = getTenureMonths();
        state.tenureUnit = unit;
        const isYears = unit === 'years';

        dom.unitYearsBtn.classList.toggle('is-selected', isYears);
        dom.unitYearsBtn.setAttribute('aria-pressed', String(isYears));
        dom.unitMonthsBtn.classList.toggle('is-selected', !isYears);
        dom.unitMonthsBtn.setAttribute('aria-pressed', String(!isYears));

        if (isYears) {
            const yearsVal = explicitValue !== undefined
                ? explicitValue
                : Math.max(1, Math.min(40, Math.round((currentMonths || 12) / 12)));
            dom.inputTenure.min = '1';
            dom.inputTenure.max = '40';
            dom.inputTenure.value = String(yearsVal);
            dom.rangeTenure.min = '1';
            dom.rangeTenure.max = '40';
            dom.rangeTenure.value = String(yearsVal);
            dom.tenureUnitSuffix.textContent = 'años';
        } else {
            const monthsVal = explicitValue !== undefined
                ? explicitValue
                : Math.max(1, Math.min(480, currentMonths || 12));
            dom.inputTenure.min = '1';
            dom.inputTenure.max = '480';
            dom.inputTenure.value = String(monthsVal);
            dom.rangeTenure.min = '1';
            dom.rangeTenure.max = '480';
            dom.rangeTenure.value = String(monthsVal);
            dom.tenureUnitSuffix.textContent = 'meses';
        }
        updateTenureHelper();
    }

    async function exportCsv() {
        const payload = collectAndValidate(true);
        if (!payload) return;

        try {
            const response = await fetch('/api/loan/export-csv', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (!response.ok) {
                announce('No se pudo exportar el archivo CSV.');
                return;
            }

            const blob = await response.blob();
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = 'amortizacion-cuotaclara.csv';
            document.body.appendChild(link);
            link.click();
            link.remove();
            URL.revokeObjectURL(url);
            announce('Archivo CSV descargado.');
        } catch (e) {
            announce('Error de red al descargar el archivo CSV.');
        }
    }

    function bindEvents() {
        dom.themeBtn.addEventListener('click', toggleTheme);

        dom.mobileMenuBtn.addEventListener('click', function () {
            const isOpen = dom.siteNav.classList.toggle('is-open');
            dom.mobileMenuBtn.setAttribute('aria-expanded', String(isOpen));
        });

        dom.siteNav.querySelectorAll('a').forEach(function (link) {
            link.addEventListener('click', function () {
                dom.siteNav.classList.remove('is-open');
                dom.mobileMenuBtn.setAttribute('aria-expanded', 'false');
            });
        });

        dom.currencySelect.addEventListener('change', function () {
            const parts = dom.currencySelect.value.split('|');
            state.currencySymbol = parts[0];
            state.currencyLocale = parts[1] || 'en-US';
            document.querySelectorAll('[data-currency-symbol]').forEach(function (el) {
                el.textContent = state.currencySymbol;
            });
            if (state.currentResult) {
                renderResult(state.currentResult);
                renderScenarios();
            }
        });

        function openFormulaDialog() {
            if (typeof dom.formulaDialog.showModal === 'function') {
                dom.formulaDialog.showModal();
            } else {
                dom.formulaDialog.setAttribute('open', 'open');
            }
            dom.closeDialogBtn.focus();
        }

        dom.formulaBtn.addEventListener('click', openFormulaDialog);
        dom.footerFormulaBtn.addEventListener('click', openFormulaDialog);
        dom.closeDialogBtn.addEventListener('click', function () {
            dom.formulaDialog.close();
        });
        dom.formulaDialog.addEventListener('click', function (e) {
            if (e.target === dom.formulaDialog) {
                dom.formulaDialog.close();
            }
        });

        dom.presetBtns.forEach(function (btn) {
            btn.addEventListener('click', function () {
                dom.presetBtns.forEach(function (b) { b.classList.remove('is-active'); });
                btn.classList.add('is-active');

                const p = Number(btn.dataset.principal);
                const r = Number(btn.dataset.rate);
                const m = Number(btn.dataset.months);

                dom.inputPrincipal.value = String(p);
                dom.rangePrincipal.value = String(Math.min(1000000, Math.max(1000, p)));
                dom.inputRate.value = String(r);
                dom.rangeRate.value = String(Math.min(35, Math.max(0, r)));

                if (m % 12 === 0) {
                    setTenureUnit('years', m / 12);
                } else {
                    setTenureUnit('months', m);
                }

                requestCalculation(false);
            });
        });

        document.querySelectorAll('[data-step-target]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                const input = document.getElementById(btn.dataset.stepTarget);
                const delta = Number(btn.dataset.stepDelta);
                if (!input) return;
                const min = Number(input.min);
                const max = Number(input.max);
                const current = Number(input.value) || 0;
                const next = Math.min(max, Math.max(min, Number((current + delta).toFixed(2))));
                input.value = String(next);
                if (input === dom.inputPrincipal) {
                    dom.rangePrincipal.value = String(Math.min(1000000, Math.max(1000, next)));
                } else if (input === dom.inputRate) {
                    dom.rangeRate.value = String(Math.min(35, Math.max(0, next)));
                }
                scheduleLiveCalculation();
            });
        });

        dom.tenureMinusBtn.addEventListener('click', function () {
            const min = Number(dom.inputTenure.min);
            const next = Math.max(min, (Number(dom.inputTenure.value) || 1) - 1);
            dom.inputTenure.value = String(next);
            dom.rangeTenure.value = String(next);
            updateTenureHelper();
            scheduleLiveCalculation();
        });

        dom.tenurePlusBtn.addEventListener('click', function () {
            const max = Number(dom.inputTenure.max);
            const next = Math.min(max, (Number(dom.inputTenure.value) || 1) + 1);
            dom.inputTenure.value = String(next);
            dom.rangeTenure.value = String(next);
            updateTenureHelper();
            scheduleLiveCalculation();
        });

        dom.unitYearsBtn.addEventListener('click', function () {
            if (state.tenureUnit !== 'years') {
                setTenureUnit('years');
                scheduleLiveCalculation();
            }
        });

        dom.unitMonthsBtn.addEventListener('click', function () {
            if (state.tenureUnit !== 'months') {
                setTenureUnit('months');
                scheduleLiveCalculation();
            }
        });

        dom.rangePrincipal.addEventListener('input', function () {
            dom.inputPrincipal.value = dom.rangePrincipal.value;
            scheduleLiveCalculation();
        });
        dom.inputPrincipal.addEventListener('input', function () {
            const v = Number(dom.inputPrincipal.value);
            if (Number.isFinite(v)) {
                dom.rangePrincipal.value = String(Math.min(1000000, Math.max(1000, v)));
            }
            scheduleLiveCalculation();
        });

        dom.rangeRate.addEventListener('input', function () {
            dom.inputRate.value = dom.rangeRate.value;
            scheduleLiveCalculation();
        });
        dom.inputRate.addEventListener('input', function () {
            const v = Number(dom.inputRate.value);
            if (Number.isFinite(v)) {
                dom.rangeRate.value = String(Math.min(35, Math.max(0, v)));
            }
            scheduleLiveCalculation();
        });

        dom.rangeTenure.addEventListener('input', function () {
            dom.inputTenure.value = dom.rangeTenure.value;
            updateTenureHelper();
            scheduleLiveCalculation();
        });
        dom.inputTenure.addEventListener('input', function () {
            const v = Number(dom.inputTenure.value);
            if (Number.isFinite(v)) {
                dom.rangeTenure.value = String(Math.min(Number(dom.rangeTenure.max), Math.max(1, v)));
            }
            updateTenureHelper();
            scheduleLiveCalculation();
        });

        [
            dom.selectStartMonth,
            dom.inputStartYear,
            dom.inputExtraMonthly,
            dom.inputExtraYearly,
            dom.inputOneTimeAmount,
            dom.inputOneTimeMonth
        ].forEach(function (el) {
            el.addEventListener('input', scheduleLiveCalculation);
            el.addEventListener('change', scheduleLiveCalculation);
        });

        document.querySelectorAll('input[name="strategy"]').forEach(function (radio) {
            radio.addEventListener('change', scheduleLiveCalculation);
        });

        dom.form.addEventListener('submit', function (e) {
            e.preventDefault();
            requestCalculation(true);
        });

        dom.clearPrepayBtn.addEventListener('click', function () {
            dom.inputExtraMonthly.value = '0';
            dom.inputExtraYearly.value = '0';
            dom.inputOneTimeAmount.value = '0';
            dom.inputOneTimeMonth.value = '12';
            requestCalculation(false);
            announce('Abonos extra restablecidos a cero.');
        });

        dom.resetBtn.addEventListener('click', function () {
            dom.presetBtns.forEach(function (b) { b.classList.remove('is-active'); });
            dom.presetBtns[0].classList.add('is-active');
            dom.inputPrincipal.value = '120000';
            dom.rangePrincipal.value = '120000';
            dom.inputRate.value = '8.5';
            dom.rangeRate.value = '8.5';
            setTenureUnit('years', 20);
            dom.selectStartMonth.value = '12';
            dom.inputStartYear.value = '2026';
            dom.inputExtraMonthly.value = '0';
            dom.inputExtraYearly.value = '0';
            dom.inputOneTimeAmount.value = '0';
            dom.inputOneTimeMonth.value = '12';
            const reduceTenureRadio = document.querySelector('input[name="strategy"][value="ReduceTenure"]');
            if (reduceTenureRadio) reduceTenureRadio.checked = true;
            requestCalculation(false);
            announce('Formulario restablecido a los valores iniciales.');
        });

        dom.saveScenarioBtn.addEventListener('click', saveCurrentScenario);
        dom.clearScenariosBtn.addEventListener('click', function () {
            state.scenarios = [];
            renderScenarios();
            announce('Comparador vaciado.');
        });

        dom.scenariosGrid.addEventListener('click', function (e) {
            const loadBtn = e.target.closest('[data-load-scenario]');
            if (loadBtn) {
                const found = state.scenarios.find(function (s) { return s.id === loadBtn.dataset.loadScenario; });
                if (found) applyScenarioRequest(found.request);
                return;
            }
            const removeBtn = e.target.closest('[data-remove-scenario]');
            if (removeBtn) {
                state.scenarios = state.scenarios.filter(function (s) { return s.id !== removeBtn.dataset.removeScenario; });
                renderScenarios();
                announce('Escenario eliminado del comparador.');
            }
        });

        dom.tabYearly.addEventListener('click', function () { switchTab('yearly'); });
        dom.tabMonthly.addEventListener('click', function () { switchTab('monthly'); });

        [dom.tabYearly, dom.tabMonthly].forEach(function (tab) {
            tab.addEventListener('keydown', function (e) {
                if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                    e.preventDefault();
                    const nextIsMonthly = tab === dom.tabYearly;
                    switchTab(nextIsMonthly ? 'monthly' : 'yearly');
                    (nextIsMonthly ? dom.tabMonthly : dom.tabYearly).focus();
                }
            });
        });

        dom.selectYearFilter.addEventListener('change', function () {
            state.selectedYearFilter = dom.selectYearFilter.value;
            if (state.currentResult) {
                renderTables(state.currentResult);
            }
        });

        dom.exportCsvBtn.addEventListener('click', exportCsv);
    }

    function init() {
        syncThemeUi();
        updateTenureHelper();
        bindEvents();

        const seedEl = document.getElementById('initial-calculation-data');
        if (seedEl && seedEl.textContent) {
            try {
                const initialData = JSON.parse(seedEl.textContent);
                renderResult(initialData);
            } catch (e) {
                requestCalculation(false);
            }
        }
    }

    init();
})();
