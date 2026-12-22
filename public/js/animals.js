/**
 * Animal Management module: list, search, filter by type/status, add/edit/delete,
 * with live English/Kannada translation re-rendering.
 */
(function () {
  let animalsCache = [];
  let editingId = null;

  const t = (key, params) => (window.I18N ? window.I18N.t(key, params) : key);

  const tbody = document.getElementById('animalsTableBody');
  const searchInput = document.getElementById('animalSearch');
  const typeFilter = document.getElementById('animalTypeFilter');
  const statusFilter = document.getElementById('animalStatusFilter');
  const form = document.getElementById('animalForm');
  const alertEl = document.getElementById('animalFormAlert');

  async function loadAnimals() {
    tbody.innerHTML = LHT.renderLoading(8, t('animals.loading'));
    const params = new URLSearchParams();
    if (searchInput.value.trim()) params.set('search', searchInput.value.trim());
    if (typeFilter.value) params.set('type', typeFilter.value);
    if (statusFilter.value) params.set('status', statusFilter.value);

    try {
      const res = await LHT.request(`/api/animals?${params.toString()}`);
      animalsCache = res.data || [];
      renderCount();
      renderTable(animalsCache);
    } catch (err) {
      tbody.innerHTML = `<tr><td colspan="8"><div class="empty-state"><p>${LHT.escapeHtml(err.message)}</p></div></td></tr>`;
    }
  }

  function renderCount() {
    const el = document.getElementById('animalCountLabel');
    if (el) el.textContent = t('animals.count', { n: animalsCache.length });
  }

  function renderTable(list) {
    if (!list.length) {
      tbody.innerHTML = `
        <tr>
          <td colspan="8">
            <div class="empty-state">
              <div class="empty-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20c4 0 7-2.5 7-6 0-2.5-1.5-4.5-3.5-5.5L14 5l-2 2-2-2-1.5 3.5C6.5 9.5 5 11.5 5 14c0 3.5 3 6 7 6z"/></svg>
              </div>
              <h4>${LHT.escapeHtml(t('animals.emptyTitle'))}</h4>
              <p>${LHT.escapeHtml(t('animals.emptySub'))}</p>
              <button type="button" class="btn btn-primary btn-sm" id="emptyAddAnimalBtn">${LHT.escapeHtml(t('animals.btnAdd'))}</button>
            </div>
          </td>
        </tr>`;
      const btn = document.getElementById('emptyAddAnimalBtn');
      if (btn) btn.addEventListener('click', openAddModal);
      return;
    }

    tbody.innerHTML = list
      .map(
        (a) => `
      <tr>
        <td><span class="animal-code-pill">${LHT.escapeHtml(a.animal_code)}</span></td>
        <td>
          <a href="/animals/${a.id}"><strong>${LHT.escapeHtml(a.animal_name)}</strong></a>
          <div class="form-hint">${LHT.escapeHtml(t('animals.tagLabel'))}: ${LHT.escapeHtml(a.tag_number)}</div>
        </td>
        <td>${LHT.getAnimalEmoji(a.animal_type)} ${LHT.escapeHtml(window.I18N ? window.I18N.translateType(a.animal_type) : a.animal_type)}</td>
        <td>
          ${LHT.escapeHtml(a.breed)}
          <div class="form-hint">${LHT.escapeHtml(window.I18N ? window.I18N.translateGender(a.gender) : a.gender)}${a.age ? ' &bull; ' + LHT.escapeHtml(a.age) : ''}</div>
        </td>
        <td>${a.weight_kg !== null ? `${LHT.escapeHtml(a.weight_kg)} kg` : '—'}</td>
        <td>${LHT.escapeHtml(a.owner_name)}</td>
        <td>${LHT.getHealthBadge(a.health_status)}</td>
        <td>
          <div class="actions-cell">
            <a href="/animals/${a.id}" class="btn-icon" title="${LHT.escapeHtml(t('animals.titleView'))}" aria-label="${LHT.escapeHtml(t('animals.titleView'))}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
            </a>
            <button type="button" class="btn-icon" data-edit="${a.id}" title="${LHT.escapeHtml(t('animals.titleEdit'))}" aria-label="${LHT.escapeHtml(t('animals.titleEdit'))}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
            </button>
            <button type="button" class="btn-icon danger" data-delete="${a.id}" data-name="${LHT.escapeHtml(a.animal_name)}" title="${LHT.escapeHtml(t('animals.titleDelete'))}" aria-label="${LHT.escapeHtml(t('animals.titleDelete'))}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
            </button>
          </div>
        </td>
      </tr>`
      )
      .join('');

    tbody.querySelectorAll('[data-edit]').forEach((btn) => {
      btn.addEventListener('click', () => openEditModal(Number(btn.dataset.edit)));
    });
    tbody.querySelectorAll('[data-delete]').forEach((btn) => {
      btn.addEventListener('click', () => deleteAnimal(Number(btn.dataset.delete), btn.dataset.name));
    });
  }

  function openAddModal() {
    editingId = null;
    form.reset();
    LHT.hideAlert(alertEl);
    document.getElementById('animalModalTitle').textContent = t('animals.modalAddTitle');
    document.getElementById('animalSaveBtn').textContent = t('animals.btnRegister');
    form.registration_date.value = LHT.todayInputValue();
    if (window.LHT_USER) {
      form.owner_name.value = window.LHT_USER.full_name || '';
    }
    LHT.openModal('animalModal');
  }

  function openEditModal(id) {
    const animal = animalsCache.find((a) => a.id === id);
    if (!animal) return;
    editingId = id;
    LHT.hideAlert(alertEl);
    document.getElementById('animalModalTitle').textContent = t('animals.modalEditTitle', { code: animal.animal_code });
    document.getElementById('animalSaveBtn').textContent = t('common.save');

    form.animal_name.value = animal.animal_name || '';
    form.animal_type.value = animal.animal_type || 'Cow';
    form.breed.value = animal.breed || '';
    form.gender.value = animal.gender || 'Female';
    form.date_of_birth.value = animal.date_of_birth || '';
    form.age.value = animal.age || '';
    form.weight_kg.value = animal.weight_kg !== null ? animal.weight_kg : '';
    form.color.value = animal.color || '';
    form.tag_number.value = animal.tag_number || '';
    form.owner_name.value = animal.owner_name || '';
    form.health_status.value = animal.health_status || 'Healthy';
    form.registration_date.value = animal.registration_date || LHT.todayInputValue();
    form.notes.value = animal.notes || '';

    LHT.openModal('animalModal');
  }

  async function saveAnimal(e) {
    e.preventDefault();
    LHT.hideAlert(alertEl);

    const payload = {
      animal_name: form.animal_name.value.trim(),
      animal_type: form.animal_type.value,
      breed: form.breed.value.trim(),
      gender: form.gender.value,
      date_of_birth: form.date_of_birth.value,
      age: form.age.value.trim(),
      weight_kg: form.weight_kg.value,
      color: form.color.value.trim(),
      tag_number: form.tag_number.value.trim(),
      owner_name: form.owner_name.value.trim(),
      health_status: form.health_status.value,
      registration_date: form.registration_date.value,
      notes: form.notes.value.trim()
    };

    const btn = document.getElementById('animalSaveBtn');
    btn.disabled = true;

    try {
      const url = editingId ? `/api/animals/${editingId}` : '/api/animals';
      const method = editingId ? 'PUT' : 'POST';
      const res = await LHT.request(url, { method, body: payload });
      LHT.closeModal('animalModal');
      LHT.showToast(res.message || t('animals.saved'));
      await loadAnimals();
    } catch (err) {
      LHT.showAlert(alertEl, err.message || t('animals.errSave'));
    } finally {
      btn.disabled = false;
    }
  }

  async function deleteAnimal(id, name) {
    if (!LHT.confirmAction(t('animals.confirmDelete', { name }))) return;
    try {
      const res = await LHT.request(`/api/animals/${id}`, { method: 'DELETE' });
      LHT.showToast(res.message || t('animals.deleted'));
      await loadAnimals();
    } catch (err) {
      LHT.showToast(err.message || t('animals.errDelete'), 'error');
    }
  }

  document.addEventListener('lht:langchange', () => {
    renderCount();
    renderTable(animalsCache);
  });

  document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('addAnimalBtn').addEventListener('click', openAddModal);
    document.getElementById('resetAnimalFilters').addEventListener('click', () => {
      searchInput.value = '';
      typeFilter.value = '';
      statusFilter.value = '';
      loadAnimals();
    });
    searchInput.addEventListener('input', LHT.debounce(loadAnimals, 260));
    typeFilter.addEventListener('change', loadAnimals);
    statusFilter.addEventListener('change', loadAnimals);
    form.addEventListener('submit', saveAnimal);
    loadAnimals();
  });
})();
