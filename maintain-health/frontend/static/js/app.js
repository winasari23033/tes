/**
 * App Controller - Maintain Health
 * Auth state, routing, dan UI utilities
 */

const App = {
  currentUser: null,

  async init() {
    // Cek apakah sudah login
    try {
      const res = await API.auth.me();
      App.currentUser = res.user;
      showDashboard();
    } catch(e) {
      showAuth();
    }
  },
};

// =====================================================
// AUTH
// =====================================================
function showAuth() {
  document.getElementById('screen-auth').classList.add('active');
  document.getElementById('screen-dashboard').classList.remove('active');
}

function showDashboard() {
  document.getElementById('screen-auth').classList.remove('active');
  document.getElementById('screen-dashboard').classList.add('active');

  if (App.currentUser) {
    document.getElementById('sidebar-name').textContent = App.currentUser.name;
    document.getElementById('sidebar-avatar').textContent = App.currentUser.name.charAt(0).toUpperCase();
  }

  navigateTo('home');
}

async function doLogin() {
  const identifier = document.getElementById('login-identifier').value.trim();
  const password = document.getElementById('login-password').value;
  const errEl = document.getElementById('login-error');

  errEl.classList.add('hidden');

  if (!identifier || !password) {
    errEl.textContent = 'Email dan password harus diisi';
    errEl.classList.remove('hidden');
    return;
  }

  try {
    const res = await API.auth.login({ identifier, password });
    App.currentUser = res.user;
    showToast(`Selamat datang, ${res.user.name}!`, 'success');
    showDashboard();
  } catch(e) {
    errEl.textContent = e.message;
    errEl.classList.remove('hidden');
  }
}

async function doRegister() {
  const errEl = document.getElementById('reg-error');
  errEl.classList.add('hidden');

  const payload = {
    name: document.getElementById('reg-name').value.trim(),
    email: document.getElementById('reg-email').value.trim(),
    phone: document.getElementById('reg-phone').value.trim(),
    password: document.getElementById('reg-password').value,
    confirm: document.getElementById('reg-confirm').value,
  };

  if (!payload.name || !payload.email || !payload.password) {
    errEl.textContent = 'Nama, email, dan password harus diisi';
    errEl.classList.remove('hidden'); return;
  }

  try {
    await API.auth.register(payload);
    showToast('Registrasi berhasil! Silakan login.', 'success');
    // Pindah ke tab login
    document.querySelector('.auth-tab[data-tab="login"]').click();
  } catch(e) {
    errEl.textContent = e.message;
    errEl.classList.remove('hidden');
  }
}

async function doLogout() {
  try { await API.auth.logout(); } catch(e) {}
  App.currentUser = null;
  showToast('Berhasil keluar', 'success');
  showAuth();
}

// =====================================================
// TAB SWITCHING (Auth)
// =====================================================
document.querySelectorAll('.auth-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    const target = tab.dataset.tab;
    document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById('tab-' + target).classList.add('active');
    document.getElementById('login-error')?.classList.add('hidden');
    document.getElementById('reg-error')?.classList.add('hidden');
  });
});

// Enter key on auth inputs
document.addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    const activeTab = document.querySelector('.auth-tab.active');
    if (!activeTab) return;
    if (activeTab.dataset.tab === 'login') doLogin();
    else doRegister();
  }
});

// =====================================================
// ROUTING
// =====================================================
const PAGE_MAP = {
  'home': renderHome,
  'data-diri': renderDataDiri,
  'monitoring': renderMonitoring,
  'keluhan': renderKeluhan,
  'pengingat': renderPengingat,
  'riwayat': renderRiwayat,
};

function navigateTo(page, clickedBtn) {
  // Update active nav
  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.page === page);
  });

  // Render page
  const renderer = PAGE_MAP[page];
  if (renderer) renderer();
}

// =====================================================
// TOAST
// =====================================================
let toastTimer = null;
function showToast(msg, type = 'success') {
  const el = document.getElementById('toast');
  el.textContent = (type === 'success' ? '✓ ' : '✕ ') + msg;
  el.className = `toast ${type}`;
  el.classList.remove('hidden');

  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 3500);
}

// =====================================================
// BOOT
// =====================================================
window.addEventListener('DOMContentLoaded', () => {
  App.init();
});
