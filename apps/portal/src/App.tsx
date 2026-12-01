import { Navigate, Route, Routes } from 'react-router';
import { useAuth } from './hooks/useAuth';
import { AuthPage } from './pages/AuthPage';
import { ChildPage } from './pages/ChildPage';
import { FamilyLayout } from './pages/FamilyLayout';
import { NoChildSelected } from './pages/NoChildSelected';

export default function App() {
  const { user, loading } = useAuth();
  if (loading) return null;

  if (!user) {
    return (
      <Routes>
        <Route path="/signup" element={<AuthPage mode="signup" />} />
        <Route path="*" element={<AuthPage mode="login" />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route element={<FamilyLayout />}>
        <Route index element={<NoChildSelected />} />
        <Route path="children/:childId" element={<ChildPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
