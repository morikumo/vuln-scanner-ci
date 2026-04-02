const request = require('supertest');
const app = require('./index');

describe('GET /', () => {
  it('retourne le statut ok', async () => {
    const res = await request(app).get('/');
    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe('ok');
  });
});

describe('GET /health', () => {
  it('retourne 200 healthy', async () => {
    const res = await request(app).get('/health');
    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe('healthy');
  });
});

describe('A01 — Broken Access Control (IDOR)', () => {
  it('accède au document sans authentification', async () => {
    const res = await request(app).get('/vuln/document/1');
    expect(res.statusCode).toBe(200);
    expect(res.body.content).toBeDefined();
  });

  it('accède au document d\'un autre utilisateur', async () => {
    const res = await request(app).get('/vuln/document/2');
    expect(res.statusCode).toBe(200);
    expect(res.body.owner_id).toBe(2);
  });
});

describe('A02 — Cryptographic Failure', () => {
  it('hash MD5 retourné en clair', async () => {
    const res = await request(app)
      .post('/vuln/register')
      .send({ username: 'test', password: 'test123' });
    expect(res.statusCode).toBe(200);
    expect(res.body.hash).toHaveLength(32); // MD5 = 32 chars hex
  });
});

describe('A03 — XSS Réfléchi', () => {
  it('paramètre injecté dans le HTML sans échappement', async () => {
    const res = await request(app).get('/vuln/hello?name=<script>alert(1)</script>');
    expect(res.statusCode).toBe(200);
    expect(res.text).toContain('<script>alert(1)</script>');
  });
});

describe('A03 — SQL Injection', () => {
  it('requête construite par concaténation', async () => {
    const res = await request(app).get('/vuln/search?q=admin');
    expect(res.statusCode).toBe(200);
    expect(res.body.query).toContain("'admin'");
  });
});

describe('A05 — Security Misconfiguration', () => {
  it('expose les informations système', async () => {
    const res = await request(app).get('/vuln/config');
    expect(res.statusCode).toBe(200);
    expect(res.body.node_version).toBeDefined();
    expect(res.body.env_variables).toBeDefined();
  });
});

describe('A07 — Authentication Failure', () => {
  it('login retourne un token prévisible', async () => {
    const res = await request(app)
      .post('/vuln/login')
      .send({ username: 'admin', password: 'admin123' });
    expect(res.statusCode).toBe(200);
    expect(res.body.token).toBeDefined();
  });

  it('login échoue avec mauvais identifiants', async () => {
    const res = await request(app)
      .post('/vuln/login')
      .send({ username: 'admin', password: 'wrong' });
    expect(res.statusCode).toBe(401);
  });
});

describe('A09 — Logging de données sensibles', () => {
  it('expose les mots de passe sans authentification', async () => {
    const res = await request(app).get('/vuln/admin/logs');
    expect(res.statusCode).toBe(200);
    expect(res.body.users_passwords).toBeDefined();
    expect(res.body.users_passwords[0].p).toBeDefined();
  });
});
