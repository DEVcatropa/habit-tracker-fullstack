import { useEffect, useState } from 'react';
import { api, dayKey, lastDays } from './api.js';

const WEEK = lastDays(7);
const TODAY = dayKey(new Date());

export default function Dashboard({ session, onLogout }) {
  const [habits, setHabits] = useState(null);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const token = session.token;

  async function call(fn) {
    setError('');
    try {
      await fn();
    } catch (err) {
      if (err.status === 401) return onLogout();
      setError(err.message);
    }
  }

  const load = () => call(async () => setHabits(await api(`/habits?today=${TODAY}`, { token })));
  useEffect(() => {
    load();
  }, []);

  const add = (e) => {
    e.preventDefault();
    call(async () => {
      await api('/habits', { token, method: 'POST', body: { name } });
      setName('');
      await load();
    });
  };
  const toggle = (id, day) =>
    call(async () => {
      await api(`/habits/${id}/toggle`, { token, method: 'POST', body: { day } });
      await load();
    });
  const remove = (h) => {
    if (confirm(`Delete "${h.name}"?`)) call(async () => (await api(`/habits/${h.id}`, { token, method: 'DELETE' }), load()));
  };

  const doneToday = habits?.filter((h) => h.days.includes(TODAY)).length ?? 0;

  return (
    <main className="dash">
      <header className="topbar">
        <div className="brand">
          <span className="logo" aria-hidden="true">✓</span>
          <h1>Habit Tracker</h1>
        </div>
        <div className="user">
          <span className="muted">{session.email}</span>
          <button className="ghost" onClick={onLogout}>Log out</button>
        </div>
      </header>

      {habits && habits.length > 0 && (
        <section className="summary card">
          <div>
            <strong>{doneToday}/{habits.length}</strong>
            <span className="muted">done today</span>
          </div>
          <div className="bar" aria-hidden="true">
            <span style={{ width: `${(doneToday / habits.length) * 100}%` }} />
          </div>
        </section>
      )}

      <form className="add card" onSubmit={add}>
        <input aria-label="New habit" placeholder="New habit, e.g. Drink 2L of water" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
        <button className="primary" disabled={!name.trim()}>Add</button>
      </form>

      {error && <p className="error" role="alert">{error}</p>}

      <section className="card habits">
        <div className="row head">
          <span />
          {WEEK.map((d) => (
            <span key={d} className={`day ${dayKey(d) === TODAY ? 'today' : ''}`}>
              {d.toLocaleDateString('en', { weekday: 'short' })}
              <small>{d.getDate()}</small>
            </span>
          ))}
          <span className="streak-h">Streak</span>
        </div>

        {habits === null && <p className="muted pad">Loading…</p>}
        {habits?.length === 0 && <p className="muted pad">No habits yet. Add your first one above.</p>}

        {habits?.map((h) => (
          <div className="row" key={h.id}>
            <span className="name">
              {h.name}
              <button className="icon" aria-label={`Delete ${h.name}`} onClick={() => remove(h)}>×</button>
            </span>
            {WEEK.map((d) => {
              const k = dayKey(d);
              const done = h.days.includes(k);
              return (
                <button
                  key={k}
                  className={`check ${done ? 'done' : ''}`}
                  aria-pressed={done}
                  aria-label={`${h.name} on ${k}`}
                  onClick={() => toggle(h.id, k)}
                >
                  {done ? '✓' : ''}
                </button>
              );
            })}
            <span className={`streak ${h.streak ? 'on' : ''}`}>🔥 {h.streak}</span>
          </div>
        ))}
      </section>
    </main>
  );
}
