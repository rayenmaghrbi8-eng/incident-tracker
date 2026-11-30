import React, { useState } from 'react';
import Login from './Login.jsx';
import Dashboard from './Dashboard.jsx';
import { getSession, saveSession } from './api.js';

export default function App() {
  const [user, setUser] = useState(getSession);
  const change = (session) => { saveSession(session); setUser(session); };
  return user ? <Dashboard user={user} onLogout={() => change(null)} /> : <Login onLogin={change} />;
}
