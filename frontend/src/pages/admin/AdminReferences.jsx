import { useState, useEffect, useCallback } from 'react';
import axios from '../../api/axios';

export function AdminReferences() {
  const [statuses, setStatuses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [destinations, setDestinations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('statuses');
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({});
  const [editingId, setEditingId] = useState(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);

  // Поля для каждого типа справочника
  const fields = {
    statuses: ['code', 'name', 'order'],
    categories: ['code', 'name'],
    destinations: ['city', 'country', 'timezone']
  };

  const emptyForm = () => {
    if (activeTab === 'statuses') return { code: '', name: '', order: 0 };
    if (activeTab === 'categories') return { code: '', name: '' };
    if (activeTab === 'destinations') return { city: '', country: '', timezone: '' };
    return {};
  };

  const loadData = useCallback(() => {
    setLoading(true);
    if (activeTab === 'statuses') {
      axios.get('/statuses/').then((r) => setStatuses(r.data.results || r.data || [])).finally(() => setLoading(false));
    } else if (activeTab === 'categories') {
      axios.get('/categories/').then((r) => setCategories(r.data.results || r.data || [])).finally(() => setLoading(false));
    } else if (activeTab === 'destinations') {
      axios.get('/destinations/').then((r) => setDestinations(r.data.results || r.data || [])).finally(() => setLoading(false));
    }
  }, [activeTab]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...formData };
      if (activeTab === 'statuses') payload.order = parseInt(payload.order) || 0;
      
      let endpoint, method;
      if (editingId) {
        endpoint = `/${activeTab}/${editingId}/`;
        method = 'patch';
      } else {
        endpoint = `/${activeTab}/`;
        method = 'post';
      }
      
      await axios[method](endpoint, payload);
      setShowForm(false);
      setEditingId(null);
      setFormData(emptyForm());
      loadData();
    } catch (err) {
      alert(err.response?.data?.detail || 'Ошибка сохранения');
    }
  };

  const openEdit = (item) => {
    setFormData({ ...item });
    setEditingId(item.id);
    setShowForm(true);
  };

  const handleDelete = async () => {
    try {
      await axios.delete(`/${activeTab}/${deleteConfirmId}/`);
      setDeleteConfirmId(null);
      loadData();
    } catch (err) {
      alert(err.response?.data?.detail || 'Ошибка удаления');
    }
  };

  const handleFilterChange = (key, value) => {
    setFormData(prev => ({ ...prev, [key]: value }));
  };

  const tabs = [
    { id: 'statuses', label: 'Статусы' },
    { id: 'categories', label: 'Категории расходов' },
    { id: 'destinations', label: 'Направления' }
  ];

  const getCurrentData = () => {
    if (activeTab === 'statuses') return statuses;
    if (activeTab === 'categories') return categories;
    return destinations;
  };

  return (
    <div className="space-y-4">
      {/* Табы */}
      <div className="flex gap-2 mb-4">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setActiveTab(t.id);
              setShowForm(false);
              setEditingId(null);
              setFormData(emptyForm());
              loadData();
            }}
            className={`px-4 py-2 rounded-lg text-sm font-medium ${
              activeTab === t.id ? 'bg-primary-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Форма */}
      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow border border-gray-200 p-6 space-y-4">
          <h3 className="text-lg font-semibold text-gray-900">{editingId ? 'Редактирование' : 'Новый'} {tabs.find(t => t.id === activeTab)?.label}</h3>
          
          {fields[activeTab].map(field => (
            <div key={field}>
              <label className="block text-sm font-medium text-gray-700 mb-1 capitalize">
                {field === 'order' ? 'Порядок' : field}
              </label>
              <input
                type={field === 'order' ? 'number' : 'text'}
                value={formData[field] ?? ''}
                onChange={(e) => handleFilterChange(field, e.target.value)}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>
          ))}
          
          <div className="flex gap-2 pt-2">
            <button type="submit" className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700">
              {editingId ? 'Сохранить' : 'Создать'}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditingId(null);
                setFormData(emptyForm());
              }}
              className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              Отмена
            </button>
          </div>
        </form>
      )}

      {/* Таблица данных */}
      <div className="bg-white rounded-xl shadow border border-gray-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
          <h2 className="text-lg font-semibold text-gray-900">
            {tabs.find(t => t.id === activeTab)?.label}s
          </h2>
          {!showForm && (
            <button
              onClick={() => {
                setShowForm(true);
                setEditingId(null);
                setFormData(emptyForm());
              }}
              className="px-4 py-2 bg-primary-600 text-white text-sm rounded-lg hover:bg-primary-700"
            >
              + Добавить
            </button>
          )}
        </div>
        
        {loading ? (
          <div className="p-8 text-center text-gray-500">Загрузка...</div>
        ) : getCurrentData().length === 0 ? (
          <div className="p-8 text-center text-gray-500">Нет записей</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">ID</th>
                  {fields[activeTab].map(field => (
                    <th key={field} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase capitalize">
                      {field === 'order' ? 'Порядок' : field}
                    </th>
                  ))}
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Действия</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {getCurrentData().map(item => (
                  <tr key={item.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{item.id}</td>
                    {fields[activeTab].map(field => (
                      <td key={field} className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 capitalize">
                        {item[field] ?? '—'}
                      </td>
                    ))}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => openEdit(item)}
                          className="p-1 rounded hover:bg-blue-100 text-blue-600"
                          title="Редактировать"
                        >
                          ✏️
                        </button>
                        <button
                          onClick={() => setDeleteConfirmId(item.id)}
                          className="p-1 rounded hover:bg-red-100 text-red-600"
                          title="Удалить"
                        >
                          🗑️
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Модальное окно подтверждения удаления */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-sm w-full p-6">
            <p className="text-gray-700 mb-4">Удалить эту запись? Действие необратимо.</p>
            <div className="flex gap-2">
              <button onClick={handleDelete} className="px-3 py-1.5 bg-red-600 text-white rounded-lg text-sm">Удалить</button>
              <button onClick={() => setDeleteConfirmId(null)} className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm">Отмена</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}