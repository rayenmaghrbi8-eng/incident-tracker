const test = require('node:test');
const assert = require('node:assert');
const { validateIncident } = require('../src/validate');

test('accepte un incident valide', () => {
  const { errors, data } = validateIncident({ title: ' Panne ', location: 'B1', category: 'reseau' });
  assert.deepStrictEqual(errors, []);
  assert.strictEqual(data.title, 'Panne');
  assert.strictEqual(data.status, 'nouveau');
});

test('refuse un incident vide', () => {
  assert.ok(validateIncident({}).errors.length >= 3);
});

test('refuse un statut inconnu', () => {
  const { errors } = validateIncident({ title: 'a', location: 'b', category: 'autre', status: 'x' });
  assert.deepStrictEqual(errors, ['status invalide']);
});
