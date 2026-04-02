# vuln-scanner-ci

![CI + ZAP Scan](https://github.com/morikumo/vuln-scanner-ci/actions/workflows/ci.yml/badge.svg)
![OWASP Top 10](https://img.shields.io/badge/OWASP-Top%2010%202021-red)
![ZAP](https://img.shields.io/badge/OWASP%20ZAP-Full%20Scan-blue)

Pipeline CI/CD qui teste et scanne automatiquement une application web volontairement vulnérable avec **OWASP ZAP**. Démontre la détection dynamique (DAST) des vulnérabilités de l'**OWASP Top 10** dans une chaîne DevSecOps.

> **Lab éducatif uniquement.** Les vulnérabilités sont intentionnelles et documentées. Ne jamais déployer ce code en production.

---

## 🏗️ Architecture du pipeline

```
Push sur main
      │
      ▼
┌──────────────────┐
│  🧪 Tests Jest   │  ← Vérifie que chaque vulnérabilité est bien présente
└────────┬─────────┘
         │ (si succès)
         ▼
┌──────────────────┐
│  🚀 Démarrage    │  ← L'app vulnérable démarre sur localhost:3000
│     de l'app     │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│  🔍 ZAP Baseline │  ← Headers manquants, misconfigurations (rapide)
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│  🔍 ZAP Full     │  ← XSS, injections, auth failures (complet)
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│  📊 Rapport HTML │  ← Artifact GitHub (30 jours)
└──────────────────┘
```

---

## 🛠️ Stack technique

| Outil | Rôle |
|---|---|
| **Node.js + Express** | Application cible volontairement vulnérable |
| **Jest + Supertest** | Tests unitaires des routes vulnérables |
| **GitHub Actions** | Orchestration du pipeline |
| **OWASP ZAP Baseline** | Scan rapide (headers, misconfigs) |
| **OWASP ZAP Full Scan** | Scan actif complet (XSS, injections...) |

---

## 🐛 Vulnérabilités OWASP Top 10 démontrées

| OWASP | Vulnérabilité | Endpoint | Payload exemple |
|---|---|---|---|
| **A01** | IDOR | `GET /vuln/document/:id` | `/vuln/document/2` sans auth |
| **A01** | Mass Assignment | `PUT /vuln/user/:id` | `{"role":"admin"}` |
| **A02** | MD5 (algo cassé) | `POST /vuln/register` | Hash retourné en clair |
| **A03** | XSS Réfléchi | `GET /vuln/hello?name=` | `?name=<script>alert(1)</script>` |
| **A03** | SQL Injection | `GET /vuln/search?q=` | `?q='OR'1'='1` |
| **A05** | Config exposée | `GET /vuln/config` | Variables d'env listées |
| **A07** | Token prévisible | `POST /vuln/login` | Token = base64(user:timestamp) |
| **A09** | Logs sensibles | `GET /vuln/admin/logs` | Mots de passe en clair |

---

## 📁 Structure du projet

```
vuln-scanner-ci/
├── app/
│   ├── index.js          # App Express avec routes vulnérables intégrées
│   ├── index.test.js     # Tests Jest (vérifient les vulnérabilités)
│   └── package.json
├── Dockerfile
├── .zap/
│   └── rules.tsv         # Seuils d'alerte ZAP (FAIL/WARN/IGNORE)
├── .github/
│   └── workflows/
│       └── ci.yml        # Pipeline complet
├── .gitignore
└── README.md
```

---

## 🚀 Lancer en local

```bash
cd app
npm install
node index.js
# → http://localhost:3000
```

### Tester les vulnérabilités manuellement

```bash
# XSS réfléchi
curl "http://localhost:3000/vuln/hello?name=<script>alert(1)</script>"

# IDOR — accès au document d'Alice sans être connecté
curl "http://localhost:3000/vuln/document/2"

# SQL Injection
curl "http://localhost:3000/vuln/search?q='OR'1'='1"

# Config système exposée
curl "http://localhost:3000/vuln/config"

# Logs avec mots de passe en clair
curl "http://localhost:3000/vuln/admin/logs"

# Login — token prévisible
curl -X POST http://localhost:3000/vuln/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'
```

---

## 📊 Lire les rapports ZAP

Après chaque run → **Actions → Artifacts** → télécharger `zap-baseline-report` ou `zap-full-report`

| Couleur | Niveau | Action |
|---|---|---|
| 🔴 Rouge | High | Vulnérabilité critique |
| 🟠 Orange | Medium | Vulnérabilité importante |
| 🟡 Jaune | Low | Bonne pratique non respectée |
| 🔵 Bleu | Informational | Informatif |

---

## 🔄 Scan hebdomadaire automatique

Le pipeline se déclenche automatiquement **tous les lundis à 6h** via cron GitHub Actions, en plus des push/PR.

---

## 📚 Références

- [OWASP Top 10 2021](https://owasp.org/Top10/)
- [OWASP ZAP](https://www.zaproxy.org/)
- [OWASP Testing Guide](https://owasp.org/www-project-web-security-testing-guide/)
- [OWASP Cheat Sheet Series](https://cheatsheetseries.owasp.org/)

---

## 📄 Licence

MIT
