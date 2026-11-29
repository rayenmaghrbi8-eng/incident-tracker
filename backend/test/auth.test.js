const test = require('node:test');
const assert = require('node:assert');
const a = require('../src/auth');

test('mot de passe haché et vérifié', () => {
  const h = a.hashPassword('secret123');
  assert.ok(!h.includes('secret123'));
  assert.ok(a.checkPassword('secret123', h));
  assert.ok(!a.checkPassword('faux', h));
});

test('jeton valide, falsifié ou expiré', () => {
  const t = a.createToken({ username: 'ali', role: 'user' }, 'cle');
  assert.strictEqual(a.readToken(t, 'cle').username, 'ali');
  assert.strictEqual(a.readToken(t, 'autre'), null);
  assert.strictEqual(a.readToken(t + 'x', 'cle'), null);
  assert.strictEqual(a.readToken(t, 'cle', Date.now() + 9 * 3600 * 1000), null);
});
