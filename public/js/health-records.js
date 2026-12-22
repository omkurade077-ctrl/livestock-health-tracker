/**
 * Health Record Management module: CRUD, search by Animal ID,
 * filter by date range and health status, doctor assignment, and live i18n.
 */
(function () {
  let recordsCache = [];
  let animalsList = [];
  let doctorsList = [];
  let editingId = null;

  const t = (key, params) => (window.I18N ? window.I18N.t(key, params) : key);

  const tbody = document.getElementById('healthTableBody');
  const searchInput = document.getElementById('healthSearch');
  const statusFilter = document.getElementById('healthStatusFilter');
  const startDateInput = document.getElementById('healthStartDate');
  const endDateInput = document.getElementById('healthEndDate');
  const form = document.getElementById('healthForm');
  const alertEl = document.getElementById('healthFormAlert');

  function populateDropdowns() {
    const prevAnimal = form.animal_id.value;
    const prevDoctor = form.doctor_id.value;

    form.animal_id.innerHTML =
      `<option value="">${LHT.escapeHtml(t('health.selectAnimal'))}</option>` +
      animalsList
        .map(
          (a) =>
            `<option value="${a.id}">${LHT.escapeHtml(a.animal_code)} — ${LHT.escapeHtml(a.animal_name)} (${LHT.escapeHtml(window.I18N ? window.I18N.translateType(a.animal_type) : a.animal_type)})</option>`
        )
        .join('');
    if (prevAnimal) form.animal_id.value = prevAnimal;

    form.doctor_id.innerHTML =
      `<option value="">${LHT.escapeHtml(t('health.selectDoctor'))}</option>` +
      doctorsList
        .map(
          (d) =>
            `<option value="${d.id}">${LHT.escapeHtml(d.doctor_name)} (${LHT.escapeHtml(d.qualification)})</option>`
        )
        .join('');
    if (prevDoctor) form.doctor_id.value = prevDoctor;
  }

  async function loadDropdowns() {
    const [aRes, dRes] = await Promise.all([
      LHT.request('/api/animals'),
      LHT.request('/api/doctors')
    ]);
    animalsList = aRes.data || [];
    doctorsList = dRes.data || [];
    populateDropdowns();
  }

  async function loadRecords() {
    tbody.innerHTML = LHT.renderLoading(8, t('health.loading'));
    const params = new URLSearchParams();
    if (searchInput.value.trim()) params.set('search', searchInput.value.trim());
    if (statusFilter.value) params.set('status', statusFilter.value);
    if (startDateInput.value) params.set('startDate', startDateInput.value);
    if (endDateInput.value) params.set('endDate', endDateInput.value);

    try {
      const res = await LHT.request(`/api/health-records?${params.toString()}`);
      recordsCache = res.data || [];
      renderCount();
      renderTable(recordsCache);
    } catch (err) {
      tbody.innerHTML = `<tr><td colspan="8"><div class="empty-state"><p>${LHT.escapeHtml(err.message)}</p></div></td></tr>`;
    }
  }

  function renderCount() {
    const el = document.getElementById('healthCountLabel');
    if (el) el.textContent = t('health.count', { n: recordsCache.length });
  }

  function renderTable(list) {
    if (!list.length) {
      tbody.innerHTML = `
        <tr>
          <td colspan="8">
            <div class="empty-state">
              <div class="empty-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
              </div>
              <h4>${LHT.escapeHtml(t('health.emptyTitle'))}</h4>
              <p>${LHT.escapeHtml(t('health.emptySub'))}</p>
              <button type="button" class="btn btn-primary btn-sm" id="emptyAddHealthBtn">${LHT.escapeHtml(t('health.btnAdd'))}</button>
            </div>
          </td>
        </tr>`;
      const btn = document.getElementById('emptyAddHealthBtn');
      if (btn) btn.addEventListener('click', () => openAddModal());
      return;
    }

    tbody.innerHTML = list
      .map(
        (r) => `
      <tr>
        <td>
          <a href="/animals/${r.animal_id}"><strong>${LHT.escapeHtml(r.animal_name)}</strong></a>
          <div class="form-hint">${LHT.escapeHtml(r.animal_code)}</div>
        </td>
        <td>${LHT.formatDate(r.examination_date)}</td>
        <td>
          <strong>${LHT.escapeHtml(r.disease_name || t('health.generalCheckup'))}</strong>
          <div class="form-hint">${LHT.escapeHtml(r.symptoms)}</div>
        </td>
        <td>${LHT.escapeHtml(r.diagnosis)}</td>
        <td>
          ${LHT.escapeHtml(r.treatment_given)}
          ${r.medicines_prescribed ? `<div class="form-hint">${LHT.escapeHtml(t('profile.rx'))}: ${LHT.escapeHtml(r.medicines_prescribed)}</div>` : ''}
        </td>
        <td>${LHT.escapeHtml(r.doctor_name)}</td>
        <td>
          ${LHT.getHealthBadge(r.health_status)}
          ${r.next_checkup_date ? `<div class="form-hint" style="margin-top:4px">${LHT.escapeHtml(t('health.nextLabel'))}: ${LHT.formatDate(r.next_checkup_date)}</div>` : ''}
        </td>
        <td>
          <div class="actions-cell">
            <button type="button" class="btn-icon" data-edit="${r.id}" title="${LHT.escapeHtml(t('common.edit'))}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
            </button>
            <button type="button" class="btn-icon danger" data-delete="${r.id}" title="${LHT.escapeHtml(t('common.delete'))}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>
            </button>
          </div>
        </td>
      </tr>`
      )
      .join('');

    tbody.querySelectorAll('[data-edit]').forEach((btn) =>
      btn.addEventListener('click', () => openEditModal(Number(btn.dataset.edit)))
    );
    tbody.querySelectorAll('[data-delete]').forEach((btn) =>
      btn.addEventListener('click', () => deleteRecord(Number(btn.dataset.delete)))
    );
  }

  function openAddModal(preselectAnimalId = '') {
    editingId = null;
    form.reset();
    LHT.hideAlert(alertEl);
    document.getElementById('healthModalTitle').textContent = t('health.modalAddTitle');
    document.getElementById('healthSaveBtn').textContent = t('health.btnSave');
    form.examination_date.value = LHT.todayInputValue();
    form.health_status.value = 'Under Treatment';
    if (preselectAnimalId) {
      form.animal_id.value = String(preselectAnimalId);
    }
    LHT.openModal('healthModal');
  }

  function openEditModal(id) {
    const r = recordsCache.find((x) => x.id === id);
    if (!r) return;
    editingId = id;
    LHT.hideAlert(alertEl);
    document.getElementById('healthModalTitle').textContent = t('health.modalEditTitle');
    document.getElementById('healthSaveBtn').textContent = t('common.save');

    form.animal_id.value = String(r.animal_id);
    form.doctor_id.value = r.doctor_id ? String(r.doctor_id) : '';
    form.doctor_name.value = r.doctor_name || '';
    form.examination_date.value = r.examination_date || '';
    form.symptoms.value = r.symptoms || '';
    form.disease_name.value = r.disease_name || '';
    form.diagnosis.value = r.diagnosis || '';
    form.treatment_given.value = r.treatment_given || '';
    form.medicines_prescribed.value = r.medicines_prescribed || '';
    form.health_status.value = r.health_status || 'Under Treatment';
    form.next_checkup_date.value = r.next_checkup_date || '';
    form.additional_notes.value = r.additional_notes || '';

    LHT.openModal('healthModal');
  }

  async function saveRecord(e) {
    e.preventDefault();
    LHT.hideAlert(alertEl);

    const payload = {
      animal_id: form.animal_id.value,
      doctor_id: form.doctor_id.value || null,
      doctor_name: form.doctor_name.value.trim(),
      examination_date: form.examination_date.value,
      symptoms: form.symptoms.value.trim(),
      disease_name: form.disease_name.value.trim(),
      diagnosis: form.diagnosis.value.trim(),
      treatment_given: form.treatment_given.value.trim(),
      medicines_prescribed: form.medicines_prescribed.value.trim(),
      health_status: form.health_status.value,
      next_checkup_date: form.next_checkup_date.value,
      additional_notes: form.additional_notes.value.trim()
    };

    const btn = document.getElementById('healthSaveBtn');
    btn.disabled = true;

    try {
      const url = editingId ? `/api/health-records/${editingId}` : '/api/health-records';
      const method = editingId ? 'PUT' : 'POST';
      const res = await LHT.request(url, { method, body: payload });
      LHT.closeModal('healthModal');
      LHT.showToast(res.message || t('health.saved'));
      await loadRecords();
    } catch (err) {
      LHT.showAlert(alertEl, err.message || t('health.errSave'));
    } finally {
      btn.disabled = false;
    }
  }

  async function deleteRecord(id) {
    if (!LHT.confirmAction(t('health.confirmDelete'))) return;
    try {
      const res = await LHT.request(`/api/health-records/${id}`, { method: 'DELETE' });
      LHT.showToast(res.message || t('health.deleted'));
      await loadRecords();
    } catch (err) {
      LHT.showToast(err.message || t('health.errDelete'), 'error');
    }
  }

  document.addEventListener('lht:langchange', () => {
    populateDropdowns();
    renderCount();
    renderTable(recordsCache);
  });

  document.addEventListener('DOMContentLoaded', async () => {
    form.doctor_id.addEventListener('change', () => {
      const doc = doctorsList.find((d) => String(d.id) === form.doctor_id.value);
      if (doc) form.doctor_name.value = doc.doctor_name;
    });

    document.getElementById('addHealthBtn').addEventListener('click', () => openAddModal());
    document.getElementById('resetHealthFilters').addEventListener('click', () => {
      searchInput.value = '';
      statusFilter.value = '';
      startDateInput.value = '';
      endDateInput.value = '';
      loadRecords();
    });

    searchInput.addEventListener('input', LHT.debounce(loadRecords, 260));
    statusFilter.addEventListener('change', loadRecords);
    startDateInput.addEventListener('change', loadRecords);
    endDateInput.addEventListener('change', loadRecords);
    form.addEventListener('submit', saveRecord);

    await loadDropdowns();
    await loadRecords();

    const params = new URLSearchParams(window.location.search);
    const preselect = params.get('animalId');
    if (preselect) openAddModal(preselect);
  });
})();
