/**
 * Vaccination Reminders module: displays overdue, due in 7 days, due in 30 days,
 * allows marking reminders completed, and re-renders live in English/Kannada.
 */
(function () {
  let reminderMap = new Map();
  let cachedReminders = null;
  let doctorsList = [];
  let activeReminderId = null;

  const t = (key, params) => (window.I18N ? window.I18N.t(key, params) : key);

  const completeForm = document.getElementById('completeReminderForm');
  const completeAlert = document.getElementById('completeAlert');

  function populateDoctorSelect() {
    const prev = completeForm.doctor_id.value;
    completeForm.doctor_id.innerHTML =
      `<option value="">${LHT.escapeHtml(t('rem.savedDoctorOpt'))}</option>` +
      doctorsList.map((d) => `<option value="${d.id}">${LHT.escapeHtml(d.doctor_name)}</option>`).join('');
    if (prev) completeForm.doctor_id.value = prev;
  }

  async function loadDoctors() {
    const res = await LHT.request('/api/doctors');
    doctorsList = res.data || [];
    populateDoctorSelect();
  }

  async function loadReminders() {
    try {
      const res = await LHT.request('/api/reminders');
      cachedReminders = res.data;
      renderAll();
    } catch (err) {
      LHT.showToast(err.message || t('rem.errLoad'), 'error');
    }
  }

  function renderAll() {
    if (!cachedReminders) return;
    const { overdue, due7Days, due30Days, counts, notifications } = cachedReminders;

    reminderMap = new Map();
    [...overdue, ...due7Days, ...due30Days].forEach((r) => reminderMap.set(r.id, r));

    document.getElementById('remOverdueCount').textContent = counts.overdue;
    document.getElementById('rem7Count').textContent = counts.due7Days;
    document.getElementById('rem30Count').textContent = counts.due30Days;

    if (window.LHT_updateReminderBadges) {
      window.LHT_updateReminderBadges(counts.overdue + counts.due7Days);
    }

    renderList('overdueList', overdue, 'overdue');
    renderList('due7List', due7Days, '7days');
    renderList('due30List', due30Days, '30days');
    renderNotifications(notifications || []);
  }

  function renderList(containerId, items, kind) {
    const el = document.getElementById(containerId);
    if (!items.length) {
      const msgKey = kind === 'overdue' ? 'rem.emptyOverdue' : kind === '7days' ? 'rem.empty7' : 'rem.empty30';
      el.innerHTML = `<div class="empty-state" style="padding:26px 16px"><p style="margin:0">${LHT.escapeHtml(t(msgKey))}</p></div>`;
      return;
    }

    el.innerHTML = items
      .map((r) => {
        const days = Number(r.days_until_due);
        const dayText =
          days < 0
            ? t('dash.daysOverdue', { n: Math.abs(days) })
            : days === 0
              ? t('dash.dueToday')
              : t('dash.dueInDays', { n: days });
        return `
        <div class="item-row" style="align-items:center;flex-wrap:wrap">
          <div class="item-row-main">
            <div class="item-row-title">
              ${LHT.escapeHtml(r.vaccine_name)} &mdash;
              <a href="/animals/${r.animal_id}">${LHT.escapeHtml(r.animal_name)}</a>
              <span class="animal-code-pill" style="margin-left:6px">${LHT.escapeHtml(r.animal_code)}</span>
            </div>
            <div class="item-row-meta">
              ${LHT.escapeHtml(t('rem.prevents'))}: ${LHT.escapeHtml(r.disease_prevented)} &bull;
              ${LHT.escapeHtml(t('rem.due'))}: <strong>${LHT.formatDate(r.next_due_date)}</strong> (${LHT.escapeHtml(dayText)}) &bull;
              ${LHT.escapeHtml(t('common.doctor'))}: ${LHT.escapeHtml(r.doctor_name)}
            </div>
          </div>
          <div class="btn-group">
            ${LHT.getVaccinationBadge(r.vaccination_status)}
            <button type="button" class="btn btn-soft btn-sm" data-complete="${r.id}">
              ${LHT.escapeHtml(t('rem.markCompleted'))}
            </button>
          </div>
        </div>`;
      })
      .join('');

    el.querySelectorAll('[data-complete]').forEach((btn) =>
      btn.addEventListener('click', () => openCompleteModal(Number(btn.dataset.complete)))
    );
  }

  function renderNotifications(items) {
    const el = document.getElementById('notificationsLog');
    if (!items.length) {
      el.innerHTML = `<div class="empty-state" style="padding:24px 16px"><p style="margin:0">${LHT.escapeHtml(t('rem.emptyLog'))}</p></div>`;
      return;
    }
    el.innerHTML = items
      .map(
        (n) => `
      <div class="item-row">
        <div class="item-row-main">
          <div class="item-row-title">${LHT.escapeHtml(n.title)} ${n.is_read ? '' : `<span class="badge badge-green" style="margin-left:6px">${LHT.escapeHtml(t('common.new'))}</span>`}</div>
          <div class="item-row-meta">${LHT.escapeHtml(n.message)}</div>
        </div>
        <span class="form-hint" style="white-space:nowrap">${LHT.formatDateTime(n.created_at)}</span>
      </div>`
      )
      .join('');
  }

  function openCompleteModal(id) {
    const r = reminderMap.get(id);
    if (!r) return;
    activeReminderId = id;
    LHT.hideAlert(completeAlert);
    document.getElementById('completeSummary').textContent = t('rem.summary', {
      vaccine: r.vaccine_name,
      animal: r.animal_name,
      code: r.animal_code,
      date: LHT.formatDate(r.next_due_date)
    });
    completeForm.vaccination_date.value = LHT.todayInputValue();
    completeForm.vaccine_dose.value = r.vaccine_dose || '';
    completeForm.doctor_id.value = r.doctor_id ? String(r.doctor_id) : '';
    completeForm.doctor_name.value = r.doctor_name || '';
    completeForm.next_due_date.value = '';
    completeForm.notes.value = '';
    completeForm.log_new_dose.checked = true;
    LHT.openModal('completeReminderModal');
  }

  async function submitComplete(e) {
    e.preventDefault();
    if (!activeReminderId) return;
    LHT.hideAlert(completeAlert);

    const payload = {
      log_new_dose: completeForm.log_new_dose.checked,
      vaccination_date: completeForm.vaccination_date.value,
      vaccine_dose: completeForm.vaccine_dose.value.trim(),
      doctor_id: completeForm.doctor_id.value || null,
      doctor_name: completeForm.doctor_name.value.trim(),
      next_due_date: completeForm.next_due_date.value,
      notes: completeForm.notes.value.trim()
    };

    const btn = document.getElementById('completeSaveBtn');
    btn.disabled = true;

    try {
      const res = await LHT.request(`/api/reminders/${activeReminderId}/complete`, {
        method: 'POST',
        body: payload
      });
      LHT.closeModal('completeReminderModal');
      LHT.showToast(res.message || t('rem.completedToast'));
      await loadReminders();
    } catch (err) {
      LHT.showAlert(completeAlert, err.message || t('rem.errComplete'));
    } finally {
      btn.disabled = false;
    }
  }

  document.addEventListener('lht:langchange', () => {
    populateDoctorSelect();
    renderAll();
  });

  document.addEventListener('DOMContentLoaded', async () => {
    completeForm.doctor_id.addEventListener('change', () => {
      const doc = doctorsList.find((d) => String(d.id) === completeForm.doctor_id.value);
      if (doc) completeForm.doctor_name.value = doc.doctor_name;
    });
    completeForm.addEventListener('submit', submitComplete);
    document.getElementById('markAllReadBtn').addEventListener('click', async () => {
      try {
        await LHT.request('/api/reminders/notifications/read', { method: 'POST' });
        LHT.showToast(t('rem.allReadDone'));
        await loadReminders();
      } catch (err) {
        LHT.showToast(err.message, 'error');
      }
    });

    await loadDoctors();
    await loadReminders();
  });
})();
