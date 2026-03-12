import { useState, useEffect } from 'react';
import axios from '../../api/axios';

// Маппинг ID статусов → их названия
const STATUS_ID_MAP = {
  1: 'Черновик',
  2: 'На согласовании',
  3: 'Одобрено',
  4: 'Отклонено',
  5: 'Завершено',
};

// Переводим технические значения в читаемые
function getReadableValue(value, fieldName) {
  // Если null/undefined — пусто
  if (!value && value !== 0) return '-';
  
  // Для поля 'status' используем маппинг
  if (fieldName === 'status') {
    return STATUS_ID_MAP[value] || String(value);
  }
  
  // Для дат форматируем красиво
  if (fieldName === 'updated_at' || fieldName.includes('date')) {
    try {
      const dateObj = new Date(value);
      if (isNaN(dateObj.getTime())) return String(value);
      return dateObj.toLocaleString('ru-RU', {
        day: 'numeric', month: 'short', year: 'numeric', 
        hour: '2-digit', minute: '2-digit', second: '2-digit'
      });
    } catch (e) {
      return String(value);
    }
  }
  
  // Для остального — оставляем как есть
  return String(value);
}

export function AdminAudit() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    date_from: '',
    date_to: '',
    action: '',
  });
  const [debugInfo, setDebugInfo] = useState(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filters.date_from) params.append('date_from', filters.date_from);
      if (filters.date_to) params.append('date_to', filters.date_to);
      if (filters.action) params.append('action', filters.action);
      
      const response = await axios.get(`/audit-logs/?${params.toString()}`);
      const data = response.data.results || response.data || [];
      
      // ДЛЯ ОТЛАДКИ — выводим первые логированные изменения
      const firstLog = data[0];
      if (firstLog) {
        setDebugInfo({
          changes: firstLog.changes,
          content_type: firstLog.content_type,
          object_id: firstLog.object_id,
        });
        console.log('🔍 Структура аудита:', firstLog);
      }
      
      setLogs(data);
    } catch (error) {
      console.error('Ошибка загрузки аудита:', error);
      setLogs([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [filters]);

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    return new Date(dateString).toLocaleString('ru-RU', {
      day: 'numeric', month: 'long', year: 'numeric', 
      hour: '2-digit', minute: '2-digit'
    });
  };

  // ✅ ГЛАВНАЯ ФУНКЦИЯ — красивое отображение изменений
  const formatChanges = (changes) => {
    if (!changes || typeof changes !== 'object' || !Object.keys(changes).length) {
      return <span className="text-gray-500 italic">Нет изменений</span>;
    }
    
    const entries = Object.entries(changes);
    if (entries.length === 0) {
      return <span className="text-gray-500 italic">Нет изменений</span>;
    }

    return (
      <div className="space-y-1.5 text-sm">
        {entries.map(([field, val]) => {
          let oldVal = null;
          let newVal = null;
          
          // Проверка структуры данных — поддерживаем несколько форматов
          if (typeof val === 'object' && val !== null && !Array.isArray(val)) {
            // Формат: {old: ..., new: ...} или {from: ..., to: ...}
            oldVal = val.old !== undefined ? val.old : (val.from || null);
            newVal = val.new !== undefined ? val.new : (val.to || null);
          } else {
            // Просто значение — считаем новым
            newVal = val;
          }

          // Переводим значения в читаемый формат
          const displayOld = getReadableValue(oldVal, field);
          const displayNew = getReadableValue(newVal, field);

          return (
            <div key={field} className="flex items-center gap-2 p-2 bg-blue-50 rounded border border-blue-200 hover:bg-blue-100 transition-colors">
              <span className="font-medium text-gray-700 min-w-[100px]">{field}:</span>
              <span className="text-red-600 font-semibold">{displayOld}</span>
              <span className="text-gray-400 mx-1">×</span>
              <span className="text-green-600 font-semibold">{displayNew}</span>
            </div>
          );
        })}
      </div>
    );
  };

  const getStatusStyle = (action) => {
    const styles = {
      create: 'создан',
      update: 'изменен',
      delete: 'удален',
      approve: 'bg-yellow-100 text-yellow-800',
      reject: 'bg-orange-100 text-orange-800',
    };
    return styles[action] || 'bg-gray-100 text-gray-800';
  };

  const getModelName = (modelKey) => {
    const models = {
      trip: 'Командировка',
      expense: 'Расход',
      booking: 'Заявка',
      bookings: 'Заявки',
      user: 'Пользователь',
      category: 'Категория',
      destination: 'Направление',
      status: 'Статус',
      auditlog: 'Аудит',
      report: 'Отчет',
    };
    const lowerKey = modelKey?.toLowerCase();
    return models[lowerKey] || (modelKey?.replace('_', ' ') || 'Объект');
  };

  return (
    <div className="space-y-4 max-w-7xl mx-auto p-4">
      {/* Заголовок */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Журнал изменений</h1>
        <p className="text-gray-500 mt-1">История всех действий пользователей в системе</p>
      </div>

      {/* Фильтры */}
      <div className="bg-white rounded-xl shadow border border-gray-200 p-4 flex flex-wrap items-center gap-3">
        <input
          type="date"
          value={filters.date_from}
          onChange={(e) => handleFilterChange('date_from', e.target.value)}
          className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500"
        />
        <span className="text-gray-400">—</span>
        <input
          type="date"
          value={filters.date_to}
          onChange={(e) => handleFilterChange('date_to', e.target.value)}
          className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500"
        />
        <select
          value={filters.action}
          onChange={(e) => handleFilterChange('action', e.target.value)}
          className="px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white"
        >
          <option value="">Все действия</option>
          <option value="create">Создан</option>
          <option value="update">Изменен</option>
          <option value="delete">Удален</option>
          <option value="approve">Одобрен</option>
          <option value="reject">Отклонён</option>
        </select>
        <button onClick={() => setFilters({ date_from: '', date_to: '', action: '' })} className="ml-auto px-4 py-2 text-sm text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50">
          Сбросить
        </button>
      </div>

      {/* Статистика */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl shadow border border-green-200 p-4 text-center">
          <div className="text-3xl font-bold text-green-700 mb-1">{logs.filter(l => l.action === 'create').length}</div>
          <div className="text-sm text-green-600 font-medium">Создано</div>
        </div>
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl shadow border border-blue-200 p-4 text-center">
          <div className="text-3xl font-bold text-blue-700 mb-1">{logs.filter(l => l.action === 'update').length}</div>
          <div className="text-sm text-blue-600 font-medium">Изменено</div>
        </div>
        <div className="bg-gradient-to-br from-red-50 to-red-100 rounded-xl shadow border border-red-200 p-4 text-center">
          <div className="text-3xl font-bold text-red-700 mb-1">{logs.filter(l => l.action === 'delete').length}</div>
          <div className="text-sm text-red-600 font-medium">Удалено</div>
        </div>
        <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl shadow border border-gray-200 p-4 text-center">
          <div className="text-3xl font-bold text-gray-700 mb-1">{logs.length}</div>
          <div className="text-sm text-gray-600 font-medium">Всего записей</div>
        </div>
      </div>

      {/* Таблица */}
      <div className="bg-white rounded-xl shadow border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-gray-500 flex flex-col items-center gap-3">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600" />
            <span>Загрузка журналов...</span>
          </div>
        ) : logs.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            <svg className="w-12 h-12 text-gray-400 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <span className="text-lg font-medium">Нет записей в журнале</span>
          </div>
        ) : (
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Пользователь</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Действие</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Объект</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Изменения</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Дата</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {logs.map((log) => (
                <tr key={log.id} className={`hover:bg-gray-50 transition-colors ${log.action === 'delete' ? 'bg-red-50' : log.action === 'create' ? 'bg-green-50' : 'white'}`}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-900">#{log.id}</td>
                  
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                    {log.user ? `${log.user.first_name} ${log.user.last_name || ''}` : '—'}
                    <span className="text-gray-400 text-xs ml-1">(@{log.user?.username || '?'})</span>
                  </td>
                  
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-medium ${getStatusStyle(log.action)}`}>
                      {getStatusStyle(log.action)}
                    </span>
                  </td>
                  
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                    {getModelName(log.content_type?.model)} #{log.object_id}
                  </td>
                  
                  <td className="px-6 py-4 text-sm">
                    {formatChanges(log.changes)}
                  </td>
                  
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 font-medium">
                    {formatDate(log.created_at)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        
        {!loading && logs.length > 0 && (
          <div className="px-6 py-3 border-t border-gray-200 flex items-center justify-between text-sm text-gray-600 bg-gray-50">
            <span>Показано <strong>{logs.length}</strong> записей</span>
            {logs.length > 50 && (
              <span className="text-xs text-gray-500 italic">Для улучшения производительности</span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}