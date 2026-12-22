/**
 * Settings page controller: update user profile, reminder preferences,
 * preferred language (instant + MySQL persisted), and password.
 */
(function () {
  const t = (key, params) => (window.I18N ? window.I18N.t(key, params) : key);

  const profileForm = document.getElementById('profileForm');
  const profileAlert = document.getElementById('profileAlert');
  const passwordForm = document.getElementById('passwordForm');
  const passwordAlert = document.getElementById('passwordAlert');
  const langSelect = document.getElementById('preferred_language');

  function populateProfile(user) {
    if (!user) return;
    profileForm.full_name.value = user.full_name || '';
    profileForm.email.value = user.email || '';
    profileForm.phone_number.value = user.phone_number || '';
    profileForm.village.value = user.village || '';
    profileForm.district.value = user.district || '';
    profileForm.reminder_days_before.value = user.reminder_days_before || 7;
    if (langSelect) {
      langSelect.value = user.preferred_language || (window.I18N ? window.I18N.getLanguage() : 'en');
    }
  }

  document.addEventListener('lht:ready', (e) => {
    populateProfile(e.detail);
  });

  document.addEventListener('DOMContentLoaded', () => {
    if (window.LHT_USER) populateProfile(window.LHT_USER);

    // Apply preferred language immediately when changed in Settings dropdown
    if (langSelect) {
      langSelect.addEventListener('change', () => {
        if (window.I18N) {
          window.I18N.setLanguage(langSelect.value, { persist: true, notify: true });
        }
      });
    }

    profileForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      LHT.hideAlert(profileAlert);
      const btn = document.getElementById('saveProfileBtn');
      btn.disabled = true;

      const selectedLang = langSelect ? langSelect.value : 'en';

      try {
        const res = await LHT.request('/api/auth/profile', {
          method: 'PUT',
          body: {
            full_name: profileForm.full_name.value.trim(),
            phone_number: profileForm.phone_number.value.trim(),
            village: profileForm.village.value.trim(),
            district: profileForm.district.value.trim(),
            reminder_days_before: Number(profileForm.reminder_days_before.value || 7),
            preferred_language: selectedLang
          }
        });

        if (window.I18N && window.I18N.getLanguage() !== selectedLang) {
          await window.I18N.setLanguage(selectedLang, { persist: false, notify: false });
        }
        if (window.LHT_USER && res.data) {
          window.LHT_USER = res.data;
        }

        LHT.showAlert(profileAlert, res.message || t('set.profileSaved'), 'success');
        LHT.showToast(t('set.profileSaved'));
        if (res.data) {
          const nameEl = document.getElementById('topbarUserName');
          const locEl = document.getElementById('topbarUserLoc');
          const avatarEl = document.getElementById('topbarUserAvatar');
          if (nameEl) nameEl.textContent = res.data.full_name;
          if (locEl) locEl.textContent = `${res.data.village}, ${res.data.district}`;
          if (avatarEl) avatarEl.textContent = LHT.initials(res.data.full_name);
        }
      } catch (err) {
        LHT.showAlert(profileAlert, err.message || t('set.profileErr'));
      } finally {
        btn.disabled = false;
      }
    });

    passwordForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      LHT.hideAlert(passwordAlert);
      const btn = document.getElementById('changePasswordBtn');
      btn.disabled = true;

      try {
        const res = await LHT.request('/api/auth/password', {
          method: 'PUT',
          body: {
            current_password: passwordForm.current_password.value,
            new_password: passwordForm.new_password.value,
            confirm_password: passwordForm.confirm_password.value
          }
        });
        passwordForm.reset();
        LHT.showAlert(passwordAlert, res.message || t('set.passwordSaved'), 'success');
        LHT.showToast(t('set.passwordSaved'));
      } catch (err) {
        LHT.showAlert(passwordAlert, err.message || t('set.passwordErr'));
      } finally {
        btn.disabled = false;
      }
    });
  });
})();
