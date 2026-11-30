import React, { useState } from 'react';
import { request } from './api.js';

export default function Login({ onLogin }) {
  const [register, setRegister] = useState(false);
  const [form, setForm] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const field = (name) => ({
    value: form[name],
    onChange: (e) => setForm({ ...form, [name]: e.target.value }),
  });

  const submit = async (e) => {
    e.preventDefault();
    try {
      setError('');
      onLogin(await request('/auth/' + (register ? 'register' : 'login'), 'POST', form));
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="login">
      <aside>
        <div className="brand"><span>!</span>IncidentDesk</div>
        <h1>Signalez une panne, suivez sa résolution.</h1>
        <p>La plateforme de suivi des incidents techniques de la faculté.</p>
      </aside>
      <form onSubmit={submit}>
        <h2>{register ? 'Créer un compte' : 'Connexion'}</h2>
        {error && <p className="error">{error}</p>}
        <label>Identifiant<input required minLength="3" maxLength="30" autoComplete="username" {...field('username')} /></label>
        <label>Mot de passe<input required type="password" minLength={register ? 6 : 1} autoComplete={register ? 'new-password' : 'current-password'} {...field('password')} /></label>
        <button className="primary">{register ? 'Créer mon compte' : 'Se connecter'}</button>
        <button type="button" className="link" onClick={() => { setRegister(!register); setError(''); }}>
          {register ? 'J’ai déjà un compte' : 'Créer un nouveau compte'}
        </button>
      </form>
    </div>
  );
}
