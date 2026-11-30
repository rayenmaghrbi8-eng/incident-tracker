const CATEGORIES = ['materiel', 'reseau', 'logiciel', 'autre'];
const PRIORITIES = ['basse', 'moyenne', 'haute'];
const STATUSES = ['nouveau', 'en_cours', 'resolu'];

// Vérifie les données reçues et retourne { errors, data }
function validateIncident(body = {}) {
  const errors = [];
  const text = (v) => (typeof v === 'string' ? v.trim() : '');
  const data = {
    title: text(body.title),
    location: text(body.location),
    category: body.category,
    priority: body.priority || 'moyenne',
    status: body.status || 'nouveau',
    description: text(body.description),
  };
  if (!data.title || data.title.length > 120) errors.push('title invalide');
  if (!data.location || data.location.length > 80) errors.push('location invalide');
  if (!CATEGORIES.includes(data.category)) errors.push('category invalide');
  if (!PRIORITIES.includes(data.priority)) errors.push('priority invalide');
  if (!STATUSES.includes(data.status)) errors.push('status invalide');
  return { errors, data };
}

module.exports = { validateIncident };
