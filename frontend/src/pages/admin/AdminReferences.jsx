import { useState, useEffect } from 'react';
import axios from '../../api/axios';

export function AdminReferences() {
  const [statuses, setStatuses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [destinations, setDestinations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('statuses');

  useEffect(() => {
    Promise.all([
      axios.get('/statuses/').then((r) => setStatuses(r.data.results ?? r.data ?? [])),
      axios.get('/categories/').then((r) => setCategories(r.data.results ?? r.data ?? [])),
      axios.get('/destinations/').then((r) => setDestinations(r.data.results ?? r.data ?? [])),
    ]).finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600" />;
  }

  const tabs = [
    { id: 'statuses', label: 'Статусы', data: statuses, cols: ['code', 'name', 'order'] },
    { id: 'categories', label: 'Категории расходов', data: categories, cols: ['code', 'name'] },
    { id: 'destinations', label: 'Направления', data: destinations, cols: ['country', 'city', 'timezone'] },
  ];

  const current = tabs.find((t) => t.id === activeTab) || tabs[0];

  return (
    <div>
      <div className="flex gap-2 mb-4">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={'px-4 py-2 rounded-lg text-sm font-medium ' + (activeTab === t.id ? 'bg-primary-600 text-white' : 'bg-gray-200 text-gray-700')}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="bg-white rounded-xl shadow border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">ID</th>
                {current.cols.map((c) => (
                  <th key={c} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{c}</th>
                ))}
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {current.data.map((row) => (
                <tr key={row.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{row.id}</td>
                  {current.cols.map((col) => (
                    <td key={col} className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{row[col] ?? '—'}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
