import type { EmergencyContact } from '@journeybuddy/shared';
import { useState, type FormEvent } from 'react';
import { useLoad } from '../hooks/useLoad';
import { api, type ContactInput } from '../services/api';
import { Field } from './Field';

/** People the child can call with "I need help" (US-18). The primary contact is called first. */
export function ContactsSection({ childId, childName }: { childId: string; childName: string }) {
  const contacts = useLoad(() => api.contacts(childId), [childId]);
  const [editing, setEditing] = useState<EmergencyContact | 'new' | null>(null);

  const save = async (contact: EmergencyContact, change: Partial<ContactInput>) => {
    await api.updateContact(childId, contact.id, { ...contact, ...change });
    contacts.reload();
  };

  const remove = async (contact: EmergencyContact) => {
    if (!confirm(`Remove ${contact.name} from ${childName}’s help contacts?`)) return;
    await api.removeContact(childId, contact.id);
    contacts.reload();
  };

  return (
    <section className="block" aria-labelledby="contacts-title">
      <div className="block__head">
        <h2 id="contacts-title">Who {childName} can call for help</h2>
        {editing === null && (
          <button className="btn btn--secondary" onClick={() => setEditing('new')}>
            Add contact
          </button>
        )}
      </div>
      {contacts.error && <p className="error">{contacts.error}</p>}
      {contacts.data?.length === 0 && editing === null && (
        <p className="muted">Add at least one person. When {childName} taps “I need help”, the app calls them first.</p>
      )}
      {(contacts.data?.length ?? 0) > 0 && (
        <ul className="rows">
          {contacts.data!.map((c) => (
            <li className="row" key={c.id}>
              <span className="row__icon" aria-hidden="true">
                <strong>{c.name[0]?.toUpperCase()}</strong>
              </span>
              <div className="row__text">
                <div className="row__title">
                  {c.name}
                  {c.isPrimary && <span className="tag">Called first</span>}
                </div>
                <div className="small muted">
                  {c.relationship}, {c.phone}
                </div>
              </div>
              <div className="row__actions">
                {!c.isPrimary && (
                  <button className="btn btn--link" onClick={() => save(c, { isPrimary: true })}>
                    Call first
                  </button>
                )}
                <button className="btn btn--link" onClick={() => setEditing(c)}>
                  Edit
                </button>
                <button className="btn btn--link btn--danger-link" onClick={() => remove(c)}>
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {editing !== null && (
        <ContactForm
          key={editing === 'new' ? 'new' : editing.id}
          contact={editing === 'new' ? undefined : editing}
          isFirst={(contacts.data?.length ?? 0) === 0}
          onCancel={() => setEditing(null)}
          onSave={async (input) => {
            if (editing === 'new') await api.addContact(childId, input);
            else await api.updateContact(childId, editing.id, input);
            setEditing(null);
            contacts.reload();
          }}
        />
      )}
    </section>
  );
}

function ContactForm({
  contact,
  isFirst,
  onSave,
  onCancel,
}: {
  contact?: EmergencyContact;
  isFirst: boolean;
  onSave: (c: ContactInput) => Promise<void>;
  onCancel: () => void;
}) {
  const [name, setName] = useState(contact?.name ?? '');
  const [relationship, setRelationship] = useState(contact?.relationship ?? '');
  const [phone, setPhone] = useState(contact?.phone ?? '');
  const [isPrimary, setIsPrimary] = useState(contact?.isPrimary ?? isFirst);
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(undefined);
    try {
      await onSave({ name: name.trim(), relationship: relationship.trim(), phone: phone.trim(), isPrimary });
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <form className="form" onSubmit={submit} aria-label={contact ? `Edit ${contact.name}` : 'Add a contact'}>
      <Field label="Name" required maxLength={40} value={name} onChange={(e) => setName(e.target.value)} placeholder="Mum" />
      <Field label="Who they are" required maxLength={30} value={relationship} onChange={(e) => setRelationship(e.target.value)} placeholder="Mother" />
      <div className="full">
        <Field label="Phone number" required type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="07700 900456" />
      </div>
      <label className="checkbox full">
        <input type="checkbox" checked={isPrimary} disabled={isFirst} onChange={(e) => setIsPrimary(e.target.checked)} />
        Call this person first
      </label>
      {error && <p className="error full" role="alert">{error}</p>}
      <div className="form__actions">
        <button className="btn" type="submit" disabled={busy}>
          Save contact
        </button>
        <button className="btn btn--secondary" type="button" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
