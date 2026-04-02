const express = require('express');
const crypto = require('crypto');
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// ──────────────────────────────────────────────
// Routes saines
// ──────────────────────────────────────────────

app.get('/', (req, res) => {
  res.json({
    status: 'ok',
    message: 'vuln-scanner-ci lab is running',
    warning: 'This app contains intentional vulnerabilities for educational purposes',
  });
});

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'healthy' });
});

// ──────────────────────────────────────────────
// Base de données simulée en mémoire
// ──────────────────────────────────────────────

const users = [
  { id: 1, username: 'admin', password: 'admin123', role: 'admin', email: 'admin@demo.com' },
  { id: 2, username: 'alice', password: 'password', role: 'user',  email: 'alice@demo.com' },
  { id: 3, username: 'bob',   password: '123456',   role: 'user',  email: 'bob@demo.com'   },
];

const documents = [
  { id: 1, owner_id: 1, content: 'Document confidentiel admin' },
  { id: 2, owner_id: 2, content: 'Document privé Alice' },
  { id: 3, owner_id: 3, content: 'Document privé Bob' },
];

const auditLog = [];

// ──────────────────────────────────────────────
// A01 — Broken Access Control (IDOR)
// ──────────────────────────────────────────────
app.get('/vuln/document/:id', (req, res) => {
  const doc = documents.find(d => d.id === parseInt(req.params.id));
  if (!doc) return res.status(404).json({ error: 'Document non trouvé' });
  // ❌ Aucune vérification de propriété
  res.json(doc);
});

// ──────────────────────────────────────────────
// A01 — Mass Assignment
// ──────────────────────────────────────────────
app.put('/vuln/user/:id', (req, res) => {
  const user = users.find(u => u.id === parseInt(req.params.id));
  if (!user) return res.status(404).json({ error: 'Utilisateur non trouvé' });
  // ❌ Tous les champs du body écrasent l'objet — escalade de privilèges possible
  Object.assign(user, req.body);
  res.json({ message: 'Utilisateur mis à jour', user });
});

// ──────────────────────────────────────────────
// A02 — Cryptographic Failure (MD5)
// ──────────────────────────────────────────────
app.post('/vuln/register', (req, res) => {
  const { username, password } = req.body;
  // ❌ MD5 est cryptographiquement cassé
  const hashedPassword = crypto.createHash('md5').update(password).digest('hex');
  res.json({ message: 'Utilisateur créé', hash: hashedPassword });
});

// ──────────────────────────────────────────────
// A03 — XSS Réfléchi
// ──────────────────────────────────────────────
app.get('/vuln/hello', (req, res) => {
  const name = req.query.name || 'visiteur';
  // ❌ Injection directe dans le HTML sans échappement
  res.setHeader('Content-Type', 'text/html');
  res.send(`<html><body><h1>Bonjour ${name} !</h1></body></html>`);
});

// ──────────────────────────────────────────────
// A03 — SQL Injection simulée
// ──────────────────────────────────────────────
app.get('/vuln/search', (req, res) => {
  const query = req.query.q || '';
  // ❌ Concaténation de chaînes — injection possible
  const fakeQuery = `SELECT * FROM users WHERE username = '${query}'`;
  const results = users.filter(u => u.username.includes(query));
  res.json({ query: fakeQuery, results });
});

// ──────────────────────────────────────────────
// A05 — Security Misconfiguration
// ──────────────────────────────────────────────
app.get('/vuln/config', (req, res) => {
  // ❌ Exposition d'informations sensibles sur l'environnement
  res.json({
    node_version:  process.version,
    environment:   process.env.NODE_ENV || 'development',
    platform:      process.platform,
    env_variables: Object.keys(process.env),
    uptime:        process.uptime(),
  });
});

// ──────────────────────────────────────────────
// A07 — Authentication Failure (token prévisible)
// ──────────────────────────────────────────────
app.post('/vuln/login', (req, res) => {
  const { username, password } = req.body;
  const user = users.find(u => u.username === username && u.password === password);
  if (!user) {
    // ❌ Mot de passe loggé en clair
    console.log(`[LOGIN FAILED] username=${username} password=${password}`);
    return res.status(401).json({ error: 'Identifiants invalides' });
  }
  // ❌ Token prévisible basé sur timestamp
  const token = Buffer.from(`${username}:${Date.now()}`).toString('base64');
  res.json({ token, user: { id: user.id, username: user.username, role: user.role } });
});

// ──────────────────────────────────────────────
// A09 — Logging de données sensibles
// ──────────────────────────────────────────────
app.get('/vuln/admin/logs', (req, res) => {
  // ❌ Aucune authentification + exposition des mots de passe
  auditLog.push({ timestamp: new Date().toISOString(), ip: req.ip });
  res.json({ logs: auditLog, users_passwords: users.map(u => ({ u: u.username, p: u.password })) });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`⚠️  vuln-scanner-ci lab running on port ${PORT}`);
  });
}

module.exports = app;
