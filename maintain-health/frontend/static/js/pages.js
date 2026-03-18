/**
 * Pages - Maintain Health
 * Setiap fungsi mengembalikan HTML string untuk halaman tertentu
 * dan menangani interaksi UI-nya masing-masing
 */

// =====================================================
// DASHBOARD HOME
// =====================================================
async function renderHome() {
  const el = document.getElementById('page-content');
  el.innerHTML = `<div class="loading">Memuat dashboard...</div>`;

  try {
    const [statsRes, monRes] = await Promise.all([
      API.stats.get(),
      API.monitoring.list(3),
    ]);
    const s = statsRes;
    const mon = monRes.data;
    const latestMon = mon[0];

    el.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Dashboard</h1>
          <p class="page-subtitle">${formatDate(new Date())}</p>
        </div>
      </div>

      <div class="welcome-banner">
        <div class="welcome-title">Halo, <span>${App.currentUser?.name || ''}!</span> 👋</div>
        <div class="welcome-sub">Pantau kondisi kesehatanmu hari ini dan jaga pola hidup sehat.</div>
      </div>

      <div class="stats-grid">
        <div class="stat-card" style="--accent: #4ECDC4">
          <div class="stat-icon">📊</div>
          <div class="stat-value">${s.monitoring}</div>
          <div class="stat-label">Total Monitoring</div>
        </div>
        <div class="stat-card" style="--accent: #F85149">
          <div class="stat-icon">🤒</div>
          <div class="stat-value">${s.keluhan}</div>
          <div class="stat-label">Total Keluhan</div>
        </div>
        <div class="stat-card" style="--accent: #E3B341">
          <div class="stat-icon">⏰</div>
          <div class="stat-value">${s.pengingat}</div>
          <div class="stat-label">Pengingat Aktif</div>
        </div>
        <div class="stat-card" style="--accent: #56D364">
          <div class="stat-icon">📋</div>
          <div class="stat-value">${s.has_data_diri ? '✓' : '—'}</div>
          <div class="stat-label">Data Diri</div>
        </div>
      </div>

      ${latestMon ? `
      <div class="card">
        <div class="card-title">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
          Monitoring Terakhir
        </div>
        <div class="stats-grid">
          ${vitalsGrid(latestMon)}
        </div>
        <p style="font-size:0.8rem; color:var(--text-muted); margin-top:0.5rem;">
          Direkam ${formatDate(latestMon.timestamp)}
        </p>
      </div>
      ` : `
      <div class="card">
        <div class="empty-state">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
          <p>Belum ada data monitoring. Mulai catat kondisi kesehatanmu!</p>
          <button class="btn-secondary" onclick="navigateTo('monitoring')">+ Tambah Monitoring</button>
        </div>
      </div>
      `}

      <div class="card">
        <div class="card-title">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 8v4l3 3"/></svg>
          Aksi Cepat
        </div>
        <div style="display:flex; gap:0.75rem; flex-wrap:wrap;">
          <button class="btn-secondary" onclick="navigateTo('monitoring')">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:14px;height:14px"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            Catat Monitoring
          </button>
          <button class="btn-secondary" onclick="navigateTo('keluhan')">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:14px;height:14px"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            Tambah Keluhan
          </button>
          <button class="btn-secondary" onclick="navigateTo('pengingat')">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:14px;height:14px"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            Atur Pengingat
          </button>
        </div>
      </div>
    `;
  } catch (e) {
    el.innerHTML = `<div class="empty-state"><p>Gagal memuat dashboard: ${e.message}</p></div>`;
  }
}

function vitalsGrid(m) {
  const items = [
    { label: 'Suhu', val: `${m.suhu}°C`, status: m.suhu > 37.5 ? 'danger' : 'normal' },
    { label: 'Berat', val: `${m.berat} kg`, status: 'normal' },
    { label: 'Tinggi', val: `${m.tinggi} cm`, status: 'normal' },
    { label: 'Saturasi', val: `${m.saturasi}%`, status: m.saturasi < 95 ? 'warning' : 'normal' },
    { label: 'Tensi', val: m.tensi, status: 'normal' },
    { label: 'Gol. Darah', val: m.goldar, status: 'normal' },
  ];
  return items.map(i => `
    <div class="stat-card" style="--accent: ${i.status === 'normal' ? 'var(--teal)' : i.status === 'warning' ? 'var(--amber)' : 'var(--red)'}">
      <div class="stat-label">${i.label}</div>
      <div class="stat-value" style="font-size:1.4rem; color:${i.status === 'normal' ? 'var(--teal)' : i.status === 'warning' ? 'var(--amber)' : 'var(--red)'}">${i.val}</div>
    </div>
  `).join('');
}

// =====================================================
// DATA DIRI
// =====================================================
async function renderDataDiri() {
  const el = document.getElementById('page-content');
  el.innerHTML = `<div class="loading">Memuat data diri...</div>`;

  let existing = null;
  try {
    const res = await API.dataDiri.get();
    existing = res.data;
  } catch(e) {}

  const d = existing || {};

  el.innerHTML = `
    <div class="page-header">
      <div>
        <h1 class="page-title">Data Diri</h1>
        <p class="page-subtitle">Informasi medis dasar kamu</p>
      </div>
    </div>

    <div class="form-section">
      <div class="form-section-title">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:18px;height:18px;color:var(--teal)"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
        Identitas
      </div>
      <div class="form-row two-col" style="gap:1.25rem">
        <div class="form-group">
          <label>Nama Lengkap</label>
          <input type="text" id="dd-nama" value="${d.nama || ''}" placeholder="Nama lengkap" />
        </div>
        <div class="form-group">
          <label>Tanggal Lahir</label>
          <input type="date" id="dd-tgl" value="${d.tgl_lahir || ''}" />
        </div>
      </div>
      <div class="form-group" style="margin-top:1rem">
        <label>Jenis Kelamin</label>
        <div class="radio-group" id="dd-jk-group">
          ${radioOpt('dd-jk', 'Laki-laki', d.jk === 'Laki-laki')}
          ${radioOpt('dd-jk', 'Perempuan', d.jk === 'Perempuan')}
        </div>
      </div>
    </div>

    <div class="form-section">
      <div class="form-section-title">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:18px;height:18px;color:var(--red)"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/></svg>
        Informasi Medis
      </div>
      <div class="form-group" style="margin-bottom:1rem">
        <label>Golongan Darah</label>
        <div class="radio-group" id="dd-goldar-group">
          ${['A','B','AB','O'].map(g => radioOpt('dd-goldar', g, d.goldar === g)).join('')}
        </div>
      </div>
      <div class="form-group" style="margin-bottom:1rem">
        <label>Alergi (jika ada)</label>
        <input type="text" id="dd-alergi" value="${d.alergi || ''}" placeholder="Misal: penisilin, udang, dll." />
      </div>
      <div class="form-group">
        <label>Riwayat Penyakit Dahulu</label>
        <textarea id="dd-rpd" placeholder="Tulis riwayat penyakit sebelumnya...">${d.rpd || ''}</textarea>
      </div>
    </div>

    <button class="btn-primary" onclick="saveDataDiri()">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
      Simpan Data Diri
    </button>
  `;

  initRadioGroups();
}

async function saveDataDiri() {
  const jk = getRadioVal('dd-jk-group');
  const goldar = getRadioVal('dd-goldar-group');
  const nama = document.getElementById('dd-nama').value.trim();
  if (!nama) { showToast('Nama harus diisi', 'error'); return; }
  if (!jk) { showToast('Pilih jenis kelamin', 'error'); return; }
  if (!goldar) { showToast('Pilih golongan darah', 'error'); return; }

  try {
    await API.dataDiri.save({
      nama,
      tgl_lahir: document.getElementById('dd-tgl').value,
      jk,
      alergi: document.getElementById('dd-alergi').value.trim(),
      goldar,
      rpd: document.getElementById('dd-rpd').value.trim(),
    });
    showToast('Data diri berhasil disimpan!', 'success');
  } catch(e) { showToast(e.message, 'error'); }
}

// =====================================================
// MONITORING
// =====================================================
async function renderMonitoring() {
  const el = document.getElementById('page-content');
  el.innerHTML = `<div class="loading">Memuat monitoring...</div>`;

  let history = [];
  try {
    const res = await API.monitoring.list(10);
    history = res.data;
  } catch(e) {}

  el.innerHTML = `
    <div class="page-header">
      <div>
        <h1 class="page-title">Monitoring Kesehatan</h1>
        <p class="page-subtitle">Catat tanda-tanda vital kamu</p>
      </div>
    </div>

    <div class="form-section">
      <div class="form-section-title">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:18px;height:18px;color:var(--teal)"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
        Tanda Vital
      </div>
      <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:1rem; margin-bottom:1.25rem">
        <div class="form-group">
          <label>🌡️ Suhu Tubuh (°C)</label>
          <input type="number" id="mon-suhu" step="0.1" placeholder="36.5" />
        </div>
        <div class="form-group">
          <label>⚖️ Berat Badan (kg)</label>
          <input type="number" id="mon-berat" step="0.1" placeholder="65" />
        </div>
        <div class="form-group">
          <label>📏 Tinggi Badan (cm)</label>
          <input type="number" id="mon-tinggi" step="1" placeholder="170" />
        </div>
        <div class="form-group">
          <label>💨 Saturasi O₂ (%)</label>
          <input type="number" id="mon-saturasi" min="0" max="100" placeholder="98" />
        </div>
        <div class="form-group">
          <label>❤️ Tekanan Darah</label>
          <input type="text" id="mon-tensi" placeholder="120/80" />
        </div>
        <div class="form-group">
          <label>🩸 Golongan Darah</label>
          <div class="radio-group" id="mon-goldar-group" style="margin-top:0.3rem">
            ${['A','B','AB','O'].map(g => radioOpt('mon-goldar', g, false)).join('')}
          </div>
        </div>
      </div>

      <button class="btn-primary" onclick="saveMonitoring()">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/></svg>
        Simpan Monitoring
      </button>
    </div>

    ${history.length > 0 ? `
    <div class="card">
      <div class="card-title">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="12 8 12 12 14 14"/><path d="M3.05 11a9 9 0 1 0 .5-4.5"/><polyline points="3 3 3 7 7 7"/></svg>
        Riwayat Monitoring
      </div>
      <table class="data-table">
        <thead>
          <tr>
            <th>Waktu</th>
            <th>Suhu</th>
            <th>BB/TB</th>
            <th>SpO₂</th>
            <th>Tensi</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          ${history.map(m => `
            <tr>
              <td>${formatDate(m.timestamp)}</td>
              <td class="${m.suhu > 37.5 ? 'health-danger' : 'health-normal'}">${m.suhu}°C</td>
              <td>${m.berat}kg / ${m.tinggi}cm</td>
              <td class="${m.saturasi < 95 ? 'health-warning' : 'health-normal'}">${m.saturasi}%</td>
              <td>${m.tensi}</td>
              <td>${m.suhu > 37.5 ? '<span class="badge badge-red">Demam</span>' : '<span class="badge badge-green">Normal</span>'}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
    ` : `
    <div class="card">
      <div class="empty-state">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
        <p>Belum ada riwayat monitoring</p>
      </div>
    </div>
    `}
  `;

  initRadioGroups();
}

async function saveMonitoring() {
  const goldar = getRadioVal('mon-goldar-group');
  const payload = {
    suhu: parseFloat(document.getElementById('mon-suhu').value),
    berat: parseFloat(document.getElementById('mon-berat').value),
    tinggi: parseFloat(document.getElementById('mon-tinggi').value),
    saturasi: parseInt(document.getElementById('mon-saturasi').value),
    tensi: document.getElementById('mon-tensi').value.trim(),
    goldar,
  };
  if (!payload.suhu || !payload.berat || !payload.tinggi || !payload.saturasi || !payload.tensi || !payload.goldar) {
    showToast('Semua field harus diisi', 'error'); return;
  }
  try {
    await API.monitoring.save(payload);
    showToast('Data monitoring berhasil disimpan!', 'success');
    renderMonitoring();
  } catch(e) { showToast(e.message, 'error'); }
}

// =====================================================
// KELUHAN
// =====================================================
async function renderKeluhan() {
  const el = document.getElementById('page-content');
  el.innerHTML = `<div class="loading">Memuat keluhan...</div>`;

  let history = [];
  try {
    const res = await API.keluhan.list(10);
    history = res.data;
  } catch(e) {}

  const gejalaList = ['Demam','Mual/Muntah','Pusing','Batuk/Pilek','Sesak Nafas','Cemas','Tidak Nafsu Makan','Ruam/Gatal','Lelah'];

  el.innerHTML = `
    <div class="page-header">
      <div>
        <h1 class="page-title">Keluhan</h1>
        <p class="page-subtitle">Catat gejala yang kamu rasakan</p>
      </div>
    </div>

    <div class="form-section">
      <div class="form-section-title">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:18px;height:18px;color:var(--amber)"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
        Deskripsi Keluhan
      </div>

      <div class="form-group" style="margin-bottom:1rem">
        <label>Keluhan Utama</label>
        <textarea id="kel-keluhan" placeholder="Ceritakan keluhan yang kamu rasakan..."></textarea>
      </div>

      <div style="display:grid; grid-template-columns:1fr 1fr; gap:1rem; margin-bottom:1rem">
        <div class="form-group">
          <label>Mulai Sejak</label>
          <input type="date" id="kel-mulai" />
        </div>
        <div class="form-group">
          <label>Frekuensi</label>
          <div class="radio-group" id="kel-frek-group" style="margin-top:0.3rem">
            ${radioOpt('kel-frek', 'Terus Menerus', false)}
            ${radioOpt('kel-frek', 'Kadang-kadang', true)}
            ${radioOpt('kel-frek', 'Jarang', false)}
          </div>
        </div>
      </div>

      <div class="form-group" style="margin-bottom:1rem">
        <label>Tingkat Nyeri (1–10)</label>
        <div class="slider-wrap">
          <div class="slider-row">
            <input type="range" id="kel-nyeri" min="1" max="10" value="5"
              oninput="document.getElementById('nyeri-val').textContent=this.value; this.style.setProperty('--val',((this.value-1)/9*100)+'%')"
              style="--val:44%" />
            <span class="slider-value" id="nyeri-val">5</span>
          </div>
          <div class="slider-labels"><span>Tidak nyeri</span><span>Sangat nyeri</span></div>
        </div>
      </div>

      <div class="form-group" style="margin-bottom:1rem">
        <label>Lokasi Nyeri</label>
        <input type="text" id="kel-lokasi" placeholder="Misal: kepala, perut kiri atas..." />
      </div>

      <div class="form-group" style="margin-bottom:1rem">
        <label>Gejala Tambahan</label>
        <div class="checkbox-grid" id="kel-gejala-group">
          ${gejalaList.map(g => checkboxOpt(g)).join('')}
        </div>
      </div>

      <div style="display:grid; grid-template-columns:1fr 1fr; gap:1rem; margin-bottom:1.5rem">
        <div class="form-group">
          <label>Pernah Terjadi Sebelumnya?</label>
          <div class="radio-group" id="kel-pernah-group" style="margin-top:0.3rem">
            ${radioOpt('kel-pernah', 'Ya', false)}
            ${radioOpt('kel-pernah', 'Tidak', true)}
          </div>
        </div>
        <div class="form-group">
          <label>Sedang Konsumsi Obat?</label>
          <div class="radio-group" id="kel-obat-group" style="margin-top:0.3rem">
            ${radioOpt('kel-obat', 'Ya', false, 'toggleNamaObat()')}
            ${radioOpt('kel-obat', 'Tidak', true)}
          </div>
        </div>
      </div>

      <div class="form-group" id="nama-obat-wrap" style="display:none; margin-bottom:1.5rem">
        <label>Nama Obat</label>
        <input type="text" id="kel-namaobat" placeholder="Tulis nama obat yang dikonsumsi" />
      </div>

      <button class="btn-primary" onclick="saveKeluhan()">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/></svg>
        Simpan Keluhan
      </button>
    </div>

    ${history.length > 0 ? `
    <div class="card">
      <div class="card-title">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="12 8 12 12 14 14"/><path d="M3.05 11a9 9 0 1 0 .5-4.5"/><polyline points="3 3 3 7 7 7"/></svg>
        Riwayat Keluhan
      </div>
      ${history.map(k => `
        <div style="border:1px solid var(--border); border-radius:var(--radius-sm); padding:1rem; margin-bottom:0.6rem; background:var(--surface2)">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:0.4rem">
            <div style="font-weight:600; font-size:0.9rem">${escHtml(k.keluhan)}</div>
            <span style="font-size:0.75rem; color:var(--text-muted)">${formatDate(k.timestamp)}</span>
          </div>
          <div style="display:flex; gap:0.5rem; flex-wrap:wrap">
            <span class="badge badge-amber">Nyeri ${k.nyeri}/10</span>
            ${k.frekuensi ? `<span class="badge badge-teal">${k.frekuensi}</span>` : ''}
            ${(k.gejala||[]).slice(0,3).map(g => `<span class="badge">${g}</span>`).join('')}
          </div>
        </div>
      `).join('')}
    </div>
    ` : ''}
  `;

  initRadioGroups();
  initCheckboxGroups();
}

function toggleNamaObat() {
  setTimeout(() => {
    const obatVal = getRadioVal('kel-obat-group');
    document.getElementById('nama-obat-wrap').style.display = obatVal === 'Ya' ? 'block' : 'none';
  }, 50);
}

async function saveKeluhan() {
  const keluhan = document.getElementById('kel-keluhan').value.trim();
  if (!keluhan) { showToast('Keluhan harus diisi', 'error'); return; }

  const payload = {
    keluhan,
    mulai: document.getElementById('kel-mulai').value,
    frekuensi: getRadioVal('kel-frek-group') || 'Kadang-kadang',
    nyeri: parseInt(document.getElementById('kel-nyeri').value),
    lokasi: document.getElementById('kel-lokasi').value.trim(),
    gejala: getCheckboxVals('kel-gejala-group'),
    pernah: getRadioVal('kel-pernah-group') || 'Tidak',
    konsumsi_obat: getRadioVal('kel-obat-group') || 'Tidak',
    nama_obat: document.getElementById('kel-namaobat')?.value.trim() || '',
  };

  try {
    await API.keluhan.save(payload);
    showToast('Keluhan berhasil disimpan!', 'success');
    renderKeluhan();
  } catch(e) { showToast(e.message, 'error'); }
}

// =====================================================
// PENGINGAT
// =====================================================
async function renderPengingat() {
  const el = document.getElementById('page-content');
  el.innerHTML = `<div class="loading">Memuat pengingat...</div>`;

  let items = [];
  try {
    const res = await API.pengingat.list();
    items = res.data;
  } catch(e) {}

  el.innerHTML = `
    <div class="page-header">
      <div>
        <h1 class="page-title">Pengingat Obat</h1>
        <p class="page-subtitle">Jangan sampai lupa minum obat</p>
      </div>
    </div>

    <div class="form-section">
      <div class="form-section-title">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:18px;height:18px;color:var(--amber)"><path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 01-3.46 0"/></svg>
        Tambah Pengingat Baru
      </div>
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:1rem; margin-bottom:1rem">
        <div class="form-group">
          <label>Nama Pengingat</label>
          <input type="text" id="peng-judul" placeholder="Misal: Minum Vitamin C" />
        </div>
        <div class="form-group">
          <label>Waktu</label>
          <input type="time" id="peng-waktu" />
        </div>
      </div>
      <button class="btn-primary" onclick="savePengingat()">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        Tambah Pengingat
      </button>
    </div>

    <div class="card">
      <div class="card-title">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 01-3.46 0"/></svg>
        Pengingat Aktif (${items.length})
      </div>
      ${items.length === 0 ? `
        <div class="empty-state">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 01-3.46 0"/></svg>
          <p>Belum ada pengingat aktif</p>
        </div>
      ` : items.map(p => `
        <div class="reminder-item">
          <div class="reminder-info">
            <span class="reminder-title">${escHtml(p.judul)}</span>
            <span class="reminder-time">⏰ ${p.waktu}</span>
          </div>
          <button class="btn-danger" onclick="selesaiPengingat(${p.id})">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:12px;height:12px"><polyline points="20 6 9 17 4 12"/></svg>
            Selesai
          </button>
        </div>
      `).join('')}
    </div>
  `;
}

async function savePengingat() {
  const judul = document.getElementById('peng-judul').value.trim();
  const waktu = document.getElementById('peng-waktu').value;
  if (!judul || !waktu) { showToast('Judul dan waktu harus diisi', 'error'); return; }
  try {
    await API.pengingat.save({ judul, waktu });
    showToast('Pengingat berhasil ditambahkan!', 'success');
    renderPengingat();
  } catch(e) { showToast(e.message, 'error'); }
}

async function selesaiPengingat(id) {
  try {
    await API.pengingat.selesai(id);
    showToast('Pengingat ditandai selesai', 'success');
    renderPengingat();
  } catch(e) { showToast(e.message, 'error'); }
}

// =====================================================
// RIWAYAT
// =====================================================
async function renderRiwayat() {
  const el = document.getElementById('page-content');
  el.innerHTML = `<div class="loading">Memuat riwayat...</div>`;

  try {
    const [ddRes, monRes, kelRes] = await Promise.all([
      API.dataDiri.get(),
      API.monitoring.list(20),
      API.keluhan.list(20),
    ]);

    const dd = ddRes.data;
    const mon = monRes.data;
    const kel = kelRes.data;

    el.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Riwayat Kesehatan</h1>
          <p class="page-subtitle">Ringkasan seluruh data kesehatanmu</p>
        </div>
      </div>

      ${dd ? `
      <div class="card">
        <div class="card-title">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
          Data Diri
        </div>
        <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:1rem">
          ${ddField('Nama', dd.nama)}
          ${ddField('Tanggal Lahir', dd.tgl_lahir)}
          ${ddField('Jenis Kelamin', dd.jk)}
          ${ddField('Golongan Darah', dd.goldar)}
          ${ddField('Alergi', dd.alergi || '—')}
          ${ddField('Riwayat Penyakit', dd.rpd || '—')}
        </div>
      </div>
      ` : ''}

      <div class="card">
        <div class="card-title">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
          Riwayat Monitoring (${mon.length})
        </div>
        ${mon.length > 0 ? `
        <table class="data-table">
          <thead><tr><th>Waktu</th><th>Suhu</th><th>BB</th><th>SpO₂</th><th>Tensi</th></tr></thead>
          <tbody>
            ${mon.map(m => `
              <tr>
                <td>${formatDate(m.timestamp)}</td>
                <td class="${m.suhu > 37.5 ? 'health-danger' : 'health-normal'}">${m.suhu}°C</td>
                <td>${m.berat} kg</td>
                <td class="${m.saturasi < 95 ? 'health-warning' : 'health-normal'}">${m.saturasi}%</td>
                <td>${m.tensi}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
        ` : `<div class="empty-state"><p>Belum ada data monitoring</p></div>`}
      </div>

      <div class="card">
        <div class="card-title">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
          Riwayat Keluhan (${kel.length})
        </div>
        ${kel.length > 0 ? kel.map(k => `
          <div style="border-bottom:1px solid var(--border); padding:0.9rem 0; display:flex; justify-content:space-between; align-items:flex-start">
            <div>
              <div style="font-weight:600; margin-bottom:0.3rem">${escHtml(k.keluhan)}</div>
              <div style="display:flex; gap:0.4rem; flex-wrap:wrap">
                <span class="badge badge-amber">Nyeri ${k.nyeri}/10</span>
                ${k.lokasi ? `<span class="badge">${k.lokasi}</span>` : ''}
                ${(k.gejala||[]).slice(0,2).map(g => `<span class="badge badge-teal">${g}</span>`).join('')}
              </div>
            </div>
            <span style="font-size:0.75rem; color:var(--text-muted); flex-shrink:0">${formatDate(k.timestamp)}</span>
          </div>
        `).join('') : `<div class="empty-state"><p>Belum ada data keluhan</p></div>`}
      </div>
    `;
  } catch(e) {
    el.innerHTML = `<div class="empty-state"><p>Gagal memuat riwayat: ${e.message}</p></div>`;
  }
}

function ddField(label, val) {
  return `<div><div style="font-size:0.75rem;color:var(--text-muted);font-weight:600;text-transform:uppercase;letter-spacing:.04em;margin-bottom:.25rem">${label}</div><div style="font-weight:500">${escHtml(val || '—')}</div></div>`;
}

// =====================================================
// HELPERS — Radio & Checkbox UI
// =====================================================
function radioOpt(name, val, checked = false, extra = '') {
  return `<label class="radio-option ${checked ? 'selected' : ''}">
    <input type="radio" name="${name}" value="${val}" ${checked ? 'checked' : ''} onchange="handleRadioChange(this)" ${extra ? `onclick="${extra}"` : ''} />
    ${val}
  </label>`;
}

function checkboxOpt(val) {
  return `<label class="checkbox-option">
    <input type="checkbox" value="${val}" onchange="handleCheckboxChange(this)" />
    ${val}
  </label>`;
}

function initRadioGroups() {
  document.querySelectorAll('.radio-option input[type=radio]').forEach(input => {
    if (input.checked) input.closest('.radio-option').classList.add('selected');
  });
}

function initCheckboxGroups() {
  // Already set on render
}

function handleRadioChange(input) {
  const groupEl = input.closest('.radio-group') || input.closest('[id$="-group"]');
  if (!groupEl) return;
  groupEl.querySelectorAll('.radio-option').forEach(opt => opt.classList.remove('selected'));
  input.closest('.radio-option').classList.add('selected');
}

function handleCheckboxChange(input) {
  const opt = input.closest('.checkbox-option');
  opt.classList.toggle('selected', input.checked);
}

function getRadioVal(groupId) {
  const group = document.getElementById(groupId);
  if (!group) return null;
  const checked = group.querySelector('input[type=radio]:checked');
  return checked ? checked.value : null;
}

function getCheckboxVals(groupId) {
  const group = document.getElementById(groupId);
  if (!group) return [];
  return [...group.querySelectorAll('input[type=checkbox]:checked')].map(i => i.value);
}

// =====================================================
// UTILS
// =====================================================
function formatDate(str) {
  if (!str) return '—';
  const d = new Date(str);
  if (isNaN(d)) return str;
  return d.toLocaleDateString('id-ID', { day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' });
}

function escHtml(str) {
  if (!str) return '';
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}
