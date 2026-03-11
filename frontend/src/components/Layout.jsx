import { Link, useNavigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { isAdmin } from '../utils/roles';
import { ROLE_LABELS } from '../utils/roles';

export function Layout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-14 items-center">
            <div className="flex gap-6">
              <Link to="/" className="text-lg font-semibold text-primary-600">
                ИС Командировок
              </Link>
              <nav className="flex gap-4">
                <Link to="/" className="text-gray-600 hover:text-gray-900">Главная</Link>
                <Link to="/trips/new" className="text-gray-600 hover:text-gray-900">Новая заявка</Link>
                <Link to="/reports" className="text-gray-600 hover:text-gray-900">Отчёты</Link>
                <Link to="/profile" className="text-gray-600 hover:text-gray-900">Кабинет</Link>
                {isAdmin(user) && (
                  <Link to="/admin-panel" className="text-amber-600 hover:text-amber-700 font-medium">Админка</Link>
                )}
              </nav>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-sm text-gray-500">
                {user?.first_name || user?.username} {user?.role && `(${ROLE_LABELS[user.role]})`}
              </span>
              <button
                onClick={handleLogout}
                className="px-3 py-1.5 text-sm rounded-lg border border-gray-300 hover:bg-gray-50"
              >
                Выход
              </button>
            </div>
          </div>
        </div>
      </header>
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <Outlet />
      </main>
    </div>
  );
}
