const express = require('express');
const path = require('path');
const analyzeFoodHandler = require('./api/analyze-food');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));

// Mount existing Vercel-style API route
app.all('/api/analyze-food', (req, res, next) => {
  Promise.resolve(analyzeFoodHandler(req, res)).catch(next);
});

// Serve the single-page index.html frontend
app.get(['/', '/index.html'], (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.use((err, req, res, next) => {
  console.error(err);
  if (!res.headersSent) {
    res.status(500).json({ ok: false, error: err.message || 'Internal Server Error' });
  }
});

app.listen(PORT, HOST, () => {
  console.log(`BlueCal AI server running at http://${HOST}:${PORT}`);
});
