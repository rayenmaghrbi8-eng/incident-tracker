const KEY = 'session';

export const getSession = () => JSON.parse(localStorage.getItem(KEY) || 'null');
export const saveSession = (s) =>
  s ? localStorage.setItem(KEY, JSON.stringify(s)) : localStorage.removeItem(KEY);

export async function request(path, method = 'GET', body) {
  const session = getSession();
  const res = await fetch('/api' + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(session && { Authorization: 'Bearer ' + session.token }),
    },
    body: body && JSON.stringify(body),
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    // Session expirée : retour à la page de connexion
    if (res.status === 401 && session) { saveSession(null); window.location.reload(); }
    throw new Error(data.error || (data.errors || []).join(', ') || 'Erreur ' + res.status);
  }
  return data;
}
