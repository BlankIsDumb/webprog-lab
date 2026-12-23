const crypto = require('crypto');
const express = require('express');
const { OAuth2Client } = require('google-auth-library');
const pool = require('../db');

const router = express.Router();

const oauth = new OAuth2Client(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  process.env.GOOGLE_REDIRECT_URI
);

// Step 1: the login button lands here, and we send the browser to Google.
router.get('/auth/google', (req, res) => {
  if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
    return res.status(503).send('Google sign-in is not set up yet: add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to .env');
  }

  // state: proves the callback belongs to a login this browser started.
  // verifier/challenge (PKCE): a stolen code is useless without the verifier.
  const state = crypto.randomBytes(32).toString('hex');
  const verifier = crypto.randomBytes(32).toString('base64url');
  const challenge = crypto.createHash('sha256').update(verifier).digest('base64url');

  req.session.oauth = { state, verifier };

  res.redirect(oauth.generateAuthUrl({
    access_type: 'online',
    scope: ['openid', 'email', 'profile'],
    state,
    code_challenge: challenge,
    code_challenge_method: 'S256',
  }));
});

// Step 2: Google sends the browser back here with a one-time code.
router.get('/auth/google/callback', async (req, res) => {
  const { code, state, error } = req.query;
  const saved = req.session.oauth;
  delete req.session.oauth; // single use

  if (error) return res.status(400).send('Sign-in cancelled');
  if (!code || !saved || state !== saved.state) {
    return res.status(400).send('Invalid OAuth state');
  }

  try {
    // Server to server: the browser never sees these tokens.
    const { tokens } = await oauth.getToken({ code, codeVerifier: saved.verifier });

    // Checks the signature, issuer, audience and expiry.
    const ticket = await oauth.verifyIdToken({
      idToken: tokens.id_token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    const p = ticket.getPayload();

    const allowed =
      p.email_verified === true &&
      typeof p.email === 'string' &&
      p.email.toLowerCase().endsWith('@' + process.env.ALLOWED_DOMAIN);
    if (!allowed) return res.status(403).send('Use a KMITL account');

    // Step 3: our own user row and our own session.
    const user = await findOrCreateUser(p);
    req.session.regenerate((err) => {
      if (err) return res.status(500).send('Session error');
      req.session.userId = user.id;
      res.redirect('/');
    });
  } catch (err) {
    // Message only: the full error object can contain the code and client secret.
    console.error('OAuth callback failed:', err.message);
    res.status(500).send('Sign-in failed');
  }
});

router.post('/auth/logout', (req, res, next) => {
  req.session.destroy((err) => {
    if (err) return next(err);
    res.clearCookie('sid');
    res.redirect('/login');
  });
});

async function findOrCreateUser(p) {
  const [rows] = await pool.query('SELECT id FROM users WHERE google_sub = ?', [p.sub]);
  if (rows.length) return rows[0];

  const [result] = await pool.query(
    'INSERT INTO users (google_sub, email, name, picture) VALUES (?, ?, ?, ?)',
    [p.sub, p.email, p.name ?? null, p.picture ?? null]
  );
  return { id: result.insertId };
}

module.exports = router;
