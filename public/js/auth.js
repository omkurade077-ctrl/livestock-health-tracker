/**
 * Authentication pages controller (Login & Register) with live i18n support.
 */
document.addEventListener('DOMContentLoaded', () => {
  const t = (key, params) => (window.I18N ? window.I18N.t(key, params) : key);

  function syncPasswordToggleLabels() {
    document.querySelectorAll('.password-toggle').forEach((btn) => {
      const targetId = btn.getAttribute('data-target');
      const input = document.getElementById(targetId);
      if (!input) return;
      btn.textContent = input.type === 'password' ? t('common.show') : t('common.hide');
    });
  }

  // Password visibility toggles
  document.querySelectorAll('.password-toggle').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-target');
      const input = document.getElementById(targetId);
      if (!input) return;
      const isPassword = input.type === 'password';
      input.type = isPassword ? 'text' : 'password';
      btn.textContent = isPassword ? t('common.hide') : t('common.show');
    });
  });

  document.addEventListener('lht:langchange', syncPasswordToggleLabels);

  // Login Form
  const loginForm = document.getElementById('loginForm');
  if (loginForm) {
    const alertEl = document.getElementById('authAlert');
    const submitBtn = document.getElementById('loginSubmitBtn');

    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      LHT.hideAlert(alertEl);

      const email = loginForm.email.value.trim();
      const password = loginForm.password.value;

      if (!email || !password) {
        return LHT.showAlert(alertEl, t('auth.errEmailPass'));
      }

      submitBtn.disabled = true;
      submitBtn.textContent = t('auth.signingIn');

      try {
        const res = await LHT.request('/api/auth/login', {
          method: 'POST',
          body: { email, password }
        });
        if (res.data && res.data.preferred_language && window.I18N) {
          localStorage.setItem('lht_preferred_language', res.data.preferred_language);
        }
        LHT.showAlert(alertEl, t('auth.loginSuccess'), 'success');
        window.location.href = '/dashboard';
      } catch (err) {
        LHT.showAlert(alertEl, err.message || t('auth.errLoginFailed'));
        submitBtn.disabled = false;
        submitBtn.textContent = t('auth.signIn');
      }
    });
  }

  // Register Form
  const registerForm = document.getElementById('registerForm');
  if (registerForm) {
    const alertEl = document.getElementById('authAlert');
    const submitBtn = document.getElementById('registerSubmitBtn');

    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      LHT.hideAlert(alertEl);

      const payload = {
        full_name: registerForm.full_name.value.trim(),
        email: registerForm.email.value.trim(),
        phone_number: registerForm.phone_number.value.trim(),
        village: registerForm.village.value.trim(),
        district: registerForm.district.value.trim(),
        password: registerForm.password.value,
        confirm_password: registerForm.confirm_password.value,
        preferred_language: window.I18N ? window.I18N.getLanguage() : 'en'
      };

      if (payload.full_name.length < 2) {
        return LHT.showAlert(alertEl, t('auth.errFullName'));
      }
      if (payload.password.length < 8) {
        return LHT.showAlert(alertEl, t('auth.errPasswordLen'));
      }
      if (payload.password !== payload.confirm_password) {
        return LHT.showAlert(alertEl, t('auth.errPasswordMatch'));
      }

      submitBtn.disabled = true;
      submitBtn.textContent = t('auth.creatingAccount');

      try {
        const res = await LHT.request('/api/auth/register', {
          method: 'POST',
          body: payload
        });
        LHT.showAlert(alertEl, res.message || t('auth.regSuccess'), 'success');
        window.location.href = '/dashboard';
      } catch (err) {
        LHT.showAlert(alertEl, err.message || t('auth.errRegFailed'));
        submitBtn.disabled = false;
        submitBtn.textContent = t('auth.createAccount');
      }
    });
  }
});
