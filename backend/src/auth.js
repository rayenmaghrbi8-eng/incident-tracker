// Authentification avec le module crypto de Node (aucune dépendance en plus)
const crypto = require('node:crypto');

const DURATION = 8 * 60 * 60 * 1000; // 8 heures

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  return salt + ':' + crypto.scryptSync(password, salt, 64).toString('hex');
}

function checkPassword(password, stored) {
  const [salt, hash] = stored.split(':');
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), crypto.scryptSync(password, salt, 64));
}

const sign = (data, secret) => crypto.createHmac('sha256', secret).update(data).digest('base64url');

// Jeton signé : contenu.signature
function createToken(user, secret, now = Date.now()) {
  const data = Buffer.from(JSON.stringify({ username: user.username, role: user.role, exp: now + DURATION })).toString('base64url');
  return data + '.' + sign(data, secret);
}

function readToken(token, secret, now = Date.now()) {
  const [data, signature] = String(token).split('.');
  if (!data || !signature) return null;
  const expected = Buffer.from(sign(data, secret));
  const received = Buffer.from(signature);
  if (expected.length !== received.length || !crypto.timingSafeEqual(expected, received)) return null;
  const user = JSON.parse(Buffer.from(data, 'base64url'));
  return user.exp > now ? user : null;
}

module.exports = { hashPassword, checkPassword, createToken, readToken };
