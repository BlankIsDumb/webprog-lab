require('dotenv').config({ quiet: true }); // must run before anything reads process.env

const path = require('path');
const express = require('express');
const session = require('express-session');
const pool = require('./db');
const authRoutes = require('./routes/auth');

if (!process.env.SESSION_SECRET) {
  throw new Error('SESSION_SECRET is missing: copy .env.example to .env and fill it in');
}

const app = express();
const page = (name) => path.join(__dirname, 'public', name);

// Sessions live in memory (fine for the lab): restarting the server logs everyone out.
app.use(session({
  name: 'sid',
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 24 * 60 * 60 * 1000,
  },
}));

app.use(authRoutes);

app.get('/', (req, res) => {
  if (!req.session.userId) return res.redirect('/login');
  res.sendFile(page('home.html'));
});

app.get('/login', (req, res) => {
  if (req.session.userId) return res.redirect('/');
  res.sendFile(page('login.html'));
});

app.get('/style.css', (req, res) => res.sendFile(page('style.css')));

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

app.get('/api/me', async (req, res) => {
  if (!req.session.userId) return res.status(401).json({ error: 'Not signed in' });
  const [rows] = await pool.query(
    'SELECT id, email, name, picture FROM users WHERE id = ?',
    [req.session.userId]
  );
  if (!rows.length) return res.status(401).json({ error: 'Not signed in' });
  res.json(rows[0]);
});

// Log the reason on the server, send the browser a safe message.
app.use((err, req, res, next) => {
  console.error(`${req.method} ${req.path} failed:`, err.message);
  if (res.headersSent) return next(err);
  res.status(500).json({ error: 'Something went wrong' });
});

const port = process.env.PORT || 3100;
app.listen(port, '127.0.0.1', (err) => {
  if (err) throw err;
  console.log(`Task Manager: http://localhost:${port}`);
});
