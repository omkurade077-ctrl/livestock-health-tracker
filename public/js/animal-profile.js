/**
 * Individual Animal Profile page: displays full animal info, chronological
 * health history timeline, and vaccination history with live i18n support.
 */
(function () {
  const pathParts = window.location.pathname.split('/').filter(Boolean);
  const animalId = pathParts[pathParts.length - 1];
  let cachedProfile = null;

  const t = (key, params) => (window.I18N ? window.I18N.t(key, params) : key);

  async function loadProfile() {
    try {
      const res = await LHT.request(`/api/animals/${animalId}/profile`);
      cachedProfile = res.data;
      renderAll();
    } catch (err) {
      document.getElementById('profileContainer').innerHTML = `
        <div class="card">
          <div class="empty-state">
            <h4>${LHT.escapeHtml(t('profile.notFoundTitle'))}</h4>
            <p>${LHT.escapeHtml(err.message)}</p>
            <a href="/animals" class="btn btn-primary btn-sm">${LHT.escapeHtml(t('profile.back'))}</a>
          </div>
        </div>`;
    }
  }

  function renderAll() {
    if (!cachedProfile) return;
    const { animal, healthRecords, vaccinations } = cachedProfile;
    document.title = `${animal.animal_name} (${animal.animal_code}) — ${t('app.fullTitle')}`;
    renderHero(animal, healthRecords.length, vaccinations.length);
    renderDetails(animal);
    renderHealthTimeline(healthRecords);
    renderVaccinationsTable(vaccinations);

    const addHealthLink = document.getElementById('quickAddHealth');
    const addVacLink = document.getElementById('quickAddVaccination');
    if (addHealthLink) addHealthLink.href = `/health-records?animalId=${animal.id}`;
    if (addVacLink) addVacLink.href = `/vaccinations?animalId=${animal.id}`;

    document.getElementById('healthTabCount').textContent = healthRecords.length;
    document.getElementById('vacTabCount').textContent = vaccinations.length;
  }

  function renderHero(a, healthCount, vacCount) {
    const typeLabel = window.I18N ? window.I18N.translateType(a.animal_type) : a.animal_type;
    document.getElementById('profileHero').innerHTML = `
      <div class="profile-identity">
        <div class="profile-avatar">${LHT.getAnimalEmoji(a.animal_type)}</div>
        <div class="profile-info">
          <h2>${LHT.escapeHtml(a.animal_name)}</h2>
          <div class="profile-meta">
            <span><strong>${LHT.escapeHtml(t('animals.thId'))}:</strong> ${LHT.escapeHtml(a.animal_code)}</span>
            <span>&bull;</span>
            <span><strong>${LHT.escapeHtml(t('animals.tagLabel'))}:</strong> ${LHT.escapeHtml(a.tag_number)}</span>
            <span>&bull;</span>
            <span>${LHT.escapeHtml(typeLabel)} (${LHT.escapeHtml(a.breed)})</span>
            <span>&bull;</span>
            <span>${LHT.escapeHtml(t('profile.counts', { h: healthCount, v: vacCount }))}</span>
          </div>
        </div>
      </div>
      <div class="btn-group">
        ${LHT.getHealthBadge(a.health_status)}
        <button type="button" class="btn btn-secondary btn-sm no-print" id="printProfileBtn">${LHT.escapeHtml(t('profile.print'))}</button>
      </div>
    `;
    const printBtn = document.getElementById('printProfileBtn');
    if (printBtn) printBtn.addEventListener('click', () => window.print());
  }

  function renderDetails(a) {
    const trType = window.I18N ? window.I18N.translateType(a.animal_type) : a.animal_type;
    const trGender = window.I18N ? window.I18N.translateGender(a.gender) : a.gender;
    const trStatus = window.I18N ? window.I18N.translateHealthStatus(a.health_status) : a.health_status;

    const fields = [
      { label: t('animals.thId'), value: a.animal_code },
      { label: t('animals.fieldTag'), value: a.tag_number },
      { label: t('animals.thType'), value: trType },
      { label: t('animals.fieldBreed'), value: a.breed },
      { label: t('animals.fieldGender'), value: trGender },
      { label: t('animals.fieldAge'), value: a.age || '—' },
      { label: t('animals.fieldDob'), value: LHT.formatDate(a.date_of_birth) },
      { label: t('animals.thWeight'), value: a.weight_kg !== null ? `${a.weight_kg} kg` : '—' },
      { label: t('animals.fieldColor'), value: a.color || '—' },
      { label: t('animals.fieldOwner'), value: a.owner_name },
      { label: t('animals.thHealthStatus'), value: trStatus },
      { label: t('profile.registeredOn'), value: LHT.formatDate(a.registration_date) }
    ];

    document.getElementById('animalDetailsGrid').innerHTML = fields
      .map(
        (f) => `
      <div class="detail-box">
        <div class="detail-box-label">${LHT.escapeHtml(f.label)}</div>
        <div class="detail-box-value">${LHT.escapeHtml(f.value)}</div>
      </div>`
      )
      .join('');

    const notesEl = document.getElementById('animalNotesBox');
    if (notesEl) {
      notesEl.textContent = a.notes || t('profile.noNotes');
    }
  }

  function renderHealthTimeline(records) {
    const container = document.getElementById('healthTimelineContainer');
    if (!records.length) {
      container.innerHTML = `
        <div class="empty-state">
          <h4>${LHT.escapeHtml(t('profile.noHealthTitle'))}</h4>
          <p>${LHT.escapeHtml(t('profile.noHealthSub'))}</p>
          <a href="/health-records?animalId=${animalId}" class="btn btn-primary btn-sm">${LHT.escapeHtml(t('profile.quickAddHealth'))}</a>
        </div>`;
      return;
    }

    container.innerHTML = `
      <div class="timeline">
        ${records
          .map(
            (r) => `
          <div class="timeline-item">
            <div class="timeline-dot"></div>
            <div class="timeline-card">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;margin-bottom:10px;">
                <div>
                  <strong style="font-size:15px">${LHT.escapeHtml(r.disease_name || t('profile.generalExam'))}</strong>
                  <div class="form-hint">${LHT.formatDate(r.examination_date)} &bull; ${LHT.escapeHtml(r.doctor_name)}</div>
                </div>
                ${LHT.getHealthBadge(r.health_status)}
              </div>
              <div class="form-grid" style="font-size:13px;gap:10px">
                <div><strong>${LHT.escapeHtml(t('health.fieldSymptoms'))}:</strong> ${LHT.escapeHtml(r.symptoms)}</div>
                <div><strong>${LHT.escapeHtml(t('health.fieldDiagnosis'))}:</strong> ${LHT.escapeHtml(r.diagnosis)}</div>
                <div><strong>${LHT.escapeHtml(t('health.fieldTreatment'))}:</strong> ${LHT.escapeHtml(r.treatment_given)}</div>
                <div><strong>${LHT.escapeHtml(t('health.fieldMedicines'))}:</strong> ${LHT.escapeHtml(r.medicines_prescribed || '—')}</div>
              </div>
              ${r.next_checkup_date ? `<div class="form-hint" style="margin-top:8px"><strong>${LHT.escapeHtml(t('profile.nextCheckup'))}:</strong> ${LHT.formatDate(r.next_checkup_date)}</div>` : ''}
              ${r.additional_notes ? `<div class="form-hint" style="margin-top:4px"><strong>${LHT.escapeHtml(t('common.notes'))}:</strong> ${LHT.escapeHtml(r.additional_notes)}</div>` : ''}
            </div>
          </div>`
          )
          .join('')}
      </div>`;
  }

  function renderVaccinationsTable(records) {
    const tbody = document.getElementById('profileVacBody');
    if (!records.length) {
      tbody.innerHTML = `
        <tr>
          <td colspan="7">
            <div class="empty-state">
              <h4>${LHT.escapeHtml(t('profile.noVacTitle'))}</h4>
              <p>${LHT.escapeHtml(t('profile.noVacSub'))}</p>
              <a href="/vaccinations?animalId=${animalId}" class="btn btn-primary btn-sm">${LHT.escapeHtml(t('profile.quickAddVac'))}</a>
            </div>
          </td>
        </tr>`;
      return;
    }

    tbody.innerHTML = records
      .map(
        (v) => `
      <tr>
        <td><strong>${LHT.escapeHtml(v.vaccine_name)}</strong></td>
        <td>${LHT.escapeHtml(v.disease_prevented)}</td>
        <td>${LHT.formatDate(v.vaccination_date)}</td>
        <td>${LHT.formatDate(v.next_due_date)}</td>
        <td>${LHT.escapeHtml(v.vaccine_dose)}</td>
        <td>${LHT.escapeHtml(v.doctor_name)}</td>
        <td>${LHT.getVaccinationBadge(v.vaccination_status)}</td>
      </tr>`
      )
      .join('');
  }

  function bindTabs() {
    const buttons = document.querySelectorAll('.tab-btn');
    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        buttons.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        const target = btn.dataset.tab;
        document.querySelectorAll('[data-tab-panel]').forEach((panel) => {
          panel.style.display = panel.dataset.tabPanel === target ? 'block' : 'none';
        });
      });
    });
  }

  document.addEventListener('lht:langchange', renderAll);
  document.addEventListener('DOMContentLoaded', () => {
    bindTabs();
    loadProfile();
  });
})();
