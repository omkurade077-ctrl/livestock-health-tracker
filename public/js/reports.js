/**
 * Reports & Analytics module: 6 report types, Chart.js visualization,
 * date-wise and animal-wise filtering, print view, CSV export, and live i18n.
 */
(function () {
  let activeType = 'total-animals';
  let reportChart = null;
  let cachedReport = null;
  let animalsList = [];

  const t = (key, params) => (window.I18N ? window.I18N.t(key, params) : key);

  const animalFilter = document.getElementById('reportAnimalFilter');
  const startDateInput = document.getElementById('reportStartDate');
  const endDateInput = document.getElementById('reportEndDate');
  const reportTitleEl = document.getElementById('reportTitle');
  const printTitleEl = document.getElementById('printReportTitle');
  const reportMetaEl = document.getElementById('reportMeta');
  const thead = document.getElementById('reportTableHead');
  const tbody = document.getElementById('reportTableBody');

  function populateAnimalFilter() {
    const prev = animalFilter.value;
    animalFilter.innerHTML =
      `<option value="">${LHT.escapeHtml(t('rep.allAnimals'))}</option>` +
      animalsList
        .map((a) => `<option value="${a.id}">${LHT.escapeHtml(a.animal_code)} — ${LHT.escapeHtml(a.animal_name)}</option>`)
        .join('');
    if (prev) animalFilter.value = prev;
  }

  async function loadAnimalsFilter() {
    const res = await LHT.request('/api/animals');
    animalsList = res.data || [];
    populateAnimalFilter();
  }

  function buildQuery() {
    const params = new URLSearchParams();
    if (startDateInput.value) params.set('startDate', startDateInput.value);
    if (endDateInput.value) params.set('endDate', endDateInput.value);
    if (animalFilter.value) params.set('animalId', animalFilter.value);
    return params.toString();
  }

  async function loadReport() {
    tbody.innerHTML = LHT.renderLoading(6, t('rep.loading'));
    try {
      const res = await LHT.request(`/api/reports/${activeType}?${buildQuery()}`);
      cachedReport = res.data;
      renderReport();
    } catch (err) {
      tbody.innerHTML = `<tr><td colspan="6"><div class="empty-state"><p>${LHT.escapeHtml(err.message)}</p></div></td></tr>`;
    }
  }

  function translateCellValue(colName, value) {
    if (!window.I18N) return value;
    if (colName === 'Type') return window.I18N.translateType(value);
    if (colName === 'Gender') return window.I18N.translateGender(value);
    if (colName === 'Health Status') return window.I18N.translateHealthStatus(value);
    if (colName === 'Status') {
      if (['Completed', 'Upcoming', 'Overdue'].includes(value)) return window.I18N.translateVacStatus(value);
      return window.I18N.translateHealthStatus(value);
    }
    return value;
  }

  function renderReport() {
    if (!cachedReport) return;
    const report = cachedReport;
    const localizedTitle = window.I18N ? window.I18N.translateReportTitle(activeType, report.title) : report.title;
    const locale = window.I18N ? window.I18N.getLocale() : 'en-IN';

    reportTitleEl.textContent = localizedTitle;
    printTitleEl.textContent = localizedTitle;
    reportMetaEl.textContent = t('rep.meta', {
      n: report.rows.length,
      time: new Date().toLocaleString(locale)
    });

    thead.innerHTML = `<tr>${report.columns
      .map((c) => `<th>${LHT.escapeHtml(window.I18N ? window.I18N.translateReportCol(c) : c)}</th>`)
      .join('')}</tr>`;

    if (!report.rows.length) {
      tbody.innerHTML = `
        <tr>
          <td colspan="${report.columns.length}">
            <div class="empty-state">
              <h4>${LHT.escapeHtml(t('rep.emptyTitle'))}</h4>
              <p style="margin:0">${LHT.escapeHtml(t('rep.emptySub'))}</p>
            </div>
          </td>
        </tr>`;
    } else {
      tbody.innerHTML = report.rows
        .map(
          (row) =>
            `<tr>${row
              .map((cell, idx) => `<td>${LHT.escapeHtml(translateCellValue(report.columns[idx], cell))}</td>`)
              .join('')}</tr>`
        )
        .join('');
    }

    renderChart(report);
  }

  function renderChart(report) {
    const canvas = document.getElementById('reportChart');
    const emptyEl = document.getElementById('reportChartEmpty');
    if (reportChart) reportChart.destroy();

    if (!report.raw || !report.raw.length) {
      canvas.style.display = 'none';
      emptyEl.style.display = 'block';
      return;
    }

    canvas.style.display = 'block';
    emptyEl.style.display = 'none';

    if (activeType === 'total-animals') {
      const counts = {};
      report.raw.forEach((a) => {
        counts[a.animal_type] = (counts[a.animal_type] || 0) + 1;
      });
      reportChart = new Chart(canvas, {
        type: 'bar',
        data: {
          labels: Object.keys(counts).map((k) => (window.I18N ? window.I18N.translateType(k) : k)),
          datasets: [{ label: t('nav.animals'), data: Object.values(counts), backgroundColor: '#15803d', borderRadius: 8 }]
        },
        options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } }
      });
    } else if (activeType === 'animal-health') {
      const counts = { Healthy: 0, Sick: 0, 'Under Treatment': 0, Recovered: 0 };
      report.raw.forEach((r) => {
        if (counts[r.health_status] !== undefined) counts[r.health_status] += 1;
      });
      reportChart = new Chart(canvas, {
        type: 'doughnut',
        data: {
          labels: Object.keys(counts).map((k) => (window.I18N ? window.I18N.translateHealthStatus(k) : k)),
          datasets: [{ data: Object.values(counts), backgroundColor: ['#15803d', '#dc2626', '#f59e0b', '#16a34a'] }]
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } }
      });
    } else if (activeType === 'monthly-health') {
      reportChart = new Chart(canvas, {
        type: 'bar',
        data: {
          labels: report.raw.map((m) => m.month),
          datasets: [
            { label: t('healthStatus.Healthy'), data: report.raw.map((m) => Number(m.healthy_count)), backgroundColor: '#15803d' },
            { label: t('healthStatus.Recovered'), data: report.raw.map((m) => Number(m.recovered_count)), backgroundColor: '#22c55e' },
            { label: t('healthStatus.Under Treatment'), data: report.raw.map((m) => Number(m.treatment_count)), backgroundColor: '#f59e0b' },
            { label: t('healthStatus.Sick'), data: report.raw.map((m) => Number(m.sick_count)), backgroundColor: '#dc2626' }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: { x: { stacked: true }, y: { stacked: true, beginAtZero: true, ticks: { precision: 0 } } }
        }
      });
    } else {
      const counts = { Completed: 0, Upcoming: 0, Overdue: 0 };
      report.raw.forEach((v) => {
        if (counts[v.vaccination_status] !== undefined) counts[v.vaccination_status] += 1;
      });
      reportChart = new Chart(canvas, {
        type: 'doughnut',
        data: {
          labels: Object.keys(counts).map((k) => (window.I18N ? window.I18N.translateVacStatus(k) : k)),
          datasets: [{ data: Object.values(counts), backgroundColor: ['#15803d', '#f59e0b', '#dc2626'] }]
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } }
      });
    }
  }

  document.addEventListener('lht:langchange', () => {
    populateAnimalFilter();
    renderReport();
  });

  document.addEventListener('DOMContentLoaded', async () => {
    document.querySelectorAll('.tab-btn[data-report]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn[data-report]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        activeType = btn.dataset.report;
        loadReport();
      });
    });

    document.getElementById('applyReportFilters').addEventListener('click', loadReport);
    document.getElementById('resetReportFilters').addEventListener('click', () => {
      startDateInput.value = '';
      endDateInput.value = '';
      animalFilter.value = '';
      loadReport();
    });
    document.getElementById('printReportBtn').addEventListener('click', () => window.print());
    document.getElementById('exportCsvBtn').addEventListener('click', () => {
      window.location.href = `/api/reports/${activeType}/csv?${buildQuery()}`;
    });

    await loadAnimalsFilter();
    await loadReport();
  });
})();
