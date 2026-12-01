import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { Field } from '../components/Field';
import { authErrorMessage, useAuth } from '../hooks/useAuth';

/** Parent sign up and log in (US-15). */
export function AuthPage({ mode }: { mode: 'login' | 'signup' }) {
  const { logIn, signUp } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const isSignup = mode === 'signup';

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(undefined);
    try {
      await (isSignup ? signUp : logIn)(email.trim(), password);
    } catch (err) {
      setError(authErrorMessage(err));
      setBusy(false);
    }
  };

  return (
    <main className="auth">
      <form className="auth__box" onSubmit={submit}>
        <img className="auth__badge" src="/icons/badge.svg" alt="" />
        <h1>{isSignup ? 'Create your parent account' : 'Log in to Journey Buddy'}</h1>
        <p className="muted">
          {isSignup
            ? 'Choose the places your child may travel to and who they can call for help.'
            : 'See your child’s places, contacts and phone.'}
        </p>
        <Field label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <Field
          label="Password"
          type="password"
          autoComplete={isSignup ? 'new-password' : 'current-password'}
          minLength={6}
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn" type="submit" disabled={busy}>
          {isSignup ? 'Create account' : 'Log in'}
        </button>
        <p className="auth__switch">
          {isSignup ? 'Already have an account? ' : 'New here? '}
          <Link to={isSignup ? '/' : '/signup'}>{isSignup ? 'Log in' : 'Create an account'}</Link>
        </p>
      </form>
    </main>
  );
}
