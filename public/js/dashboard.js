/**
 * Dashboard page controller: dynamic summary cards, Chart.js visualizations,
 * recent health records, upcoming vaccination reminders, recent activities,
 * and instant live English/Kannada re-rendering.
 */
(function () {
  let animalChart = null;
  let vaccinationChart = null;
  let cachedData = null;

  const t = (key, params) => (window.I18N ? window.I18N.t(key, params) : key);

  async function loadDashboard() {
    try {
      const res = await LHT.request('/api/dashboard');
      cachedData = res.data;
      renderAll();
    } catch (err) {
      LHT.showToast(err.message || t('dash.loadError'), 'error');
    }
  }

  function renderAll() {
    if (!cachedData) return;
    const { cards, charts, recentHealthRecords, upcomingReminders, recentActivities, reminderCounts } = cachedData;

    setText('cardTotalAnimals', cards.total_animals);
    setText('cardHealthyAnimals', cards.healthy_animals);
    setText('cardUnderTreatment', cards.under_treatment);
    setText('cardTotalVaccinations', cards.total_vaccinations);
    setText('cardUpcomingVaccinations', cards.upcoming_vaccinations);
    setText('cardOverdueVaccinations', cards.overdue_vaccinations);

    if (window.LHT_updateReminderBadges) {
      window.LHT_updateReminderBadges(reminderCounts.overdue + reminderCounts.due7Days);
    }

    renderAnimalChart(charts.animalsByType);
    renderVaccinationChart(charts.vaccinationStatus);
    renderRecentHealth(recentHealthRecords);
    renderUpcomingReminders(upcomingReminders);
    renderActivities(recentActivities);
  }

  function setText(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = String(val ?? 0);
  }

  function renderAnimalChart(items) {
    const canvas = document.getElementById('animalStatsChart');
    const emptyEl = document.getElementById('animalChartEmpty');
    if (!canvas) return;

    if (!items || items.length === 0) {
      canvas.style.display = 'none';
      if (emptyEl) emptyEl.style.display = 'block';
      return;
    }

    canvas.style.display = 'block';
    if (emptyEl) emptyEl.style.display = 'none';

    if (animalChart) animalChart.destroy();
    animalChart = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: items.map((i) => (window.I18N ? window.I18N.translateType(i.label) : i.label)),
        datasets: [
          {
            label: t('nav.animals'),
            data: items.map((i) => i.count),
            backgroundColor: ['#15803d', '#16a34a', '#22c55e', '#4ade80', '#86efac', '#0f766e'],
            borderRadius: 8,
            maxBarThickness: 54
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: { padding: 10, cornerRadius: 8 }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: { precision: 0, color: '#52665b' },
            grid: { color: '#edf2ee' }
          },
          x: {
            ticks: { color: '#485e52', font: { weight: '600' } },
            grid: { display: false }
          }
        }
      }
    });
  }

  function renderVaccinationChart(items) {
    const canvas = document.getElementById('vaccinationStatusChart');
    const emptyEl = document.getElementById('vaccinationChartEmpty');
    if (!canvas) return;

    const total = (items || []).reduce((sum, i) => sum + i.count, 0);
    if (total === 0) {
      canvas.style.display = 'none';
      if (emptyEl) emptyEl.style.display = 'block';
      return;
    }

    canvas.style.display = 'block';
    if (emptyEl) emptyEl.style.display = 'none';

    if (vaccinationChart) vaccinationChart.destroy();
    vaccinationChart = new Chart(canvas, {
      type: 'doughnut',
      data: {
        labels: items.map((i) => (window.I18N ? window.I18N.translateVacStatus(i.label) : i.label)),
        datasets: [
          {
            data: items.map((i) => i.count),
            backgroundColor: ['#15803d', '#f59e0b', '#dc2626'],
            borderWidth: 2,
            borderColor: '#ffffff'
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '64%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: { padding: 16, usePointStyle: true, font: { weight: '600' } }
          }
        }
      }
    });
  }

  function renderRecentHealth(records) {
    const tbody = document.getElementById('recentHealthBody');
    if (!tbody) return;
    if (!records || records.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="5">
            <div class="empty-state" style="padding:26px 12px">
              <p style="margin:0">${LHT.escapeHtml(t('dash.noHealthYet'))} <a href="/health-records"><strong>${LHT.escapeHtml(t('dash.addFirstRecord'))}</strong></a>.</p>
            </div>
          </td>
        </tr>`;
      return;
    }

    tbody.innerHTML = records
      .map(
        (r) => `
      <tr>
        <td>
          <a href="/animals/${r.animal_id}"><strong>${LHT.escapeHtml(r.animal_name)}</strong></a>
          <div class="form-hint">${LHT.escapeHtml(r.animal_code)}</div>
        </td>
        <td>${LHT.formatDate(r.examination_date)}</td>
        <td>${LHT.escapeHtml(r.disease_name || r.diagnosis)}</td>
        <td>${LHT.escapeHtml(r.doctor_name)}</td>
        <td>${LHT.getHealthBadge(r.health_status)}</td>
      </tr>`
      )
      .join('');
  }

  function renderUpcomingReminders(reminders) {
    const container = document.getElementById('dashboardRemindersList');
    if (!container) return;
    if (!reminders || reminders.length === 0) {
      container.innerHTML = `
        <div class="empty-state" style="padding:28px 16px">
          <h4>${LHT.escapeHtml(t('dash.allCaughtUp'))}</h4>
          <p style="margin:0">${LHT.escapeHtml(t('dash.noUpcomingRem'))}</p>
        </div>`;
      return;
    }

    container.innerHTML = reminders
      .map((item) => {
        const days = Number(item.days_until_due);
        const dayText =
          days < 0
            ? t('dash.daysOverdue', { n: Math.abs(days) })
            : days === 0
              ? t('dash.dueToday')
              : t('dash.dueInDays', { n: days });
        return `
        <div class="item-row">
          <div class="item-row-main">
            <div class="item-row-title">
              ${LHT.escapeHtml(item.vaccine_name)} — <a href="/animals/${item.animal_id}">${LHT.escapeHtml(item.animal_name)}</a>
            </div>
            <div class="item-row-meta">
              ${LHT.escapeHtml(item.animal_code)} &bull; ${LHT.escapeHtml(t('dash.nextDue'))}: ${LHT.formatDate(item.next_due_date)} (${LHT.escapeHtml(dayText)})
            </div>
          </div>
          ${LHT.getVaccinationBadge(item.vaccination_status)}
        </div>`;
      })
      .join('');
  }

  function renderActivities(activities) {
    const container = document.getElementById('recentActivitiesList');
    if (!container) return;
    if (!activities || activities.length === 0) {
      container.innerHTML = `<div class="empty-state" style="padding:24px 16px"><p style="margin:0">${LHT.escapeHtml(t('dash.noActivities'))}</p></div>`;
      return;
    }

    container.innerHTML = activities
      .map(
        (act) => `
      <div class="item-row">
        <div class="item-row-main">
          <div class="item-row-title">${LHT.escapeHtml(act.title)}</div>
          <div class="item-row-meta">${LHT.escapeHtml(act.message)}</div>
        </div>
        <span class="form-hint" style="white-space:nowrap">${LHT.formatDateTime(act.created_at)}</span>
      </div>`
      )
      .join('');
  }

  document.addEventListener('lht:langchange', renderAll);
  document.addEventListener('DOMContentLoaded', loadDashboard);
})();
