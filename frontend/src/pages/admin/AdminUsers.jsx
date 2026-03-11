import { useState, useEffect, useCallback } from 'react';
import axios from '../../api/axios';
import { ROLE_LABELS, ROLES } from '../../utils/roles';

const ROLES_LIST = [ROLES.USER, ROLES.MANAGER, ROLES.ADMIN];

const emptyForm = {
  username: '',
  email: '',
  password: '',
  first_name: '',
  last_name: '',
  department: '',
  position: '',
  phone: '',
  role: ROLES.USER,
  date_of_birth: '',
};

const IconView = () => (
  <svg className="w-5 h-5 text-gray-600 hover:text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" title="Просмотр">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
  </svg>
);
const IconEdit = () => (
  <svg className="w-5 h-5 text-gray-600 hover:text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" title="Изменить">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
  </svg>
);
const IconDelete = () => (
  <svg className="w-5 h-5 text-gray-600 hover:text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" title="Удалить">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
  </svg>
);

export function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [viewUser, setViewUser] = useState(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  // размер страницы для пагинации
  const [pageSize] = useState(5); 
  const [filters, setFilters] = useState({ search: '', role: '', department: '' });
  const [ordering, setOrdering] = useState('id');

  const loadUsers = useCallback(() => {
    setLoading(true);
    const params = {
      page,
      page_size: pageSize,
      ordering: ordering.startsWith('-') ? ordering : ordering,
      ...(filters.search && { search: filters.search.trim() }),
      ...(filters.role && { role: filters.role }),
      ...(filters.department && { department: filters.department.trim() }),
    };
    axios
      .get('/users/', { params })
      .then((r) => {
        const data = r.data;
        const list = data.results ?? (Array.isArray(data) ? data : []);
        setUsers(list);
        const count = typeof data.count === 'number' ? data.count : list.length;
        setTotalCount(count);
      })
      .catch(() => {
        setUsers([]);
        setTotalCount(0);
      })
      .finally(() => setLoading(false));
  }, [page, pageSize, ordering, filters.search, filters.role, filters.department]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setError('');
  };

  const handleFilterChange = (name, value) => {
    setFilters((prev) => ({ ...prev, [name]: value }));
    setPage(1);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    const payload = {
      username: form.username.trim(),
      email: form.email.trim(),
      first_name: form.first_name.trim(),
      last_name: form.last_name.trim(),
      department: form.department.trim(),
      position: form.position.trim(),
      phone: form.phone.trim(),
      role: form.role,
      date_of_birth: form.date_of_birth || null,
    };
    if (editingId) {
      if (form.password) payload.password = form.password;
      axios
        .patch('/users/' + editingId + '/', payload)
        .then(() => {
          setForm(emptyForm);
          setShowForm(false);
          setEditingId(null);
          loadUsers();
        })
        .catch((err) => {
          const data = err.response?.data || {};
          setError(data.username?.[0] || data.email?.[0] || data.password?.[0] || data.date_of_birth?.[0] || data.detail || 'Ошибка сохранения');
        })
        .finally(() => setSubmitting(false));
    } else {
      if (!form.password) {
        setError('Укажите пароль для нового пользователя.');
        setSubmitting(false);
        return;
      }
      payload.password = form.password;
      axios
        .post('/users/', payload)
        .then(() => {
          setForm(emptyForm);
          setShowForm(false);
          loadUsers();
        })
        .catch((err) => {
          const data = err.response?.data || {};
          setError(data.username?.[0] || data.email?.[0] || data.password?.[0] || data.date_of_birth?.[0] || data.detail || 'Ошибка сохранения');
        })
        .finally(() => setSubmitting(false));
    }
  };

  const openEdit = (u) => {
    setForm({
      username: u.username,
      email: u.email,
      password: '',
      first_name: u.first_name || '',
      last_name: u.last_name || '',
      department: u.department || '',
      position: u.position || '',
      phone: u.phone || '',
      role: u.role || ROLES.USER,
      date_of_birth: u.date_of_birth || '',
    });
    setEditingId(u.id);
    setShowForm(true);
    setError('');
  };

  const handleDelete = (id) => {
    axios.delete('/users/' + id + '/').then(() => {
      setDeleteConfirmId(null);
      loadUsers();
    }).catch(() => setDeleteConfirmId(null));
  };

  const toggleOrdering = (field) => {
    setOrdering((prev) => (prev === field ? '-' + field : field));
    setPage(1);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            placeholder="Поиск (логин, email, имя)..."
            value={filters.search}
            onChange={(e) => handleFilterChange('search', e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm w-56"
          />
          <select
            value={filters.role}
            onChange={(e) => handleFilterChange('role', e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
          >
            <option value="">Все роли</option>
            {ROLES_LIST.map((r) => (
              <option key={r} value={r}>{ROLE_LABELS[r]}</option>
            ))}
          </select>
          <input
            type="text"
            placeholder="Подразделение"
            value={filters.department}
            onChange={(e) => handleFilterChange('department', e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm w-40"
          />
        </div>
        <button
          type="button"
          onClick={() => { setShowForm(!showForm); setError(''); setForm(emptyForm); setEditingId(null); }}
          className="px-4 py-2 bg-primary-600 text-white text-sm rounded-lg hover:bg-primary-700"
        >
          {showForm ? 'Отмена' : 'Создать пользователя'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow border border-gray-200 p-6 space-y-4">
          <h3 className="text-lg font-semibold text-gray-900">{editingId ? 'Редактирование пользователя' : 'Новый пользователь'}</h3>
          {error && <div className="p-3 rounded-lg bg-red-50 text-red-700 text-sm">{error}</div>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Логин *</label>
              <input
                name="username"
                value={form.username}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                required
                readOnly={!!editingId}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
              <input
                name="email"
                type="email"
                value={form.email}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Пароль {editingId ? '(оставьте пустым, чтобы не менять)' : '*'}
              </label>
              <input
                name="password"
                type="password"
                value={form.password}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                required={!editingId}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Роль</label>
              <select name="role" value={form.role} onChange={handleChange} className="w-full px-3 py-2 border border-gray-300 rounded-lg">
                {ROLES_LIST.map((r) => (
                  <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Имя</label>
              <input name="first_name" value={form.first_name} onChange={handleChange} className="w-full px-3 py-2 border border-gray-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Фамилия</label>
              <input name="last_name" value={form.last_name} onChange={handleChange} className="w-full px-3 py-2 border border-gray-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Подразделение</label>
              <input name="department" value={form.department} onChange={handleChange} className="w-full px-3 py-2 border border-gray-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Должность</label>
              <input name="position" value={form.position} onChange={handleChange} className="w-full px-3 py-2 border border-gray-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Телефон</label>
              <input name="phone" value={form.phone} onChange={handleChange} className="w-full px-3 py-2 border border-gray-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Дата рождения (не младше 16 лет)</label>
              <input
                name="date_of_birth"
                type="date"
                value={form.date_of_birth}
                onChange={handleChange}
                max={(() => { const d = new Date(); d.setFullYear(d.getFullYear() - 16); return d.toISOString().slice(0, 10); })()}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              />
            </div>
          </div>
          <button type="submit" disabled={submitting} className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50">
            {submitting ? 'Сохранение...' : editingId ? 'Сохранить' : 'Создать'}
          </button>
        </form>
      )}

      {viewUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setViewUser(null)}>
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Пользователь</h3>
            <dl className="space-y-2 text-sm">
              <div><dt className="text-gray-500">ID</dt><dd className="font-medium">{viewUser.id}</dd></div>
              <div><dt className="text-gray-500">Логин</dt><dd className="font-medium">{viewUser.username}</dd></div>
              <div><dt className="text-gray-500">Email</dt><dd>{viewUser.email}</dd></div>
              <div><dt className="text-gray-500">Имя</dt><dd>{viewUser.first_name} {viewUser.last_name}</dd></div>
              <div><dt className="text-gray-500">Роль</dt><dd>{ROLE_LABELS[viewUser.role] || viewUser.role}</dd></div>
              <div><dt className="text-gray-500">Подразделение</dt><dd>{viewUser.department || '—'}</dd></div>
              <div><dt className="text-gray-500">Должность</dt><dd>{viewUser.position || '—'}</dd></div>
              <div><dt className="text-gray-500">Телефон</dt><dd>{viewUser.phone || '—'}</dd></div>
              <div><dt className="text-gray-500">Дата рождения</dt><dd>{viewUser.date_of_birth || '—'}</dd></div>
            </dl>
            <div className="mt-4 flex gap-2">
              <button type="button" onClick={() => { openEdit(viewUser); setViewUser(null); }} className="px-3 py-1.5 bg-primary-600 text-white rounded-lg text-sm">Редактировать</button>
              <button type="button" onClick={() => setViewUser(null)} className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm">Закрыть</button>
            </div>
          </div>
        </div>
      )}

      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setDeleteConfirmId(null)}>
          <div className="bg-white rounded-xl shadow-xl max-w-sm w-full p-6" onClick={(e) => e.stopPropagation()}>
            <p className="text-gray-700 mb-4">Удалить этого пользователя? Действие необратимо.</p>
            <div className="flex gap-2">
              <button type="button" onClick={() => handleDelete(deleteConfirmId)} className="px-3 py-1.5 bg-red-600 text-white rounded-lg text-sm">Удалить</button>
              <button type="button" onClick={() => setDeleteConfirmId(null)} className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm">Отмена</button>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl shadow border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase cursor-pointer hover:bg-gray-100" onClick={() => toggleOrdering('id')}>ID {ordering === 'id' ? '↑' : ordering === '-id' ? '↓' : ''}</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase cursor-pointer hover:bg-gray-100" onClick={() => toggleOrdering('username')}>Логин {ordering === 'username' ? '↑' : ordering === '-username' ? '↓' : ''}</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase cursor-pointer hover:bg-gray-100" onClick={() => toggleOrdering('email')}>Email {ordering === 'email' ? '↑' : ordering === '-email' ? '↓' : ''}</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase cursor-pointer hover:bg-gray-100" onClick={() => toggleOrdering('last_name')}>Имя</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase cursor-pointer hover:bg-gray-100" onClick={() => toggleOrdering('role')}>Роль</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Подразделение</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase cursor-pointer hover:bg-gray-100" onClick={() => toggleOrdering('date_of_birth')}>Д.р. {ordering === 'date_of_birth' ? '↑' : ordering === '-date_of_birth' ? '↓' : ''}</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase w-28">Действия</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {loading ? (
                <tr><td colSpan={8} className="px-6 py-8 text-center text-gray-500">Загрузка...</td></tr>
              ) : users.length === 0 ? (
                <tr><td colSpan={8} className="px-6 py-8 text-center text-gray-500">Нет пользователей</td></tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{u.id}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{u.username}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{u.email}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{u.first_name} {u.last_name}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{ROLE_LABELS[u.role] || u.role}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{u.department || '—'}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{u.date_of_birth || '—'}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <button type="button" onClick={() => setViewUser(u)} className="p-1 rounded hover:bg-gray-100" aria-label="Просмотр"><IconView /></button>
                        <button type="button" onClick={() => openEdit(u)} className="p-1 rounded hover:bg-gray-100" aria-label="Изменить"><IconEdit /></button>
                        <button type="button" onClick={() => setDeleteConfirmId(u.id)} className="p-1 rounded hover:bg-gray-100" aria-label="Удалить"><IconDelete /></button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {!loading && (
          <div className="px-6 py-3 border-t border-gray-200 flex items-center justify-between text-sm text-gray-600">
            <span>
              Страница {page} из {totalPages} (всего {totalCount})
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="px-3 py-1.5 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Назад
              </button>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="px-3 py-1.5 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Вперёд
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
