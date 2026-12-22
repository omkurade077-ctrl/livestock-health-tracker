/**
 * Shared frontend API wrapper, escaping, formatting, modal, and toast utilities.
 */
(function () {
  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function tr(key, params) {
    return window.I18N ? window.I18N.t(key, params) : key;
  }

  function formatDate(dateStr) {
    if (!dateStr) return '—';
    const clean = String(dateStr).slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) return escapeHtml(dateStr);
    const [y, m, d] = clean.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    const locale = window.I18N ? window.I18N.getLocale() : 'en-IN';
    return dt.toLocaleDateString(locale, { day: '2-digit', month: 'short', year: 'numeric' });
  }

  function formatDateTime(dateTimeStr) {
    if (!dateTimeStr) return '—';
    const dt = new Date(dateTimeStr.replace(' ', 'T'));
    if (Number.isNaN(dt.getTime())) return escapeHtml(dateTimeStr);
    const locale = window.I18N ? window.I18N.getLocale() : 'en-IN';
    return dt.toLocaleString(locale, {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function todayInputValue() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function getHealthBadge(status) {
    const s = String(status || '').trim();
    const label = window.I18N ? window.I18N.translateHealthStatus(s) : s;
    if (s === 'Healthy' || s === 'Recovered') {
      return `<span class="badge badge-green">${escapeHtml(label)}</span>`;
    }
    if (s === 'Under Treatment') {
      return `<span class="badge badge-yellow">${escapeHtml(label)}</span>`;
    }
    if (s === 'Sick') {
      return `<span class="badge badge-red">${escapeHtml(label)}</span>`;
    }
    return `<span class="badge badge-blue">${escapeHtml(label || '—')}</span>`;
  }

  function getVaccinationBadge(status) {
    const s = String(status || '').trim();
    const label = window.I18N ? window.I18N.translateVacStatus(s) : s;
    if (s === 'Completed') {
      return `<span class="badge badge-green">${escapeHtml(label)}</span>`;
    }
    if (s === 'Upcoming') {
      return `<span class="badge badge-yellow">${escapeHtml(label)}</span>`;
    }
    if (s === 'Overdue') {
      return `<span class="badge badge-red">${escapeHtml(label)}</span>`;
    }
    return `<span class="badge badge-blue">${escapeHtml(label || '—')}</span>`;
  }

  function ensureToastContainer() {
    let container = document.getElementById('toastContainer');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toastContainer';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }
    return container;
  }

  function showToast(message, type = 'success', duration = 3800) {
    const container = ensureToastContainer();
    const toast = document.createElement('div');
    toast.className = `toast ${type === 'error' ? 'error' : type === 'warning' ? 'warning' : ''}`;
    toast.innerHTML = `
      <span>${escapeHtml(message)}</span>
      <button type="button" class="toast-close" aria-label="Close">&times;</button>
    `;
    toast.querySelector('.toast-close').addEventListener('click', () => toast.remove());
    container.appendChild(toast);
    if (duration > 0) {
      setTimeout(() => toast.remove(), duration);
    }
  }

  function showAlert(el, message, type = 'error') {
    if (!el) return;
    el.className = `alert alert-${type} show`;
    el.textContent = message;
  }

  function hideAlert(el) {
    if (!el) return;
    el.className = 'alert';
    el.textContent = '';
  }

  function openModal(id) {
    const el = document.getElementById(id);
    if (el) {
      el.classList.add('open');
      document.body.style.overflow = 'hidden';
    }
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) {
      el.classList.remove('open');
      document.body.style.overflow = '';
    }
  }

  function bindModalCloseHandlers() {
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        closeModal(btn.getAttribute('data-close-modal'));
      });
    });
    document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) {
          backdrop.classList.remove('open');
          document.body.style.overflow = '';
        }
      });
    });
  }

  async function request(url, options = {}) {
    const config = {
      method: options.method || 'GET',
      headers: {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...(options.headers || {})
      },
      credentials: 'same-origin'
    };
    if (options.body) {
      config.body = typeof options.body === 'string' ? options.body : JSON.stringify(options.body);
    }

    const res = await fetch(url, config);
    const contentType = res.headers.get('content-type') || '';
    const payload = contentType.includes('application/json') ? await res.json() : null;

    if (res.status === 401 && !url.includes('/api/auth/login') && !url.includes('/api/auth/register')) {
      window.location.href = '/login';
      throw new Error('Authentication required');
    }

    if (!res.ok || (payload && payload.success === false)) {
      const rawMsg = (payload && payload.message) || `Request failed (${res.status})`;
      const msg = window.I18N ? window.I18N.translateServerMessage(rawMsg) : rawMsg;
      const error = new Error(msg);
      error.status = res.status;
      throw error;
    }

    if (payload && payload.message && window.I18N) {
      payload.message = window.I18N.translateServerMessage(payload.message);
    }

    return payload;
  }

  function debounce(fn, delay = 260) {
    let timer;
    return function (...args) {
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), delay);
    };
  }

  function initials(name) {
    if (!name) return 'U';
    return String(name)
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0] ? p[0].toUpperCase() : '')
      .join('');
  }

  function renderLoading(colspan = 6, text = null) {
    const label = text || tr('common.loadingRecords');
    return `<tr><td colspan="${colspan}"><div class="loading-box"><div class="spinner"></div><span>${escapeHtml(label)}</span></div></td></tr>`;
  }

  function getAnimalEmoji(type) {
    const map = {
      Cow: '🐄',
      Buffalo: '🐃',
      Goat: '🐐',
      Sheep: '🐑',
      Poultry: '🐔',
      Other: '🐾'
    };
    return map[type] || '🐾';
  }

  function confirmAction(message) {
    return window.confirm(message);
  }

  window.LHT = {
    escapeHtml,
    formatDate,
    formatDateTime,
    todayInputValue,
    getHealthBadge,
    getVaccinationBadge,
    showToast,
    showAlert,
    hideAlert,
    openModal,
    closeModal,
    bindModalCloseHandlers,
    request,
    debounce,
    initials,
    renderLoading,
    getAnimalEmoji,
    confirmAction
  };
})();
