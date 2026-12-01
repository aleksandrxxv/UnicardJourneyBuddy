import { Navigate, useOutletContext } from 'react-router';
import type { FamilyContext } from './FamilyLayout';

export function NoChildSelected() {
  const { children } = useOutletContext<FamilyContext>();
  if (children.length > 0) return <Navigate to={`/children/${children[0].id}`} replace />;
  return (
    <div className="empty">
      <h1>Add your child to get started</h1>
      <p className="muted">
        Then choose the places they may travel to, add someone they can call for help, and connect their phone.
      </p>
    </div>
  );
}
