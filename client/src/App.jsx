import { useState } from 'react';
import AuthPage from './AuthPage.jsx';
import Dashboard from './Dashboard.jsx';

export default function App() {
  const [session, setSession] = useState(() => JSON.parse(localStorage.getItem('session') || 'null'));

  function save(s) {
    if (s) localStorage.setItem('session', JSON.stringify(s));
    else localStorage.removeItem('session');
    setSession(s);
  }

  return session ? <Dashboard session={session} onLogout={() => save(null)} /> : <AuthPage onAuth={save} />;
}
