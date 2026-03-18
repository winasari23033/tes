"""
MAINTAIN HEALTH - Backend API (Flask)
RESTful API server for the health monitoring application
"""

from flask import Flask, request, jsonify, session
from flask_cors import CORS
import sqlite3
import datetime
import json
import os
import hashlib

app = Flask(__name__)
app.secret_key = 'maintain_health_secret_2024'
CORS(app, supports_credentials=True)

DB_FILE = 'maintain_health.db'

# ==================== DATABASE INIT ====================

def get_db():
    conn = sqlite3.connect(DB_FILE)
    conn.row_factory = sqlite3.Row
    return conn

def init_database():
    conn = get_db()
    c = conn.cursor()

    c.execute('''CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        phone TEXT,
        password TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        last_login TIMESTAMP
    )''')

    c.execute('''CREATE TABLE IF NOT EXISTS data_diri (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        nama TEXT,
        tgl_lahir TEXT,
        jk TEXT,
        alergi TEXT,
        goldar TEXT,
        rpd TEXT,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id)
    )''')

    c.execute('''CREATE TABLE IF NOT EXISTS monitoring (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        suhu REAL,
        berat REAL,
        tinggi REAL,
        saturasi INTEGER,
        tensi TEXT,
        goldar TEXT,
        timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id)
    )''')

    c.execute('''CREATE TABLE IF NOT EXISTS keluhan (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        keluhan TEXT,
        mulai TEXT,
        frekuensi TEXT,
        nyeri INTEGER,
        lokasi TEXT,
        gejala TEXT,
        pernah TEXT,
        konsumsi_obat TEXT,
        nama_obat TEXT,
        timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id)
    )''')

    c.execute('''CREATE TABLE IF NOT EXISTS pengingat (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        judul TEXT,
        waktu TEXT,
        aktif BOOLEAN DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id)
    )''')

    conn.commit()
    conn.close()

def hash_password(password):
    return hashlib.sha256(password.encode()).hexdigest()

def row_to_dict(row):
    if row is None:
        return None
    return dict(row)

# ==================== AUTH ROUTES ====================

@app.route('/api/auth/register', methods=['POST'])
def register():
    data = request.get_json()
    name = data.get('name', '').strip()
    email = data.get('email', '').strip()
    phone = data.get('phone', '').strip()
    password = data.get('password', '')
    confirm = data.get('confirm', '')

    if not name or not email or not password:
        return jsonify({'error': 'Nama, email, dan password harus diisi'}), 400
    if '@' not in email:
        return jsonify({'error': 'Format email tidak valid'}), 400
    if len(password) < 4:
        return jsonify({'error': 'Password minimal 4 karakter'}), 400
    if password != confirm:
        return jsonify({'error': 'Password tidak cocok'}), 400

    conn = get_db()
    c = conn.cursor()

    c.execute("SELECT id FROM users WHERE email = ?", (email,))
    if c.fetchone():
        conn.close()
        return jsonify({'error': 'Email sudah terdaftar'}), 409

    if phone:
        c.execute("SELECT id FROM users WHERE phone = ?", (phone,))
        if c.fetchone():
            conn.close()
            return jsonify({'error': 'Nomor telepon sudah terdaftar'}), 409

    now = datetime.datetime.now().isoformat()
    c.execute(
        "INSERT INTO users (name, email, phone, password, created_at, last_login) VALUES (?, ?, ?, ?, ?, ?)",
        (name, email, phone, hash_password(password), now, now)
    )
    conn.commit()
    conn.close()
    return jsonify({'message': 'Registrasi berhasil'}), 201


@app.route('/api/auth/login', methods=['POST'])
def login():
    data = request.get_json()
    identifier = data.get('identifier', '').strip()
    password = data.get('password', '')

    conn = get_db()
    c = conn.cursor()
    c.execute(
        "SELECT * FROM users WHERE (email = ? OR phone = ?) AND password = ?",
        (identifier, identifier, hash_password(password))
    )
    user = c.fetchone()

    if not user:
        conn.close()
        return jsonify({'error': 'Email/telepon atau password salah'}), 401

    c.execute("UPDATE users SET last_login = ? WHERE id = ?",
              (datetime.datetime.now().isoformat(), user['id']))
    conn.commit()
    conn.close()

    session['user_id'] = user['id']
    return jsonify({
        'message': 'Login berhasil',
        'user': {'id': user['id'], 'name': user['name'], 'email': user['email']}
    })


@app.route('/api/auth/logout', methods=['POST'])
def logout():
    session.clear()
    return jsonify({'message': 'Logout berhasil'})


