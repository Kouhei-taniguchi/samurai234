(function () {
  'use strict';

  const CONST = {
    COGS_RATE: 0.35,
    LABOR_RATE: 0.25,
    LABOR_FIXED: 383000,
    RENT: 130000,
    OTHER_EXPENSES: 130000,
    TAX_RATE: 0.30,
    INVESTMENT: 20000,
    LOAN_REPAYMENT: 140000
  };

  const formatter = new Intl.NumberFormat('ja-JP', {
    style: 'decimal',
    maximumFractionDigits: 0
  });

  function formatYen(num) {
    return formatter.format(Math.round(num)) + ' 円';
  }

  function getElements() {
    return {
      sales: document.getElementById('sales'),
      discretionary: document.getElementById('discretionary'),
      calcBtn: document.getElementById('calcBtn'),
      placeholder: document.getElementById('placeholder'),
      resultContent: document.getElementById('resultContent'),
      laborBudget: document.getElementById('laborBudget'),
      laborDetail: document.getElementById('laborDetail'),
      netRemaining: document.getElementById('netRemaining'),
      netRemainingDetail: document.getElementById('netRemainingDetail'),
      breakdownArea: document.getElementById('breakdownArea'),
      breakdownBody: document.getElementById('breakdownBody')
    };
  }

  function formatWithCommas(str) {
    var digits = String(str).replace(/\D/g, '');
    if (digits === '') return '';
    return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  function getCursorPosAfterFormat(formatted, digitsBefore) {
    var count = 0;
    for (var i = 0; i < formatted.length; i++) {
      if (/\d/.test(formatted[i])) count++;
      if (count === digitsBefore) return i + 1;
    }
    return formatted.length;
  }

  function applyCommasToInput(inputEl) {
    var val = inputEl.value;
    var start = inputEl.selectionStart;
    var digitsBefore = (val.substring(0, start).match(/\d/g) || []).length;
    var digitsOnly = val.replace(/\D/g, '');
    var formatted = formatWithCommas(digitsOnly);
    inputEl.value = formatted;
    var newPos = getCursorPosAfterFormat(formatted, digitsBefore);
    inputEl.setSelectionRange(newPos, newPos);
  }

  function parseAmount(inputEl) {
    const raw = inputEl.value.trim();
    return raw === '' ? 0 : Math.max(0, parseFloat(raw.replace(/,/g, ''), 10) || 0);
  }

  function calculate(sales, discretionary) {
    if (sales <= 0 || !Number.isFinite(sales)) {
      return null;
    }
    const discretionaryAmount = Number.isFinite(discretionary) ? Math.max(0, discretionary) : 0;
    const cogs = sales * CONST.COGS_RATE;
    const laborTotal = sales * CONST.LABOR_RATE;
    const laborPartTime = Math.max(0, laborTotal - CONST.LABOR_FIXED);
    const rent = CONST.RENT;
    const other = CONST.OTHER_EXPENSES;
    const profitBeforeTax = sales - cogs - laborTotal - rent - other - discretionaryAmount;
    const tax = Math.max(0, profitBeforeTax * CONST.TAX_RATE);
    const profitAfterTax = profitBeforeTax - tax;
    const netRemaining = profitAfterTax - CONST.INVESTMENT - CONST.LOAN_REPAYMENT;

    return {
      sales,
      cogs,
      laborTotal,
      laborFixed: CONST.LABOR_FIXED,
      laborPartTime,
      rent,
      other,
      profitBeforeTax,
      tax,
      profitAfterTax,
      investment: CONST.INVESTMENT,
      loanRepayment: CONST.LOAN_REPAYMENT,
      discretionary: discretionaryAmount,
      netRemaining
    };
  }

  function renderResult(data) {
    const el = getElements();
    el.placeholder.hidden = true;
    el.resultContent.hidden = false;
    el.laborBudget.textContent = formatYen(data.laborTotal);
    el.laborDetail.textContent =
      '固定 ' + formatYen(data.laborFixed) + ' ＋ アルバイト ' + formatYen(data.laborPartTime);
    el.netRemaining.textContent = formatYen(data.netRemaining);
    el.netRemainingDetail.textContent =
      '税引後利益 ' + formatYen(data.profitAfterTax) + ' − 投資 ' + formatYen(data.investment) + ' − 借入返済 ' + formatYen(data.loanRepayment);

    el.netRemaining.parentElement.classList.toggle('negative', data.netRemaining < 0);
  }

  function renderBreakdown(data) {
    const el = getElements();
    const rows = [
      { label: '売上高', value: data.sales },
      { label: '仕入（35%）', value: -data.cogs },
      { label: '人件費（25%）', value: -data.laborTotal },
      { label: '家賃', value: -data.rent },
      { label: 'その他経費', value: -data.other }
    ];
    if (data.discretionary > 0) {
      rows.push({ label: 'カード決済予算額', value: -data.discretionary });
    }
    rows.push(
      { label: '税引前利益', value: data.profitBeforeTax },
      { label: '法人税（30%）', value: -data.tax },
      { label: '税引後利益', value: data.profitAfterTax },
      { label: '投資', value: -data.investment },
      { label: '借入返済', value: -data.loanRepayment },
      { label: '手残り', value: data.netRemaining, highlight: true }
    );

    el.breakdownBody.innerHTML = rows.map(function (r) {
      const cls = r.value < 0 ? 'negative' : '';
      const rowClass = r.highlight ? ' class="highlight-row"' : '';
      return '<tr' + rowClass + '><td>' + r.label + '</td><td class="num ' + cls + '">' + formatYen(r.value) + '</td></tr>';
    }).join('');

    el.breakdownArea.hidden = false;
  }

  function runCalculation() {
    const el = getElements();
    const raw = el.sales.value.trim();
    const sales = raw === '' ? 0 : parseFloat(raw.replace(/,/g, ''), 10);

    if (sales <= 0 || !Number.isFinite(sales)) {
      el.placeholder.hidden = false;
      el.placeholder.textContent = '有効な売上高（正の数）を入力してください。';
      el.resultContent.hidden = true;
      el.breakdownArea.hidden = true;
      return;
    }

    el.placeholder.hidden = true;
    const discretionary = parseAmount(el.discretionary);
    const data = calculate(sales, discretionary);
    if (!data) return;
    renderResult(data);
    renderBreakdown(data);
  }

  function init() {
    const el = getElements();
    el.calcBtn.addEventListener('click', runCalculation);
    [el.sales, el.discretionary].forEach(function (inputEl) {
      inputEl.addEventListener('input', function () { applyCommasToInput(inputEl); });
      inputEl.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); runCalculation(); }
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
