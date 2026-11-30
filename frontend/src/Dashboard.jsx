import React, { useEffect, useState } from 'react';
import { request } from './api.js';

const CATEGORIES = { materiel: 'Matériel', reseau: 'Réseau', logiciel: 'Logiciel', autre: 'Autre' };
const PRIORITIES = { basse: 'Basse', moyenne: 'Moyenne', haute: 'Haute' };
const STATUSES = { nouveau: 'Nouveau', en_cours: 'En cours', resolu: 'Résolu' };
const EMPTY = { title: '', location: '', category: 'materiel', priority: 'moyenne', status: 'nouveau', description: '' };

const Options = ({ values }) =>
  Object.entries(values).map(([k, v]) => <option key={k} value={k}>{v}</option>);

export default function Dashboard({ user, onLogout }) {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(null); // null = fenêtre fermée
  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');

  const admin = user.role === 'admin';

  const run = async (action) => {
    try {
      setError('');
      await action?.();
      setItems(await request('/incidents'));
    } catch (e) {
      setError(e.message);
    }
  };
  useEffect(() => { run(); }, []);

  const field = (name) => ({
    value: form[name],
    onChange: (e) => setForm({ ...form, [name]: e.target.value }),
  });
  const submit = (e) => {
    e.preventDefault();
    run(async () => {
      await request('/incidents' + (form.id ? '/' + form.id : ''), form.id ? 'PUT' : 'POST', form);
      setForm(null);
    });
  };

  const shown = items.filter(
    (i) =>
      (!status || i.status === status) &&
      (!category || i.category === category) &&
      `${i.title} ${i.location}`.toLowerCase().includes(search.toLowerCase())
  );
  const count = (k) => items.filter((i) => i.status === k).length;
  const rate = items.length ? Math.round((100 * count('resolu')) / items.length) : 0;

  return (
    <>
      <nav>
        <div className="brand"><span>!</span>IncidentDesk</div>
        <div className="user">
          <b>{user.username}</b>
          <em>{user.role === 'admin' ? 'Administrateur' : 'Utilisateur'}</em>
          <button className="ghost" onClick={onLogout}>Déconnexion</button>
        </div>
      </nav>
      <main>
        <header>
          <div>
            <h1>{admin ? 'Tableau de bord' : 'Mes incidents'}</h1>
            <p>Taux de résolution : {rate} %</p>
          </div>
          <button className="primary" onClick={() => setForm(EMPTY)}>+ Nouvel incident</button>
        </header>

        {error && !form && <p className="error">{error}</p>}

        <section className="stats">
          <button className={status === '' ? 'active' : ''} onClick={() => setStatus('')}>
            <strong>{items.length}</strong>Tous
          </button>
          {Object.entries(STATUSES).map(([k, v]) => (
            <button key={k} className={`${k} ${status === k ? 'active' : ''}`} onClick={() => setStatus(k)}>
              <strong>{count(k)}</strong>{v}
            </button>
          ))}
        </section>

        <section className="panel">
          <div className="toolbar">
            <input type="search" aria-label="Rechercher" placeholder="Rechercher un titre ou un lieu" value={search} onChange={(e) => setSearch(e.target.value)} />
            <select aria-label="Filtrer par catégorie" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">Toutes les catégories</option>
              <Options values={CATEGORIES} />
            </select>
          </div>
          <div className="scroll">
            <table>
              <thead>
                <tr><th>Incident</th><th>Catégorie</th><th>Priorité</th><th>Signalé par</th><th>Statut</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {shown.map((i) => (
                  <tr key={i.id}>
                    <td><b>{i.title}</b><small>{i.location}{i.description && ' · ' + i.description}</small></td>
                    <td>{CATEGORIES[i.category]}</td>
                    <td><span className={'badge ' + i.priority}>{PRIORITIES[i.priority]}</span></td>
                    <td>{i.created_by}<small>{new Date(i.created_at).toLocaleDateString('fr-FR')}</small></td>
                    <td>
                      {admin ? (
                        <select aria-label="Statut" className={'status ' + i.status} value={i.status}
                                onChange={(e) => run(() => request('/incidents/' + i.id, 'PUT', { ...i, status: e.target.value }))}>
                          <Options values={STATUSES} />
                        </select>
                      ) : (
                        <span className={'badge ' + i.status}>{STATUSES[i.status]}</span>
                      )}
                    </td>
                    <td className="actions">
                      {(admin || i.status === 'nouveau') ? (
                        <button className="ghost" onClick={() => setForm(i)}>Modifier</button>
                      ) : '—'}
                      {admin && (
                        <button className="ghost danger" onClick={() => window.confirm('Supprimer cet incident ?') && run(() => request('/incidents/' + i.id, 'DELETE'))}>Supprimer</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {shown.length === 0 && <p className="empty">Aucun incident à afficher.</p>}
        </section>
      </main>

      {form && (
        <div className="overlay">
          <form className="modal" onSubmit={submit}>
            <h2>{form.id ? 'Modifier l’incident' : 'Nouvel incident'}</h2>
            {error && <p className="error">{error}</p>}
            <label className="wide">Titre<input required autoFocus maxLength="120" {...field('title')} /></label>
            <label className="wide">Lieu<input required maxLength="80" placeholder="Salle B12" {...field('location')} /></label>
            <label>Catégorie<select {...field('category')}><Options values={CATEGORIES} /></select></label>
            <label>Priorité<select {...field('priority')}><Options values={PRIORITIES} /></select></label>
            <label className="wide">Description<textarea rows="3" {...field('description')} /></label>
            <div className="wide buttons">
              <button type="button" className="ghost" onClick={() => setForm(null)}>Annuler</button>
              <button className="primary">Enregistrer</button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
