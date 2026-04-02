/**
 *  FICHIER DE DÉMONSTRATION — NE PAS UTILISER EN PRODUCTION
 *
 * Ce fichier contient des vulnérabilités INTENTIONNELLES basées sur
 * l'OWASP Top 10 à des fins éducatives et de démonstration CI/CD.
 * Il est scanné automatiquement par OWASP ZAP dans le pipeline vuln-scanner-ci.
 *
 * NE JAMAIS déployer ce code dans un environnement réel.
 */

const express = require('express');
const crypto = require('crypto');
const router = express.Router();

// Base de données simulée en mémoire
const users = [
  { id: 1, username: 'admin',   password: 'admin123',  role: 'admin',  email: 'admin@demo.com' },
  { id: 2, username: 'alice',   password: 'password',  role: 'user',   email: 'alice@demo.com' },
  { id: 3, username: 'bob',     password: '123456',    role: 'user',   email: 'bob@demo.com'   },
];

const documents = [
  { id: 1, owner_id: 1, content: 'Document confidentiel admin' },
  { id: 2, owner_id: 2, content: 'Document privé Alice' },
  { id: 3, owner_id: 3, content: 'Document privé Bob' },
];

// ──────────────────────────────────────────────────────────────
// A01 — Broken Access Control (IDOR)
// N'importe quel utilisateur peut accéder au document de n'importe qui
// ──────────────────────────────────────────────────────────────
router.get('/vuln/document/:id', (req, res) => {
  const doc = documents.find(d => d.id === parseInt(req.params.id));
  if (!doc) return res.status(404).json({ error: 'Document non trouvé' });
  // Aucune vérification que l'utilisateur est bien le propriétaire
  res.json(doc);
});

// ──────────────────────────────────────────────────────────────
// A02 — Cryptographic Failure
// Utilisation de MD5 (algorithme cassé) pour hasher les mots de passe
// ──────────────────────────────────────────────────────────────
router.post('/vuln/register', (req, res) => {
  const { username, password } = req.body;
  // MD5 est cryptographiquement cassé depuis des années
  const hashedPassword = crypto.createHash('md5').update(password).digest('hex');
  console.log(`[REGISTER] user=${username} password_hash=${hashedPassword}`);
  res.json({ message: 'Utilisateur créé', hash: hashedPassword });
});

// ──────────────────────────────────────────────────────────────
// A03 — XSS Réfléchi
// Le paramètre name est injecté directement dans le HTML sans échappement
// ──────────────────────────────────────────────────────────────
router.get('/vuln/hello', (req, res) => {
  const name = req.query.name || 'visiteur';
  // Injection directe dans le HTML — XSS réfléchi
  res.setHeader('Content-Type', 'text/html');
  res.send(`<html><body><h1>Bonjour ${name} !</h1></body></html>`);
});

// ──────────────────────────────────────────────────────────────
// A03 — Injection (SQL simulée)
// La requête est construite par concaténation de chaînes
// ──────────────────────────────────────────────────────────────
router.get('/vuln/search', (req, res) => {
  const query = req.query.q || '';
  // Construction de requête par concaténation — injection possible
  const fakeQuery = `SELECT * FROM users WHERE username = '${query}'`;
  console.log(`[SQL] Requête exécutée: ${fakeQuery}`);
  const results = users.filter(u => u.username.includes(query));
  res.json({ query: fakeQuery, results });
});

// ──────────────────────────────────────────────────────────────
// A05 — Security Misconfiguration
// Endpoint qui expose la configuration interne du serveur
// ──────────────────────────────────────────────────────────────
router.get('/vuln/config', (req, res) => {
  // Exposition d'informations sensibles sur l'environnement
  res.json({
    node_version:  process.version,
    environment:   process.env.NODE_ENV || 'development',
    platform:      process.platform,
    env_variables: Object.keys(process.env),
    uptime:        process.uptime(),
  });
});

// ──────────────────────────────────────────────────────────────
// A07 — Identification & Authentication Failures
// Token d'authentification prévisible basé sur le timestamp
// ──────────────────────────────────────────────────────────────
router.post('/vuln/login', (req, res) => {
  const { username, password } = req.body;
  const user = users.find(u => u.username === username && u.password === password);

  if (!user) {
    // Log du mot de passe en clair dans les logs
    console.log(`[LOGIN FAILED] username=${username} password=${password}`);
    return res.status(401).json({ error: 'Identifiants invalides' });
  }

  // Token prévisible basé sur timestamp + username en clair
  const token = Buffer.from(`${username}:${Date.now()}`).toString('base64');
  console.log(`[LOGIN SUCCESS] username=${username} token=${token}`);
  res.json({ token, user: { id: user.id, username: user.username, role: user.role } });
});

// ──────────────────────────────────────────────────────────────
// A09 — Security Logging & Monitoring Failures
// Données sensibles loggées en clair + endpoint qui expose les logs
// ──────────────────────────────────────────────────────────────
const auditLog = [];

router.get('/vuln/admin/logs', (req, res) => {
  // Aucune authentification pour accéder aux logs d'audit
  auditLog.push({
    timestamp: new Date().toISOString(),
    action:    'logs_consulted',
    ip:        req.ip,
  });
  res.json({ logs: auditLog, users_passwords: users.map(u => ({ u: u.username, p: u.password })) });
});

// ──────────────────────────────────────────────────────────────
// A01 — Mass Assignment
// Tous les champs du body sont acceptés sans filtrage
// ──────────────────────────────────────────────────────────────
router.put('/vuln/user/:id', (req, res) => {
  const user = users.find(u => u.id === parseInt(req.params.id));
  if (!user) return res.status(404).json({ error: 'Utilisateur non trouvé' });
  // Tous les champs du body écrasent l'objet user — permet d'escalader ses privilèges
  Object.assign(user, req.body);
  res.json({ message: 'Utilisateur mis à jour', user });
});

module.exports = router;
