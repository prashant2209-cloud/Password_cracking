/**
 * auth.js — Auth state management: login, signup, logout, session restore.
 * Updates the navbar to show username/logout when logged in.
 */

const auth = {
  token: null,
  user:  null,

  /** Called once at app start to restore session from localStorage */
  async init() {
    const token = localStorage.getItem('token');
    if (!token) return;
    auth.token = token;
    try {
      auth.user = await api.me();
      auth._updateUI();
    } catch {
      auth.logout(); // Token expired or invalid
    }
  },

  async login(username, password) {
    const data = await api.login(username, password);
    auth.token = data.access_token;
    localStorage.setItem('token', auth.token);
    auth.user = await api.me();
    auth._updateUI();
    return auth.user;
  },

  async signup(username, email, password) {
    const user = await api.signup({ username, email, password });
    // Auto-login after signup
    return auth.login(username, password);
  },

  logout() {
    auth.token = null;
    auth.user  = null;
    localStorage.removeItem('token');
    auth._updateUI();
  },

  isLoggedIn() {
    return !!auth.token && !!auth.user;
  },

  _updateUI() {
    const badge   = document.getElementById('user-badge');
    const userTxt = document.getElementById('user-name');
    const loginBtn   = document.getElementById('btn-show-login');
    const signupBtn  = document.getElementById('btn-show-signup');
    const logoutBtn  = document.getElementById('btn-logout');

    if (auth.isLoggedIn()) {
      badge.style.display    = 'flex';
      loginBtn.style.display = 'none';
      signupBtn.style.display= 'none';
      logoutBtn.style.display= 'inline-flex';
      if (userTxt) userTxt.textContent = auth.user.username;
      document.getElementById('avatar-letter').textContent =
        auth.user.username[0].toUpperCase();
    } else {
      badge.style.display    = 'none';
      loginBtn.style.display = 'inline-flex';
      signupBtn.style.display= 'inline-flex';
      logoutBtn.style.display= 'none';
    }
  },
};

window.auth = auth;

/* ─── Modal helpers ─────────────────────────────────────────────────────── */
function openModal(id)  { document.getElementById(id).classList.add('open'); }
function closeModal(id) { document.getElementById(id).classList.remove('open'); }

/* ─── Auth form event handlers ──────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  // Login form
  document.getElementById('login-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('[type=submit]');
    btn.disabled = true;
    btn.textContent = 'Signing in…';
    try {
      await auth.login(
        document.getElementById('login-username').value,
        document.getElementById('login-password').value,
      );
      closeModal('modal-login');
      showToast('Logged in successfully!', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      btn.disabled = false; btn.textContent = 'Sign In';
    }
  });

  // Signup form
  document.getElementById('signup-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('[type=submit]');
    btn.disabled = true; btn.textContent = 'Creating account…';
    try {
      await auth.signup(
        document.getElementById('signup-username').value,
        document.getElementById('signup-email').value,
        document.getElementById('signup-password').value,
      );
      closeModal('modal-signup');
      showToast('Account created! Welcome 🎉', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      btn.disabled = false; btn.textContent = 'Create Account';
    }
  });

  document.getElementById('btn-logout')?.addEventListener('click', () => {
    auth.logout();
    showToast('Logged out.', 'info');
  });
});

/* ─── Toast Notification ────────────────────────────────────────────────── */
function showToast(message, type = 'info') {
  const colors = { success: '#2ed573', error: '#ff4757', info: '#00d4ff', warn: '#ffa502' };
  const toast = document.createElement('div');
  toast.style.cssText = `
    position:fixed; bottom:24px; right:24px; z-index:999;
    background:#121620; border:1px solid ${colors[type]||colors.info};
    color:${colors[type]||colors.info}; padding:0.75rem 1.25rem;
    border-radius:8px; font-size:0.875rem; font-family:'Inter',sans-serif;
    box-shadow:0 4px 20px rgba(0,0,0,0.4);
    animation:fadeIn 0.2s ease;
    max-width:320px;
  `;
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 3500);
}
window.showToast = showToast;
window.openModal = openModal;
window.closeModal = closeModal;
