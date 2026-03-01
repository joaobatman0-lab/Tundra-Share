const serverless = require('serverless-http');
const express = require('express');
const app = express();

app.use(express.json());
app.use(express.static('dist'));

// Your API routes go here (copy from server.ts)
app.get('/api/auth/me', (req, res) => {
  res.json({ user: null }); // Mock for now
});

// All other /api/* routes
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'API endpoint not implemented' });
});

module.exports.handler = serverless(app);
