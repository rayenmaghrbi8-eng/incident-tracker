const express = require('express');
const { Pool } = require('pg');
const client = require('prom-client');
const { validateIncident } = require('./validate');
const auth = require('./auth');

const app = express();
const pool = new Pool(); // lit les variables PGHOST, PGUSER, PGPASSWORD...
app.use(express.json());

const SECRET = process.env.JWT_SECRET;
if (!SECRET || !process.env.ADMIN_PASSWORD) throw new Error('JWT_SECRET et ADMIN_PASSWORD sont obligatoires (fichier .env)');

// Métriques Prometheus
client.collectDefaultMetrics();
const requests = new client.Counter({
  name: 'http_requests_total',
  help: 'Nombre de requêtes HTTP',
  labelNames: ['method', 'status'],
});

// Logs + comptage des requêtes
app.use((req, res, next) => {
  res.on('finish', () => {
    if (req.path === '/metrics' || req.path === '/health') return;
    requests.inc({ method: req.method, status: res.statusCode });
    console.log(JSON.stringify({ time: new Date().toISOString(), method: req.method, url: req.originalUrl, status: res.statusCode }));
  });
  next();
});

const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);

app.get('/health', wrap(async (req, res) => {
  await pool.query('SELECT 1');
  res.json({ status: 'ok' });
}));

app.get('/metrics', wrap(async (req, res) => {
  res.set('Content-Type', client.register.contentType);
  res.send(await client.register.metrics());
}));

// ---- Authentification ----
const session = (user) => ({ token: auth.createToken(user, SECRET), username: user.username, role: user.role });
const credentials = (body = {}) => ({
  username: typeof body.username === 'string' ? body.username.trim().toLowerCase() : '',
  password: typeof body.password === 'string' ? body.password : '',
});

app.post('/api/auth/register', wrap(async (req, res) => {
  const { username, password } = credentials(req.body);
  if (!/^[a-z0-9_.-]{3,30}$/.test(username) || password.length < 6 || password.length > 100) {
    return res.status(400).json({ error: 'Identifiant (3 à 30 caractères) ou mot de passe (6 minimum) invalide' });
  }
  const { rows } = await pool.query(
    `INSERT INTO users (username, password_hash) VALUES ($1, $2)
     ON CONFLICT (username) DO NOTHING RETURNING username, role`,
    [username, auth.hashPassword(password)]
  );
  if (!rows[0]) return res.status(409).json({ error: 'Cet identifiant existe déjà' });
  res.status(201).json(session(rows[0]));
}));

app.post('/api/auth/login', wrap(async (req, res) => {
  const { username, password } = credentials(req.body);
  const { rows } = await pool.query('SELECT * FROM users WHERE username = $1', [username]);
  if (!rows[0] || !auth.checkPassword(password, rows[0].password_hash)) {
    return res.status(401).json({ error: 'Identifiant ou mot de passe incorrect' });
  }
  res.json(session(rows[0]));
}));

// Toutes les routes des incidents exigent une connexion
app.use('/api/incidents', (req, res, next) => {
  req.user = auth.readToken((req.headers.authorization || '').replace('Bearer ', ''), SECRET);
  if (!req.user) return res.status(401).json({ error: 'Veuillez vous connecter' });
  next();
});

// Vérifie que l'id est un entier
app.param('id', (req, res, next, id) => {
  if (!/^\d{1,9}$/.test(id)) return res.status(400).json({ error: 'id invalide' });
  next();
});

// Droits : l'administrateur voit et gère tout, l'utilisateur seulement ses incidents
const isAdmin = (req) => req.user.role === 'admin';

// READ
app.get('/api/incidents', wrap(async (req, res) => {
  const { rows } = isAdmin(req)
    ? await pool.query('SELECT * FROM incidents ORDER BY id DESC')
    : await pool.query('SELECT * FROM incidents WHERE created_by = $1 ORDER BY id DESC', [req.user.username]);
  res.json(rows);
}));

app.get('/api/incidents/:id', wrap(async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM incidents WHERE id = $1', [req.params.id]);
  if (!rows[0] || (!isAdmin(req) && rows[0].created_by !== req.user.username)) {
    return res.status(404).json({ error: 'introuvable' });
  }
  res.json(rows[0]);
}));

// CREATE
app.post('/api/incidents', wrap(async (req, res) => {
  const { errors, data: d } = validateIncident(req.body);
  if (errors.length) return res.status(400).json({ errors });
  if (!isAdmin(req)) d.status = 'nouveau'; // seul l'administrateur change le statut
  const { rows } = await pool.query(
    `INSERT INTO incidents (title, location, category, priority, status, description, created_by)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
    [d.title, d.location, d.category, d.priority, d.status, d.description, req.user.username]
  );
  res.status(201).json(rows[0]);
}));

// UPDATE
app.put('/api/incidents/:id', wrap(async (req, res) => {
  const { errors, data: d } = validateIncident(req.body);
  if (errors.length) return res.status(400).json({ errors });
  if (!isAdmin(req)) {
    const found = (await pool.query('SELECT * FROM incidents WHERE id = $1', [req.params.id])).rows[0];
    if (!found || found.created_by !== req.user.username) return res.status(404).json({ error: 'introuvable' });
    if (found.status !== 'nouveau') return res.status(403).json({ error: 'Incident déjà pris en charge' });
    d.status = 'nouveau';
  }
  const { rows } = await pool.query(
    `UPDATE incidents SET title=$1, location=$2, category=$3, priority=$4, status=$5, description=$6
     WHERE id=$7 RETURNING *`,
    [d.title, d.location, d.category, d.priority, d.status, d.description, req.params.id]
  );
  if (!rows[0]) return res.status(404).json({ error: 'introuvable' });
  res.json(rows[0]);
}));

// DELETE
app.delete('/api/incidents/:id', wrap(async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Réservé à l’administrateur' });
  const { rowCount } = await pool.query('DELETE FROM incidents WHERE id = $1', [req.params.id]);
  if (!rowCount) return res.status(404).json({ error: 'introuvable' });
  res.status(204).end();
}));

app.use((err, req, res, next) => {
  console.error(err.message);
  res.status(err.status || 500).json({ error: 'erreur serveur' });
});

const port = process.env.PORT || 3000;

// Crée le compte administrateur au premier démarrage, puis lance l'API
pool
  .query(
    `INSERT INTO users (username, password_hash, role) VALUES ('admin', $1, 'admin')
     ON CONFLICT (username) DO NOTHING`,
    [auth.hashPassword(process.env.ADMIN_PASSWORD)]
  )
  .then(() => app.listen(port, () => console.log(`API démarrée sur le port ${port}`)))
  .catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
