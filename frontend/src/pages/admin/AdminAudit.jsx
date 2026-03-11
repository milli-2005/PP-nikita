import { useState, useEffect } from 'react';
import axios from '../../api/axios';

export function AdminAudit() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios.get('/audit-logs/').then((r) => setLogs(r.data.results ?? r.data ?? [])).finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600" />;
  }

  return (
    <div className="bg-white rounded-xl shadow border border-gray-200 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">ID</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Пользователь</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Действие</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Тип объекта</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">ID объекта</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Дата</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {logs.map((log) => (
              <tr key={log.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{log.id}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                  {log.user ? (log.user.first_name + ' ' + log.user.last_name) || log.user.username : '—'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{log.action}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{log.content_type ? String(log.content_type) : '—'}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{log.object_id}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{log.created_at ? new Date(log.created_at).toLocaleString() : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {logs.length === 0 && (
        <div className="px-6 py-8 text-center text-gray-500">Нет записей аудита</div>
      )}
    </div>
  );
}
