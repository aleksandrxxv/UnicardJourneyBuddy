import type { SavedDestination } from '@journeybuddy/shared';
import { useState, type FormEvent } from 'react';
import { useLoad } from '../hooks/useLoad';
import { api, type PlaceIcon, type PlaceInput } from '../services/api';
import { Field } from './Field';

const icons: { value: PlaceIcon; label: string }[] = [
  { value: 'home', label: 'House' },
  { value: 'school', label: 'School' },
  { value: 'pool', label: 'Sport' },
  { value: 'pin', label: 'Other' },
];

export function PlaceIconImage({ icon }: { icon?: string }) {
  const known = icons.some((i) => i.value === icon) ? icon : 'pin';
  return (
    <span className="row__icon">
      <img src={`/icons/${known}.svg`} alt="" />
    </span>
  );
}

/** Places the child may travel to (US-17). Only these appear in the child's app (US-02). */
export function PlacesSection({ childId, childName }: { childId: string; childName: string }) {
  const places = useLoad(() => api.destinations(childId), [childId]);
  const [editing, setEditing] = useState<SavedDestination | 'new' | null>(null);

  const remove = async (place: SavedDestination) => {
    if (!confirm(`Remove ${place.label}? ${childName} won’t be able to plan trips there any more.`)) return;
    await api.removePlace(childId, place.id);
    places.reload();
  };

  return (
    <section className="block" aria-labelledby="places-title">
      <div className="block__head">
        <h2 id="places-title">Places {childName} may go</h2>
        {editing === null && (
          <button className="btn btn--secondary" onClick={() => setEditing('new')}>
            Add place
          </button>
        )}
      </div>
      {places.error && <p className="error">{places.error}</p>}
      {places.data?.length === 0 && editing === null && (
        <p className="muted">No places yet. Add the places {childName} travels to on their own, like school or a club.</p>
      )}
      {(places.data?.length ?? 0) > 0 && (
        <ul className="rows">
          {places.data!.map((p) => (
            <li className="row" key={p.id}>
              <PlaceIconImage icon={p.icon} />
              <div className="row__text">
                <div className="row__title">{p.label}</div>
                <div className="small muted">{p.address}</div>
              </div>
              <div className="row__actions">
                <button className="btn btn--link" onClick={() => setEditing(p)}>
                  Edit
                </button>
                <button className="btn btn--link btn--danger-link" onClick={() => remove(p)}>
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {editing !== null && (
        <PlaceForm
          key={editing === 'new' ? 'new' : editing.id}
          place={editing === 'new' ? undefined : editing}
          onCancel={() => setEditing(null)}
          onSave={async (input) => {
            if (editing === 'new') await api.addPlace(childId, input);
            else await api.updatePlace(childId, editing.id, input);
            setEditing(null);
            places.reload();
          }}
        />
      )}
    </section>
  );
}

function PlaceForm({ place, onSave, onCancel }: { place?: SavedDestination; onSave: (p: PlaceInput) => Promise<void>; onCancel: () => void }) {
  const [label, setLabel] = useState(place?.label ?? '');
  const [postcode, setPostcode] = useState(place?.address?.match(/[A-Z]{1,2}\d[A-Z\d]? ?\d[A-Z]{2}$/i)?.[0] ?? '');
  const [icon, setIcon] = useState<PlaceIcon>((place?.icon as PlaceIcon) ?? 'school');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(undefined);
    try {
      await onSave({ label: label.trim(), postcode: postcode.trim(), icon });
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <form className="form" onSubmit={submit} aria-label={place ? `Edit ${place.label}` : 'Add a place'}>
      <Field label="Name of the place" required maxLength={40} value={label} onChange={(e) => setLabel(e.target.value)} placeholder="School" />
      <Field label="Postcode" required value={postcode} onChange={(e) => setPostcode(e.target.value)} placeholder="B19 2EP" autoComplete="postal-code" />
      <fieldset className="icon-choice full">
        <legend>Icon your child will see</legend>
        {icons.map((i) => (
          <label key={i.value}>
            <input type="radio" name="icon" value={i.value} checked={icon === i.value} onChange={() => setIcon(i.value)} />
            <span className="row__icon">
              <img src={`/icons/${i.value}.svg`} alt="" />
            </span>
            {i.label}
          </label>
        ))}
      </fieldset>
      {error && <p className="error full" role="alert">{error}</p>}
      <div className="form__actions">
        <button className="btn" type="submit" disabled={busy}>
          {busy ? 'Checking postcode…' : 'Save place'}
        </button>
        <button className="btn btn--secondary" type="button" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
