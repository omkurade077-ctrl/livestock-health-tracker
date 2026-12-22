/**
 * Vaccination Tracker module: CRUD, dynamic status tabs (All / Completed / Upcoming / Overdue),
 * search by Animal ID, color-coded status indicators, doctor assignment, and live i18n.
 */
(function () {
  let allCache = [];
  let animalsList = [];
  let doctorsList = [];
  let activeStatus = '';
  let editingId = null;

  const t = (key, params) => (window.I18N ? window.I18N.t(key, params) : key);

  const tbody = document.getElementById('vacTableBody');
  const searchInput = document.getElementById('vacSearch');
  const form = document.getElementById('vacForm');
  const alertEl = document.getElementById('vacFormAlert');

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

  async function loadVaccinations() {
    tbody.innerHTML = LHT.renderLoading(8, t('vac.loading'));
    const params = new URLSearchParams();
    if (searchInput.value.trim()) params.set('search', searchInput.value.trim());

    try {
      const res = await LHT.request(`/api/vaccinations?${params.toString()}`);
      allCache = res.data || [];

      const completed = allCache.filter((v) => v.vaccination_status === 'Completed').length;
      const upcoming = allCache.filter((v) => v.vaccination_status === 'Upcoming').length;
      const overdue = allCache.filter((v) => v.vaccination_status === 'Overdue').length;

      document.getElementById('countAll').textContent = allCache.length;
      document.getElementById('countCompleted').textContent = completed;
      document.getElementById('countUpcoming').textContent = upcoming;
      document.getElementById('countOverdue').textContent = overdue;

      const filtered = activeStatus ? allCache.filter((v) => v.vaccination_status === activeStatus) : allCache;
      renderTable(filtered);
    } catch (err) {
      tbody.innerHTML = `<tr><td colspan="8"><div class="empty-state"><p>${LHT.escapeHtml(err.message)}</p></div></td></tr>`;
    }
  }

  function renderTable(list) {
    if (!list.length) {
      tbody.innerHTML = `
        <tr>
          <td colspan="8">
            <div class="empty-state">
              <div class="empty-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m18 2 4 4"/><path d="M19 9 8.7 19.3c-1 1-2.5 1-3.4 0l-.6-.6c-1-1-1-2.5 0-3.4L15 5"/></svg>
              </div>
              <h4>${LHT.escapeHtml(t('vac.emptyTitle'))}</h4>
              <p>${LHT.escapeHtml(t('vac.emptySub'))}</p>
              <button type="button" class="btn btn-primary btn-sm" id="emptyAddVacBtn">${LHT.escapeHtml(t('vac.btnAdd'))}</button>
            </div>
          </td>
        </tr>`;
      const btn = document.getElementById('emptyAddVacBtn');
      if (btn) btn.addEventListener('click', () => openAddModal());
      return;
    }

    tbody.innerHTML = list
      .map(
        (v) => `
      <tr>
        <td>
          <a href="/animals/${v.animal_id}"><strong>${LHT.escapeHtml(v.animal_name)}</strong></a>
          <div class="form-hint">${LHT.escapeHtml(v.animal_code)}</div>
        </td>
        <td><strong>${LHT.escapeHtml(v.vaccine_name)}</strong></td>
        <td>${LHT.escapeHtml(v.disease_prevented)}</td>
        <td>${LHT.formatDate(v.vaccination_date)}</td>
        <td>${LHT.formatDate(v.next_due_date)}</td>
        <td>${LHT.escapeHtml(v.vaccine_dose)}</td>
        <td>${LHT.escapeHtml(v.doctor_name)}</td>
        <td>
          <div style="display:flex;align-items:center;gap:8px;justify-content:space-between">
            ${LHT.getVaccinationBadge(v.vaccination_status)}
            <div class="actions-cell">
              <button type="button" class="btn-icon" data-edit="${v.id}" title="${LHT.escapeHtml(t('common.edit'))}">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
              </button>
              <button type="button" class="btn-icon danger" data-delete="${v.id}" title="${LHT.escapeHtml(t('common.delete'))}">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>
              </button>
            </div>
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
    document.getElementById('vacModalTitle').textContent = t('vac.modalAddTitle');
    document.getElementById('vacSaveBtn').textContent = t('vac.btnSave');
    form.vaccination_date.value = LHT.todayInputValue();
    if (preselectAnimalId) {
      form.animal_id.value = String(preselectAnimalId);
    }
    LHT.openModal('vacModal');
  }

  function openEditModal(id) {
    const v = allCache.find((x) => x.id === id);
    if (!v) return;
    editingId = id;
    LHT.hideAlert(alertEl);
    document.getElementById('vacModalTitle').textContent = t('vac.modalEditTitle');
    document.getElementById('vacSaveBtn').textContent = t('common.save');

    form.animal_id.value = String(v.animal_id);
    form.doctor_id.value = v.doctor_id ? String(v.doctor_id) : '';
    form.doctor_name.value = v.doctor_name || '';
    form.vaccine_name.value = v.vaccine_name || '';
    form.disease_prevented.value = v.disease_prevented || '';
    form.vaccination_date.value = v.vaccination_date || '';
    form.next_due_date.value = v.next_due_date || '';
    form.vaccine_dose.value = v.vaccine_dose || '';
    form.notes.value = v.notes || '';

    LHT.openModal('vacModal');
  }

  async function saveRecord(e) {
    e.preventDefault();
    LHT.hideAlert(alertEl);

    const payload = {
      animal_id: form.animal_id.value,
      doctor_id: form.doctor_id.value || null,
      doctor_name: form.doctor_name.value.trim(),
      vaccine_name: form.vaccine_name.value.trim(),
      disease_prevented: form.disease_prevented.value.trim(),
      vaccination_date: form.vaccination_date.value,
      next_due_date: form.next_due_date.value,
      vaccine_dose: form.vaccine_dose.value.trim(),
      notes: form.notes.value.trim()
    };

    const btn = document.getElementById('vacSaveBtn');
    btn.disabled = true;

    try {
      const url = editingId ? `/api/vaccinations/${editingId}` : '/api/vaccinations';
      const method = editingId ? 'PUT' : 'POST';
      const res = await LHT.request(url, { method, body: payload });
      LHT.closeModal('vacModal');
      LHT.showToast(res.message || t('vac.saved'));
      await loadVaccinations();
    } catch (err) {
      LHT.showAlert(alertEl, err.message || t('vac.errSave'));
    } finally {
      btn.disabled = false;
    }
  }

  async function deleteRecord(id) {
    if (!LHT.confirmAction(t('vac.confirmDelete'))) return;
    try {
      const res = await LHT.request(`/api/vaccinations/${id}`, { method: 'DELETE' });
      LHT.showToast(res.message || t('vac.deleted'));
      await loadVaccinations();
    } catch (err) {
      LHT.showToast(err.message || t('vac.errDelete'), 'error');
    }
  }

  document.addEventListener('lht:langchange', () => {
    populateDropdowns();
    const filtered = activeStatus ? allCache.filter((v) => v.vaccination_status === activeStatus) : allCache;
    renderTable(filtered);
  });

  document.addEventListener('DOMContentLoaded', async () => {
    form.doctor_id.addEventListener('change', () => {
      const doc = doctorsList.find((d) => String(d.id) === form.doctor_id.value);
      if (doc) form.doctor_name.value = doc.doctor_name;
    });

    document.querySelectorAll('.tab-btn[data-status]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn[data-status]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        activeStatus = btn.dataset.status;
        const filtered = activeStatus ? allCache.filter((v) => v.vaccination_status === activeStatus) : allCache;
        renderTable(filtered);
      });
    });

    document.getElementById('addVacBtn').addEventListener('click', () => openAddModal());
    searchInput.addEventListener('input', LHT.debounce(loadVaccinations, 260));
    form.addEventListener('submit', saveRecord);

    await loadDropdowns();
    await loadVaccinations();

    const params = new URLSearchParams(window.location.search);
    const preselect = params.get('animalId');
    if (preselect) openAddModal(preselect);
  });
})();
