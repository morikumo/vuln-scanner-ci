const express = require('express');
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// ── Routes saines ──────────────────────────────
app.get('/', (req, res) => {
  res.json({
    status:  'ok',
    message: 'devops-pipeline-demo is running',
    version: process.env.npm_package_version || '1.0.0',
  });
});

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'healthy' });
});

app.get('/greet/:name', (req, res) => {
  const { name } = req.params;
  if (!name || name.trim() === '') {
    return res.status(400).json({ error: 'Name cannot be empty' });
  }
  res.json({ message: `Hello, ${name}!` });
});

// ── Routes vulnérables (lab OWASP Top 10) ──────
// ⚠️  À des fins éducatives uniquement
if (process.env.ENABLE_VULN_ROUTES === 'true') {
  const vulnRoutes = require('./vulnerable');
  app.use(vulnRoutes);
  console.warn('⚠️  Routes vulnérables activées — mode LAB uniquement');
}

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

module.exports = app;