@app.route('/api/auth/me', methods=['GET'])
def me():
    user_id = session.get('user_id')
    if not user_id:
        return jsonify({'error': 'Tidak terautentikasi'}), 401
    conn = get_db()
    c = conn.cursor()
    c.execute("SELECT id, name, email, phone, created_at, last_login FROM users WHERE id = ?", (user_id,))
    user = row_to_dict(c.fetchone())
    conn.close()
    return jsonify({'user': user})

# ==================== DATA DIRI ROUTES ====================

@app.route('/api/data-diri', methods=['GET'])
def get_data_diri():
    user_id = session.get('user_id')
    if not user_id:
        return jsonify({'error': 'Tidak terautentikasi'}), 401
    conn = get_db()
    c = conn.cursor()
    c.execute("SELECT * FROM data_diri WHERE user_id = ? ORDER BY id DESC LIMIT 1", (user_id,))
    data = row_to_dict(c.fetchone())
    conn.close()
    return jsonify({'data': data})


@app.route('/api/data-diri', methods=['POST'])
def save_data_diri():
    user_id = session.get('user_id')
    if not user_id:
        return jsonify({'error': 'Tidak terautentikasi'}), 401
    data = request.get_json()
    if not data.get('nama'):
        return jsonify({'error': 'Nama harus diisi'}), 400

    conn = get_db()
    c = conn.cursor()
    c.execute("DELETE FROM data_diri WHERE user_id = ?", (user_id,))
    c.execute(
        "INSERT INTO data_diri (user_id, nama, tgl_lahir, jk, alergi, goldar, rpd) VALUES (?, ?, ?, ?, ?, ?, ?)",
        (user_id, data.get('nama'), data.get('tgl_lahir'), data.get('jk'),
         data.get('alergi'), data.get('goldar'), data.get('rpd'))
    )
    conn.commit()
    conn.close()
    return jsonify({'message': 'Data diri berhasil disimpan'})

# ==================== MONITORING ROUTES ====================

@app.route('/api/monitoring', methods=['GET'])
def get_monitoring():
    user_id = session.get('user_id')
    if not user_id:
        return jsonify({'error': 'Tidak terautentikasi'}), 401
    limit = request.args.get('limit', 10, type=int)
    conn = get_db()
    c = conn.cursor()
    c.execute("SELECT * FROM monitoring WHERE user_id = ? ORDER BY timestamp DESC LIMIT ?", (user_id, limit))
    data = [row_to_dict(r) for r in c.fetchall()]
    conn.close()
    return jsonify({'data': data})


@app.route('/api/monitoring', methods=['POST'])
def save_monitoring():
    user_id = session.get('user_id')
    if not user_id:
        return jsonify({'error': 'Tidak terautentikasi'}), 401
    data = request.get_json()
    try:
        suhu = float(data.get('suhu', 0))
        berat = float(data.get('berat', 0))
        tinggi = float(data.get('tinggi', 0))
        saturasi = int(data.get('saturasi', 0))
        tensi = data.get('tensi', '')
        goldar = data.get('goldar', '')

        if not all([suhu, berat, tinggi, saturasi, tensi, goldar]):
            return jsonify({'error': 'Semua field harus diisi'}), 400
        if '/' not in tensi:
            return jsonify({'error': 'Format tensi salah (contoh: 120/80)'}), 400
        if not (0 <= saturasi <= 100):
            return jsonify({'error': 'Saturasi harus antara 0-100'}), 400
    except (ValueError, TypeError):
        return jsonify({'error': 'Input tidak valid'}), 400

    conn = get_db()
    c = conn.cursor()
    c.execute(
        "INSERT INTO monitoring (user_id, suhu, berat, tinggi, saturasi, tensi, goldar) VALUES (?, ?, ?, ?, ?, ?, ?)",
        (user_id, suhu, berat, tinggi, saturasi, tensi, goldar)
    )
    conn.commit()
    conn.close()
    return jsonify({'message': 'Data monitoring berhasil disimpan'}), 201

# ==================== KELUHAN ROUTES ====================

@app.route('/api/keluhan', methods=['GET'])
def get_keluhan():
    user_id = session.get('user_id')
    if not user_id:
        return jsonify({'error': 'Tidak terautentikasi'}), 401
    limit = request.args.get('limit', 10, type=int)
    conn = get_db()
    c = conn.cursor()
    c.execute("SELECT * FROM keluhan WHERE user_id = ? ORDER BY timestamp DESC LIMIT ?", (user_id, limit))
    rows = c.fetchall()
    data = []
    for r in rows:
        d = row_to_dict(r)
        try:
            d['gejala'] = json.loads(d['gejala']) if d['gejala'] else []
        except:
            d['gejala'] = []
        data.append(d)
    conn.close()
    return jsonify({'data': data})


