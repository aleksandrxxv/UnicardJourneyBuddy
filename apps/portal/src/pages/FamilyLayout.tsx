import type { ChildProfile } from '@journeybuddy/shared';
import { useState, type FormEvent } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router';
import { Field } from '../components/Field';
import { useAuth } from '../hooks/useAuth';
import { useLoad } from '../hooks/useLoad';
import { api } from '../services/api';

export interface FamilyContext {
  children: ChildProfile[];
  reloadChildren: () => void;
}

/** Top bar, the list of children on the left, the selected child on the right. */
export function FamilyLayout() {
  const { user, logOut } = useAuth();
  const children = useLoad(() => api.listChildren(), []);
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [error, setError] = useState<string>();
  const [adding, setAdding] = useState(false);

  const addChild = async (e: FormEvent) => {
    e.preventDefault();
    setError(undefined);
    try {
      const child = await api.createChild(name.trim());
      setName('');
      setAdding(false);
      children.reload();
      navigate(`/children/${child.id}`);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const list = children.data ?? [];
  const context: FamilyContext = { children: list, reloadChildren: children.reload };

  return (
    <>
      <header className="topbar">
        <img src="/icons/badge.svg" alt="" />
        <span className="topbar__name">Journey Buddy</span>
        <span className="topbar__who">{user?.email}</span>
        <button className="btn btn--secondary" onClick={() => logOut()}>
          Log out
        </button>
      </header>
      <div className="family">
        <nav className="children" aria-label="Your children">
          <h2>Your children</h2>
          {children.error && <p className="error">{children.error}</p>}
          {list.map((c) => (
            <NavLink key={c.id} className="child-link" to={`/children/${c.id}`}>
              {c.name}
              <span className="small">{c.pairedDevices > 0 ? 'Phone connected' : 'No phone connected'}</span>
            </NavLink>
          ))}
          {adding || list.length === 0 ? (
            <form className="add-child" onSubmit={addChild}>
              <Field label="Child’s first name or nickname" required maxLength={40} value={name} onChange={(e) => setName(e.target.value)} autoFocus={adding} />
              <p className="small muted">Only a first name or nickname. No surname, photo or date of birth is needed.</p>
              {error && <p className="error" role="alert">{error}</p>}
              <button className="btn" type="submit">
                Add child
              </button>
            </form>
          ) : (
            <div className="add-child">
              <button className="btn btn--secondary" onClick={() => setAdding(true)}>
                Add another child
              </button>
            </div>
          )}
        </nav>
        <main className="main">
          <Outlet context={context} />
        </main>
      </div>
    </>
  );
}
