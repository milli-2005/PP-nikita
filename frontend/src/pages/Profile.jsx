import { useAuth } from '../context/AuthContext';
import { ROLE_LABELS } from '../utils/roles';

export function Profile() {
  const { user } = useAuth();

  if (!user) return null;

  return (
    <div className="max-w-xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Личный кабинет</h1>
      <div className="bg-white rounded-xl shadow border border-gray-200 overflow-hidden">
        <div className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-500">Логин</label>
              <p className="text-gray-900 font-medium">{user.username}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-500">Email</label>
              <p className="text-gray-900">{user.email}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-500">Имя</label>
              <p className="text-gray-900">{user.first_name} {user.last_name}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-500">Роль</label>
              <p className="text-gray-900">{ROLE_LABELS[user.role] || user.role}</p>
            </div>
            {user.department && (
              <div>
                <label className="block text-sm font-medium text-gray-500">Подразделение</label>
                <p className="text-gray-900">{user.department}</p>
              </div>
            )}
            {user.position && (
              <div>
                <label className="block text-sm font-medium text-gray-500">Должность</label>
                <p className="text-gray-900">{user.position}</p>
              </div>
            )}
            {user.phone && (
              <div>
                <label className="block text-sm font-medium text-gray-500">Телефон</label>
                <p className="text-gray-900">{user.phone}</p>
              </div>
            )}
          </div>
          <p className="text-sm text-gray-500">Изменение профиля доступно через админ-панель или API.</p>
        </div>
      </div>
    </div>
  );
}
