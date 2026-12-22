/**
 * Authentication pages controller (Login & Register).
 */
document.addEventListener('DOMContentLoaded', () => {
  // Password visibility toggles
  document.querySelectorAll('.password-toggle').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-target');
      const input = document.getElementById(targetId);
      if (!input) return;
      const isPassword = input.type === 'password';
      input.type = isPassword ? 'text' : 'password';
      btn.textContent = isPassword ? 'Hide' : 'Show';
    });
  });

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
        return LHT.showAlert(alertEl, 'Please enter both your email address and password.');
      }

      submitBtn.disabled = true;
      submitBtn.textContent = 'Signing in...';

      try {
        await LHT.request('/api/auth/login', {
          method: 'POST',
          body: { email, password }
        });
        LHT.showAlert(alertEl, 'Login successful! Redirecting to dashboard...', 'success');
        window.location.href = '/dashboard';
      } catch (err) {
        LHT.showAlert(alertEl, err.message || 'Invalid email or password.');
        submitBtn.disabled = false;
        submitBtn.textContent = 'Sign In';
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
        confirm_password: registerForm.confirm_password.value
      };

      if (payload.full_name.length < 2) {
        return LHT.showAlert(alertEl, 'Please enter your full name.');
      }
      if (payload.password.length < 8) {
        return LHT.showAlert(alertEl, 'Password must be at least 8 characters long.');
      }
      if (payload.password !== payload.confirm_password) {
        return LHT.showAlert(alertEl, 'Password and confirm password do not match.');
      }

      submitBtn.disabled = true;
      submitBtn.textContent = 'Creating account...';

      try {
        const res = await LHT.request('/api/auth/register', {
          method: 'POST',
          body: payload
        });
        LHT.showAlert(alertEl, res.message || 'Registration successful!', 'success');
        window.location.href = '/dashboard';
      } catch (err) {
        LHT.showAlert(alertEl, err.message || 'Registration failed. Please check your details.');
        submitBtn.disabled = false;
        submitBtn.textContent = 'Create Account';
      }
    });
  }
});
