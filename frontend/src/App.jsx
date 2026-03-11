import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Layout } from './components/Layout';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { TripCreate } from './pages/TripCreate';
import { TripDetail } from './pages/TripDetail';
import { Profile } from './pages/Profile';
import { Reports } from './pages/Reports';
import { AdminPanel } from './pages/admin/AdminPanel';
import { AdminUsers } from './pages/admin/AdminUsers';
import { AdminTrips } from './pages/admin/AdminTrips';
import { AdminReferences } from './pages/admin/AdminReferences';
import { AdminAudit } from './pages/admin/AdminAudit';
import { ROLES } from './utils/roles';

function PublicOnly({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600" /></div>;
  if (user) return <Navigate to="/" replace />;
  return children;
}

function App() {
  return (
    <Routes>
      <Route path="/login" element={<PublicOnly><Login /></PublicOnly>} />

      <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route index element={<Dashboard />} />
        <Route path="trips/new" element={<TripCreate />} />
        <Route path="trips/:id" element={<TripDetail />} />
        <Route path="reports" element={<Reports />} />
        <Route path="profile" element={<Profile />} />
        <Route path="admin-panel" element={<ProtectedRoute allowedRoles={[ROLES.ADMIN]}><AdminPanel /></ProtectedRoute>}>
          <Route index element={<Navigate to="users" replace />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="trips" element={<AdminTrips />} />
          <Route path="references" element={<AdminReferences />} />
          <Route path="audit" element={<AdminAudit />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
