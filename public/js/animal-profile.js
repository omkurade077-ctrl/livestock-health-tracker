/**
 * Individual Animal Profile page: displays full animal info, chronological
 * health history timeline, and vaccination history.
 */
(function () {
  const pathParts = window.location.pathname.split('/').filter(Boolean);
  const animalId = pathParts[pathParts.length - 1];

  async function loadProfile() {
    try {
      const res = await LHT.request(`/api/animals/${animalId}/profile`);
      const { animal, healthRecords, vaccinations } = res.data;

      document.title = `${animal.animal_name} (${animal.animal_code}) — Livestock Health Tracker`;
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
    } catch (err) {
      document.getElementById('profileContainer').innerHTML = `
        <div class="card">
          <div class="empty-state">
            <h4>Animal not found</h4>
            <p>${LHT.escapeHtml(err.message)}</p>
            <a href="/animals" class="btn btn-primary btn-sm">Back to Animals</a>
          </div>
        </div>`;
    }
  }

  function renderHero(a, healthCount, vacCount) {
    document.getElementById('profileHero').innerHTML = `
      <div class="profile-identity">
        <div class="profile-avatar">${LHT.getAnimalEmoji(a.animal_type)}</div>
        <div class="profile-info">
          <h2>${LHT.escapeHtml(a.animal_name)}</h2>
          <div class="profile-meta">
            <span><strong>ID:</strong> ${LHT.escapeHtml(a.animal_code)}</span>
            <span>&bull;</span>
            <span><strong>Tag:</strong> ${LHT.escapeHtml(a.tag_number)}</span>
            <span>&bull;</span>
            <span>${LHT.escapeHtml(a.animal_type)} (${LHT.escapeHtml(a.breed)})</span>
            <span>&bull;</span>
            <span>${healthCount} Checkups &bull; ${vacCount} Vaccines</span>
          </div>
        </div>
      </div>
      <div class="btn-group">
        ${LHT.getHealthBadge(a.health_status)}
        <button type="button" class="btn btn-secondary btn-sm no-print" id="printProfileBtn">Print Profile</button>
      </div>
    `;
    const printBtn = document.getElementById('printProfileBtn');
    if (printBtn) printBtn.addEventListener('click', () => window.print());
  }

  function renderDetails(a) {
    const fields = [
      { label: 'Animal ID', value: a.animal_code },
      { label: 'Tag Number', value: a.tag_number },
      { label: 'Type', value: a.animal_type },
      { label: 'Breed', value: a.breed },
      { label: 'Gender', value: a.gender },
      { label: 'Age', value: a.age || '—' },
      { label: 'Date of Birth', value: LHT.formatDate(a.date_of_birth) },
      { label: 'Weight', value: a.weight_kg !== null ? `${a.weight_kg} kg` : '—' },
      { label: 'Color', value: a.color || '—' },
      { label: 'Owner Name', value: a.owner_name },
      { label: 'Health Status', value: a.health_status },
      { label: 'Registered On', value: LHT.formatDate(a.registration_date) }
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
      notesEl.textContent = a.notes || 'No additional notes recorded for this animal.';
    }
  }

  function renderHealthTimeline(records) {
    const container = document.getElementById('healthTimelineContainer');
    if (!records.length) {
      container.innerHTML = `
        <div class="empty-state">
          <h4>No health history yet</h4>
          <p>Medical examinations and treatments for this animal will appear chronologically here.</p>
          <a href="/health-records?animalId=${animalId}" class="btn btn-primary btn-sm">+ Add Health Record</a>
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
                  <strong style="font-size:15px">${LHT.escapeHtml(r.disease_name || 'Medical Examination')}</strong>
                  <div class="form-hint">${LHT.formatDate(r.examination_date)} &bull; Dr. ${LHT.escapeHtml(r.doctor_name)}</div>
                </div>
                ${LHT.getHealthBadge(r.health_status)}
              </div>
              <div class="form-grid" style="font-size:13px;gap:10px">
                <div><strong>Symptoms:</strong> ${LHT.escapeHtml(r.symptoms)}</div>
                <div><strong>Diagnosis:</strong> ${LHT.escapeHtml(r.diagnosis)}</div>
                <div><strong>Treatment:</strong> ${LHT.escapeHtml(r.treatment_given)}</div>
                <div><strong>Medicines:</strong> ${LHT.escapeHtml(r.medicines_prescribed || '—')}</div>
              </div>
              ${r.next_checkup_date ? `<div class="form-hint" style="margin-top:8px"><strong>Next Checkup:</strong> ${LHT.formatDate(r.next_checkup_date)}</div>` : ''}
              ${r.additional_notes ? `<div class="form-hint" style="margin-top:4px"><strong>Notes:</strong> ${LHT.escapeHtml(r.additional_notes)}</div>` : ''}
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
              <h4>No vaccination records yet</h4>
              <p>Record vaccines administered to this animal to track future due dates.</p>
              <a href="/vaccinations?animalId=${animalId}" class="btn btn-primary btn-sm">+ Add Vaccination</a>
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

  document.addEventListener('DOMContentLoaded', () => {
    bindTabs();
    loadProfile();
  });
})();
