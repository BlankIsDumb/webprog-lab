require('dotenv').config({ quiet: true }); // must run before anything reads process.env

const path = require('path');
const express = require('express');

const app = express();
const page = (name) => path.join(__dirname, 'public', name);

app.get('/', (req, res) => res.sendFile(page('home.html')));

app.get('/style.css', (req, res) => res.sendFile(page('style.css')));

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

const port = process.env.PORT || 3100;
app.listen(port, '127.0.0.1', (err) => {
  if (err) throw err;
  console.log(`Task Manager: http://localhost:${port}`);
});
