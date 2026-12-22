/**
 * Settings page controller: update user profile, reminder preferences, and password.
 */
(function () {
  const profileForm = document.getElementById('profileForm');
  const profileAlert = document.getElementById('profileAlert');
  const passwordForm = document.getElementById('passwordForm');
  const passwordAlert = document.getElementById('passwordAlert');

  function populateProfile(user) {
    if (!user) return;
    profileForm.full_name.value = user.full_name || '';
    profileForm.email.value = user.email || '';
    profileForm.phone_number.value = user.phone_number || '';
    profileForm.village.value = user.village || '';
    profileForm.district.value = user.district || '';
    profileForm.reminder_days_before.value = user.reminder_days_before || 7;
  }

  document.addEventListener('lht:ready', (e) => {
    populateProfile(e.detail);
  });

  document.addEventListener('DOMContentLoaded', () => {
    if (window.LHT_USER) populateProfile(window.LHT_USER);

    profileForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      LHT.hideAlert(profileAlert);
      const btn = document.getElementById('saveProfileBtn');
      btn.disabled = true;

      try {
        const res = await LHT.request('/api/auth/profile', {
          method: 'PUT',
          body: {
            full_name: profileForm.full_name.value.trim(),
            phone_number: profileForm.phone_number.value.trim(),
            village: profileForm.village.value.trim(),
            district: profileForm.district.value.trim(),
            reminder_days_before: Number(profileForm.reminder_days_before.value || 7)
          }
        });
        LHT.showAlert(profileAlert, res.message || 'Profile updated.', 'success');
        LHT.showToast('Profile settings saved.');
        if (res.data) {
          const nameEl = document.getElementById('topbarUserName');
          const locEl = document.getElementById('topbarUserLoc');
          const avatarEl = document.getElementById('topbarUserAvatar');
          if (nameEl) nameEl.textContent = res.data.full_name;
          if (locEl) locEl.textContent = `${res.data.village}, ${res.data.district}`;
          if (avatarEl) avatarEl.textContent = LHT.initials(res.data.full_name);
        }
      } catch (err) {
        LHT.showAlert(profileAlert, err.message || 'Failed to update profile.');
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
        LHT.showAlert(passwordAlert, res.message || 'Password updated.', 'success');
        LHT.showToast('Password updated successfully.');
      } catch (err) {
        LHT.showAlert(passwordAlert, err.message || 'Failed to update password.');
      } finally {
        btn.disabled = false;
      }
    });
  });
})();
