/**
 * Shared Dashboard Layout Initializer:
 * Injects the sidebar & topbar (with visible English / ಕನ್ನಡ switcher) consistently
 * across all authenticated views, loads the logged-in user profile and saved language
 * from MySQL, updates live reminder badges, and handles logout.
 */
(function () {
  const ICONS = {
    dashboard: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/></svg>',
    animals: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20c4 0 7-2.5 7-6 0-2.5-1.5-4.5-3.5-5.5L14 5l-2 2-2-2-1.5 3.5C6.5 9.5 5 11.5 5 14c0 3.5 3 6 7 6z"/><circle cx="9.5" cy="13" r="1"/><circle cx="14.5" cy="13" r="1"/></svg>',
    health: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>',
    vaccinations: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m18 2 4 4"/><path d="m17 7 3-3"/><path d="M19 9 8.7 19.3c-1 1-2.5 1-3.4 0l-.6-.6c-1-1-1-2.5 0-3.4L15 5"/><path d="m9 11 4 4"/><path d="m5 19-3 3"/><path d="m14 4 6 6"/></svg>',
    reminders: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>',
    doctors: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.8 2.3A.3.3 0 1 0 5 2H4a2 2 0 0 0-2 2v5a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6V4a2 2 0 0 0-2-2h-1a.2.2 0 1 0 .3.3"/><path d="M8 15v1a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6v-4"/><circle cx="20" cy="10" r="2"/></svg>',
    reports: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/></svg>',
    settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
    logout: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/></svg>'
  };

  const NAV_ITEMS = [
    { key: 'dashboard', labelKey: 'nav.dashboard', href: '/dashboard', icon: ICONS.dashboard },
    { key: 'animals', labelKey: 'nav.animals', href: '/animals', icon: ICONS.animals },
    { key: 'health-records', labelKey: 'nav.healthRecords', href: '/health-records', icon: ICONS.health },
    { key: 'vaccinations', labelKey: 'nav.vaccinations', href: '/vaccinations', icon: ICONS.vaccinations },
    { key: 'reminders', labelKey: 'nav.reminders', href: '/reminders', icon: ICONS.reminders, hasBadge: true },
    { key: 'doctors', labelKey: 'nav.doctors', href: '/doctors', icon: ICONS.doctors },
    { key: 'reports', labelKey: 'nav.reports', href: '/reports', icon: ICONS.reports },
    { key: 'settings', labelKey: 'nav.settings', href: '/settings', icon: ICONS.settings }
  ];

  function updateDateChip() {
    const chip = document.getElementById('topbarDateChip');
    if (!chip) return;
    const locale = window.I18N ? window.I18N.getLocale() : 'en-IN';
    chip.textContent = new Date().toLocaleDateString(locale, {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  }

  async function initLayout() {
    const activePage = document.body.dataset.page || 'dashboard';
    const headingKey = document.body.dataset.i18nHeading || '';
    const fallbackTitle = document.body.dataset.title || 'Dashboard';

    const sidebarEl = document.getElementById('sidebarMount');
    const topbarEl = document.getElementById('topbarMount');

    const t = (key) => (window.I18N ? window.I18N.t(key) : key);

    if (sidebarEl) {
      sidebarEl.innerHTML = `
        <div class="sidebar-overlay" id="sidebarOverlay"></div>
        <aside class="sidebar" id="appSidebar">
          <div class="sidebar-brand">
            <img src="/images/logo.svg" alt="Livestock Health Tracker Logo">
            <div class="brand-text">
              <div class="brand-title" data-i18n="app.name">${LHT.escapeHtml(t('app.name'))}</div>
              <div class="brand-subtitle" data-i18n="app.tagline">${LHT.escapeHtml(t('app.tagline'))}</div>
            </div>
          </div>
          <nav class="sidebar-nav" aria-label="Main navigation">
            <div class="nav-section-label" data-i18n="nav.section">${LHT.escapeHtml(t('nav.section'))}</div>
            ${NAV_ITEMS.map(
              (item) => `
              <a href="${item.href}" class="nav-link ${activePage === item.key ? 'active' : ''}">
                ${item.icon}
                <span data-i18n="${item.labelKey}">${LHT.escapeHtml(t(item.labelKey))}</span>
                ${item.hasBadge ? '<span class="nav-badge" id="sidebarReminderBadge">0</span>' : ''}
              </a>`
            ).join('')}
          </nav>
          <div class="sidebar-footer">
            <button type="button" class="nav-link logout-btn" id="logoutBtn">
              ${ICONS.logout}
              <span data-i18n="nav.logout">${LHT.escapeHtml(t('nav.logout'))}</span>
            </button>
          </div>
        </aside>
      `;
    }

    if (topbarEl) {
      const switcherHtml = window.I18N ? window.I18N.renderSwitcherHtml('topbar-lang-switcher') : '';
      topbarEl.innerHTML = `
        <header class="topbar">
          <div class="topbar-left">
            <button type="button" class="mobile-menu-btn" id="mobileMenuBtn" data-i18n-aria="common.openMenu" aria-label="${LHT.escapeHtml(t('common.openMenu'))}">
              ${ICONS.menu}
            </button>
            <h1 class="page-heading" ${headingKey ? `data-i18n="${headingKey}"` : ''}>${LHT.escapeHtml(headingKey ? t(headingKey) : fallbackTitle)}</h1>
          </div>
          <div class="topbar-right">
            ${switcherHtml}
            <span class="date-chip" id="topbarDateChip"></span>
            <a href="/reminders" class="icon-btn" data-i18n-title="page.reminders.heading" data-i18n-aria="page.reminders.heading" title="${LHT.escapeHtml(t('page.reminders.heading'))}" aria-label="${LHT.escapeHtml(t('page.reminders.heading'))}">
              ${ICONS.reminders}
              <span class="dot-badge" id="topbarReminderBadge">0</span>
            </a>
            <a href="/settings" class="user-chip" id="topbarUserChip">
              <div class="user-avatar" id="topbarUserAvatar">U</div>
              <div class="user-meta">
                <div class="user-name" id="topbarUserName" data-i18n="common.loading">${LHT.escapeHtml(t('common.loading'))}</div>
                <div class="user-loc" id="topbarUserLoc" data-i18n="common.farmAccount">${LHT.escapeHtml(t('common.farmAccount'))}</div>
              </div>
            </a>
          </div>
        </header>
      `;
      updateDateChip();
    }

    if (window.I18N) {
      window.I18N.bindSwitchers(document);
      window.I18N.applyTranslations(document);
    }

    document.addEventListener('lht:langchange', () => {
      updateDateChip();
    });

    // Mobile drawer toggle
    const menuBtn = document.getElementById('mobileMenuBtn');
    const sidebar = document.getElementById('appSidebar');
    const overlay = document.getElementById('sidebarOverlay');
    if (menuBtn && sidebar && overlay) {
      menuBtn.addEventListener('click', () => {
        sidebar.classList.toggle('open');
        overlay.classList.toggle('open');
      });
      overlay.addEventListener('click', () => {
        sidebar.classList.remove('open');
        overlay.classList.remove('open');
      });
    }

    // Logout handler
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', async () => {
        try {
          await LHT.request('/api/auth/logout', { method: 'POST' });
          window.location.href = '/login';
        } catch (err) {
          LHT.showToast(err.message || t('auth.errLogout'), 'error');
        }
      });
    }

    LHT.bindModalCloseHandlers();

    // Load authenticated user info, sync preferred_language from MySQL, and reminder badges
    try {
      const [meRes, remRes] = await Promise.all([
        LHT.request('/api/auth/me'),
        LHT.request('/api/reminders')
      ]);

      window.LHT_USER = meRes.data;
      const savedLang = meRes.data && meRes.data.preferred_language;
      if (savedLang && window.I18N && savedLang !== window.I18N.getLanguage()) {
        await window.I18N.setLanguage(savedLang, { persist: false, notify: false });
      }

      const nameEl = document.getElementById('topbarUserName');
      const locEl = document.getElementById('topbarUserLoc');
      const avatarEl = document.getElementById('topbarUserAvatar');
      if (nameEl) nameEl.textContent = meRes.data.full_name;
      if (locEl) locEl.textContent = `${meRes.data.village}, ${meRes.data.district}`;
      if (avatarEl) avatarEl.textContent = LHT.initials(meRes.data.full_name);

      updateReminderBadges(remRes.data.counts.overdue + remRes.data.counts.due7Days);
      document.dispatchEvent(new CustomEvent('lht:ready', { detail: meRes.data }));
    } catch (err) {
      console.error('Layout init error:', err.message);
    }
  }

  function updateReminderBadges(count) {
    const sideBadge = document.getElementById('sidebarReminderBadge');
    const topBadge = document.getElementById('topbarReminderBadge');
    [sideBadge, topBadge].forEach((badge) => {
      if (!badge) return;
      if (count > 0) {
        badge.textContent = count > 99 ? '99+' : String(count);
        badge.classList.add('visible');
      } else {
        badge.textContent = '0';
        badge.classList.remove('visible');
      }
    });
  }

  window.LHT_updateReminderBadges = updateReminderBadges;
  document.addEventListener('DOMContentLoaded', initLayout);
})();
