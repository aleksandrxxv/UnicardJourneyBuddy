import { useOutletContext, useParams } from 'react-router';
import { ContactsSection } from '../components/ContactsSection';
import { PhoneSection } from '../components/PhoneSection';
import { PlacesSection } from '../components/PlacesSection';
import type { FamilyContext } from './FamilyLayout';

/** Everything a parent sets up for one child. */
export function ChildPage() {
  const { childId = '' } = useParams();
  const { children, reloadChildren } = useOutletContext<FamilyContext>();
  const child = children.find((c) => c.id === childId);
  if (!child) return <p className="muted">Loading…</p>;

  return (
    <>
      <h1>{child.name}</h1>
      <PlacesSection childId={child.id} childName={child.name} />
      <ContactsSection childId={child.id} childName={child.name} />
      <PhoneSection child={child} onChange={reloadChildren} />
    </>
  );
}
