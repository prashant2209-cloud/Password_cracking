# 🔑 Password Cracking Playground

A **cybersecurity educational platform** designed to demonstrate how password hashing works, why certain algorithms are insecure, and how attackers attempt to crack weak passwords. 

This is a production-ready application featuring a modern dark-themed SPA frontend and a highly modular FastAPI backend with a SQLite database.

> **⚠️ Disclaimer:** This project is designed strictly for **educational purposes** to help students and developers understand password security. It is intentionally constrained to prevent real-world misuse (e.g., brute force is capped at 4 characters).

---

## 🌟 Features

### 🔐 Hash Lab
- Generate hashes using insecure (MD5, SHA-1, SHA-256) and secure (bcrypt, Argon2) algorithms.
- **Password Strength Meter:** Calculates entropy and estimates time to crack.
- **Security Banners:** Warns users when an insecure algorithm is selected.

### 💥 Crack Lab
- **Dictionary Attack:** Uses a provided wordlist.
- **Brute Force:** Exhaustive character search (configurable charset, capped at 4 chars for safety).
- **Hybrid Attack:** Combines wordlist items with common numerical/symbol suffixes.
- **Mask Attack:** Pattern-based cracking (e.g., `?u?l?l?d?d`).
- **Live Terminal & Progress:** Real-time feedback with attempts/sec counter.

### 📊 Analytics & Education
- **Speed Comparison:** Chart.js graphs comparing Python CPU speeds vs. Hashcat GPU speeds.
- **Security Radar:** Visual comparison of algorithm strengths (Collision resistance, Salting, Memory-hard).
- **Educational Snippets:** Explanations on hashing, collision attacks, and why bcrypt/Argon2 are necessary.
- **Experiment History:** Save your crack attempts to the database and export as JSON/CSV.

---

## 📂 Project Structure

```
password-cracking-playground/
├── backend/
│   ├── main.py                  # FastAPI entry point
│   ├── .env                     # Environment variables (JWT secret, DB URL)
│   ├── requirements.txt         # Python dependencies
│   └── app/
│       ├── config.py            # Settings loader
│       ├── database.py          # SQLAlchemy setup (SQLite)
│       ├── models/              # ORM Models (User, Experiment, Wordlist)
│       ├── schemas/             # Pydantic validation schemas
│       ├── routers/             # API Endpoints (auth, hash, crack, history)
│       └── services/            # Core logic (hashing engines, crack engines)
│
└── frontend/
    ├── index.html               # Single Page Application UI
    └── assets/
        ├── css/main.css         # Dark cyberpunk design system
        └── js/                  # Modular frontend logic (api, auth, cracker, etc.)
```

---

## 🚀 Quick Start (Local Setup)

### 1. Start the Backend
You will need Python 3.9+.

```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows use: venv\Scripts\activate
pip install -r requirements.txt
```

Set up your environment variables by editing `backend/.env` if needed (the defaults use SQLite).

Run the server:
```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```
*The API is now running at http://localhost:8000. Swagger docs at http://localhost:8000/docs.*

### 2. Start the Frontend
The frontend is a vanilla HTML/JS/CSS Single Page Application. It doesn't require Node.js or a build step!

You can serve it with any static server. For example, using Python:
```bash
cd frontend
python -m http.server 3000
```
*Now open http://localhost:3000 in your browser.*

---

## 🔒 Security Constraints Built-In

To ensure this tool remains an educational playground and cannot be used maliciously:
1. **Brute Force Cap:** The maximum length for brute-force attacks is hardcoded to 4 characters.
2. **Rate Limiting:** The cracking endpoints are limited using `slowapi` to prevent API abuse.
3. **Intentional Limitations:** `bcrypt` and `Argon2` are intentionally un-crackable via the tool to demonstrate that slow hashing defends against these exact attacks.

---

## ☁️ Deployment

- **Backend:** Easily deployable to Render, Railway, or Heroku. Ensure you set the `SECRET_KEY` and `ALLOWED_ORIGINS` environment variables in your hosting provider.
- **Frontend:** Can be dragged-and-dropped into Netlify, Vercel, or GitHub Pages. Just ensure `API_BASE` in `assets/js/api.js` points to your deployed backend URL instead of localhost.