@app.route('/api/keluhan', methods=['POST'])
def save_keluhan():
    user_id = session.get('user_id')
    if not user_id:
        return jsonify({'error': 'Tidak terautentikasi'}), 401
    data = request.get_json()
    if not data.get('keluhan'):
        return jsonify({'error': 'Keluhan harus diisi'}), 400

    conn = get_db()
    c = conn.cursor()
    c.execute(
        """INSERT INTO keluhan (user_id, keluhan, mulai, frekuensi, nyeri, lokasi,
           gejala, pernah, konsumsi_obat, nama_obat) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        (user_id, data.get('keluhan'), data.get('mulai'), data.get('frekuensi'),
         data.get('nyeri'), data.get('lokasi'), json.dumps(data.get('gejala', [])),
         data.get('pernah'), data.get('konsumsi_obat'), data.get('nama_obat', ''))
    )
    conn.commit()
    conn.close()
    return jsonify({'message': 'Keluhan berhasil disimpan'}), 201

# ==================== PENGINGAT ROUTES ====================

@app.route('/api/pengingat', methods=['GET'])
def get_pengingat():
    user_id = session.get('user_id')
    if not user_id:
        return jsonify({'error': 'Tidak terautentikasi'}), 401
    conn = get_db()
    c = conn.cursor()
    c.execute("SELECT * FROM pengingat WHERE user_id = ? AND aktif = 1 ORDER BY waktu", (user_id,))
    data = [row_to_dict(r) for r in c.fetchall()]
    conn.close()
    return jsonify({'data': data})


@app.route('/api/pengingat', methods=['POST'])
def save_pengingat():
    user_id = session.get('user_id')
    if not user_id:
        return jsonify({'error': 'Tidak terautentikasi'}), 401
    data = request.get_json()
    judul = data.get('judul', '').strip()
    waktu = data.get('waktu', '').strip()
    if not judul or not waktu:
        return jsonify({'error': 'Judul dan waktu harus diisi'}), 400
    try:
        datetime.datetime.strptime(waktu, "%H:%M")
    except ValueError:
        return jsonify({'error': 'Format waktu salah (HH:MM)'}), 400

    conn = get_db()
    c = conn.cursor()
    c.execute("INSERT INTO pengingat (user_id, judul, waktu, aktif) VALUES (?, ?, ?, 1)",
              (user_id, judul, waktu))
    conn.commit()
    conn.close()
    return jsonify({'message': 'Pengingat berhasil ditambahkan'}), 201


@app.route('/api/pengingat/<int:pid>/selesai', methods=['PUT'])
def selesai_pengingat(pid):
    user_id = session.get('user_id')
    if not user_id:
        return jsonify({'error': 'Tidak terautentikasi'}), 401
    conn = get_db()
    c = conn.cursor()
    c.execute("UPDATE pengingat SET aktif = 0 WHERE id = ? AND user_id = ?", (pid, user_id))
    conn.commit()
    conn.close()
    return jsonify({'message': 'Pengingat ditandai selesai'})

# ==================== STATS ROUTE ====================

@app.route('/api/stats', methods=['GET'])
def get_stats():
    user_id = session.get('user_id')
    if not user_id:
        return jsonify({'error': 'Tidak terautentikasi'}), 401
    conn = get_db()
    c = conn.cursor()
    c.execute("SELECT COUNT(*) as cnt FROM monitoring WHERE user_id = ?", (user_id,))
    monitoring_count = c.fetchone()['cnt']
    c.execute("SELECT COUNT(*) as cnt FROM keluhan WHERE user_id = ?", (user_id,))
    keluhan_count = c.fetchone()['cnt']
    c.execute("SELECT COUNT(*) as cnt FROM pengingat WHERE user_id = ? AND aktif = 1", (user_id,))
    pengingat_count = c.fetchone()['cnt']
    c.execute("SELECT id FROM data_diri WHERE user_id = ? LIMIT 1", (user_id,))
    has_data_diri = c.fetchone() is not None
    conn.close()
    return jsonify({
        'monitoring': monitoring_count,
        'keluhan': keluhan_count,
        'pengingat': pengingat_count,
        'has_data_diri': has_data_diri
    })

# ==================== MAIN ====================

if __name__ == '__main__':
    init_database()
    print("🚀 Maintain Health API berjalan di http://localhost:5000")
    app.run(debug=True, port=5000)
