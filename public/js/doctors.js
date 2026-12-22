/**
 * Veterinary Doctor Management module: card grid view, search, add/edit/delete, and live i18n.
 */
(function () {
  let doctorsCache = [];
  let editingId = null;

  const t = (key, params) => (window.I18N ? window.I18N.t(key, params) : key);

  const grid = document.getElementById('doctorsGrid');
  const searchInput = document.getElementById('doctorSearch');
  const form = document.getElementById('doctorForm');
  const alertEl = document.getElementById('doctorFormAlert');

  async function loadDoctors() {
    grid.innerHTML = `<div class="loading-box" style="grid-column:1/-1"><div class="spinner"></div><span>${LHT.escapeHtml(t('doc.loading'))}</span></div>`;
    const params = new URLSearchParams();
    if (searchInput.value.trim()) params.set('search', searchInput.value.trim());

    try {
      const res = await LHT.request(`/api/doctors?${params.toString()}`);
      doctorsCache = res.data || [];
      renderGrid(doctorsCache);
    } catch (err) {
      grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><p>${LHT.escapeHtml(err.message)}</p></div>`;
    }
  }

  function renderGrid(list) {
    if (!list.length) {
      grid.innerHTML = `
        <div class="card" style="grid-column:1/-1">
          <div class="empty-state">
            <div class="empty-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4.8 2.3A.3.3 0 1 0 5 2H4a2 2 0 0 0-2 2v5a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6V4a2 2 0 0 0-2-2h-1"/><path d="M8 15v1a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6v-4"/><circle cx="20" cy="10" r="2"/></svg>
            </div>
            <h4>${LHT.escapeHtml(t('doc.emptyTitle'))}</h4>
            <p>${LHT.escapeHtml(t('doc.emptySub'))}</p>
            <button type="button" class="btn btn-primary btn-sm" id="emptyAddDoctorBtn">${LHT.escapeHtml(t('doc.btnAdd'))}</button>
          </div>
        </div>`;
      const btn = document.getElementById('emptyAddDoctorBtn');
      if (btn) btn.addEventListener('click', openAddModal);
      return;
    }

    grid.innerHTML = list
      .map(
        (d) => `
      <div class="doctor-card">
        <div class="doctor-head">
          <div class="doctor-avatar">${LHT.initials(d.doctor_name.replace(/^Dr\.?\s*/i, ''))}</div>
          <div>
            <h3 class="doctor-name">${LHT.escapeHtml(d.doctor_name)}</h3>
            <div class="doctor-qual">${LHT.escapeHtml(d.qualification)}</div>
          </div>
        </div>
        <div class="doctor-meta-list">
          ${d.specialization ? `<div><strong>${LHT.escapeHtml(t('doc.spec'))}:</strong> ${LHT.escapeHtml(d.specialization)}</div>` : ''}
          <div><strong>${LHT.escapeHtml(t('doc.phone'))}:</strong> ${LHT.escapeHtml(d.phone_number)}</div>
          ${d.email ? `<div><strong>${LHT.escapeHtml(t('doc.email'))}:</strong> ${LHT.escapeHtml(d.email)}</div>` : ''}
          ${d.address ? `<div><strong>${LHT.escapeHtml(t('doc.address'))}:</strong> ${LHT.escapeHtml(d.address)}</div>` : ''}
        </div>
        <div class="doctor-foot">
          <span class="form-hint">${LHT.escapeHtml(t('doc.usage', { h: Number(d.health_record_count || 0), v: Number(d.vaccination_count || 0) }))}</span>
          <div class="actions-cell">
            <button type="button" class="btn-icon" data-edit="${d.id}" title="${LHT.escapeHtml(t('common.edit'))}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
            </button>
            <button type="button" class="btn-icon danger" data-delete="${d.id}" data-name="${LHT.escapeHtml(d.doctor_name)}" title="${LHT.escapeHtml(t('common.delete'))}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>
            </button>
          </div>
        </div>
      </div>`
      )
      .join('');

    grid.querySelectorAll('[data-edit]').forEach((btn) =>
      btn.addEventListener('click', () => openEditModal(Number(btn.dataset.edit)))
    );
    grid.querySelectorAll('[data-delete]').forEach((btn) =>
      btn.addEventListener('click', () => deleteDoctor(Number(btn.dataset.delete), btn.dataset.name))
    );
  }

  function openAddModal() {
    editingId = null;
    form.reset();
    LHT.hideAlert(alertEl);
    document.getElementById('doctorModalTitle').textContent = t('doc.modalAddTitle');
    document.getElementById('doctorSaveBtn').textContent = t('doc.btnSave');
    LHT.openModal('doctorModal');
  }

  function openEditModal(id) {
    const d = doctorsCache.find((x) => x.id === id);
    if (!d) return;
    editingId = id;
    LHT.hideAlert(alertEl);
    document.getElementById('doctorModalTitle').textContent = t('doc.modalEditTitle');
    document.getElementById('doctorSaveBtn').textContent = t('common.save');

    form.doctor_name.value = d.doctor_name || '';
    form.qualification.value = d.qualification || '';
    form.specialization.value = d.specialization || '';
    form.phone_number.value = d.phone_number || '';
    form.email.value = d.email || '';
    form.address.value = d.address || '';

    LHT.openModal('doctorModal');
  }

  async function saveDoctor(e) {
    e.preventDefault();
    LHT.hideAlert(alertEl);

    const payload = {
      doctor_name: form.doctor_name.value.trim(),
      qualification: form.qualification.value.trim(),
      specialization: form.specialization.value.trim(),
      phone_number: form.phone_number.value.trim(),
      email: form.email.value.trim(),
      address: form.address.value.trim()
    };

    const btn = document.getElementById('doctorSaveBtn');
    btn.disabled = true;

    try {
      const url = editingId ? `/api/doctors/${editingId}` : '/api/doctors';
      const method = editingId ? 'PUT' : 'POST';
      const res = await LHT.request(url, { method, body: payload });
      LHT.closeModal('doctorModal');
      LHT.showToast(res.message || t('doc.saved'));
      await loadDoctors();
    } catch (err) {
      LHT.showAlert(alertEl, err.message || t('doc.errSave'));
    } finally {
      btn.disabled = false;
    }
  }

  async function deleteDoctor(id, name) {
    if (!LHT.confirmAction(t('doc.confirmDelete', { name }))) return;
    try {
      const res = await LHT.request(`/api/doctors/${id}`, { method: 'DELETE' });
      LHT.showToast(res.message || t('doc.deleted'));
      await loadDoctors();
    } catch (err) {
      LHT.showToast(err.message || t('doc.errDelete'), 'error');
    }
  }

  document.addEventListener('lht:langchange', () => {
    renderGrid(doctorsCache);
  });

  document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('addDoctorBtn').addEventListener('click', openAddModal);
    searchInput.addEventListener('input', LHT.debounce(loadDoctors, 260));
    form.addEventListener('submit', saveDoctor);
    loadDoctors();
  });
})();
