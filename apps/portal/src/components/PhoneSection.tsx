import type { ChildProfile, PairingCode } from '@journeybuddy/shared';
import { useEffect, useState } from 'react';
import { api } from '../services/api';

/** Connect the child's phone with a short-lived code (US-16). The child never needs an email or password. */
export function PhoneSection({ child, onChange }: { child: ChildProfile; onChange: () => void }) {
  const [code, setCode] = useState<PairingCode>();
  const [error, setError] = useState<string>();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!code) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [code]);

  const secondsLeft = code ? Math.max(0, Math.round((new Date(code.expiresAt).getTime() - now) / 1000)) : 0;
  const expired = code !== undefined && secondsLeft === 0;

  const createCode = async () => {
    setError(undefined);
    try {
      setCode(await api.createPairingCode(child.id));
      setNow(Date.now());
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const disconnect = async () => {
    if (!confirm(`Disconnect ${child.name}’s phone? They will need a new code to use the app.`)) return;
    await api.unpair(child.id);
    onChange();
  };

  return (
    <section className="block" aria-labelledby="phone-title">
      <div className="block__head">
        <h2 id="phone-title">{child.name}’s phone</h2>
        {child.pairedDevices > 0 && (
          <button className="btn btn--link btn--danger-link" onClick={disconnect}>
            Disconnect phone
          </button>
        )}
      </div>
      <p className="muted">
        {child.pairedDevices > 0
          ? `Connected. ${child.name} sees the places and contacts above.`
          : `Not connected yet. Make a code and type it into the Journey Buddy app on ${child.name}’s phone.`}
      </p>
      {code && !expired ? (
        <div className="pairing">
          <div className="code" aria-label={`Code ${code.code.split('').join(' ')}`}>
            {code.code.split('').map((d, i) => (
              <span key={i}>{d}</span>
            ))}
          </div>
          <div className="pairing__text">
            <h2>Type this code on {child.name}’s phone</h2>
            <p>
              It works once and stops working in {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')}.
            </p>
            <button className="btn btn--link" onClick={onChange}>
              I’ve typed it in
            </button>
          </div>
        </div>
      ) : (
        <div>
          <button className="btn" onClick={createCode}>
            {expired ? 'Make a new code' : 'Make a code'}
          </button>
        </div>
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  );
}
