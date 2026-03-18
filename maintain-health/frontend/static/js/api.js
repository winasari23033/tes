/**
 * API Layer - Maintain Health
 * Semua komunikasi dengan backend Flask terpusat di sini
 */

const API_BASE = 'http://localhost:5000/api';

const API = {
  // ── Helpers ──────────────────────────────────────────
  async _fetch(path, options = {}) {
    const defaults = {
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
    };
    const res = await fetch(API_BASE + path, { ...defaults, ...options });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Terjadi kesalahan');
    return data;
  },

  get(path) { return this._fetch(path); },
  post(path, body) { return this._fetch(path, { method: 'POST', body: JSON.stringify(body) }); },
  put(path, body = {}) { return this._fetch(path, { method: 'PUT', body: JSON.stringify(body) }); },

  // ── Auth ─────────────────────────────────────────────
  auth: {
    me()           { return API.get('/auth/me'); },
    login(d)       { return API.post('/auth/login', d); },
    register(d)    { return API.post('/auth/register', d); },
    logout()       { return API.post('/auth/logout'); },
  },

  // ── Stats ─────────────────────────────────────────────
  stats: {
    get()          { return API.get('/stats'); },
  },

  // ── Data Diri ─────────────────────────────────────────
  dataDiri: {
    get()          { return API.get('/data-diri'); },
    save(d)        { return API.post('/data-diri', d); },
  },

  // ── Monitoring ────────────────────────────────────────
  monitoring: {
    list(limit=10) { return API.get(`/monitoring?limit=${limit}`); },
    save(d)        { return API.post('/monitoring', d); },
  },

  // ── Keluhan ──────────────────────────────────────────
  keluhan: {
    list(limit=10) { return API.get(`/keluhan?limit=${limit}`); },
    save(d)        { return API.post('/keluhan', d); },
  },

  // ── Pengingat ─────────────────────────────────────────
  pengingat: {
    list()         { return API.get('/pengingat'); },
    save(d)        { return API.post('/pengingat', d); },
    selesai(id)    { return API.put(`/pengingat/${id}/selesai`); },
  },
};
