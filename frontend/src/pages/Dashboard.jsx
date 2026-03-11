import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from '../api/axios';
import { useAuth } from '../context/AuthContext';
import * as XLSX from 'xlsx';

export function Dashboard() {
  const { user } = useAuth();
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const params = user?.role === 'admin' ? {} : { author: user?.id };
    axios.get('/trips/', { params }).then(({ data }) => {
      setTrips(Array.isArray(data) ? data : data.results || []);
    }).catch(() => setTrips([])).finally(() => setLoading(false));
  }, [user?.id, user?.role]);

  const exportXlsx = () => {
    const rows = [
      ['ID', 'Название', 'Страна', 'Город', 'Статус', 'Дата начала', 'Дата окончания', 'Автор', 'Цель'],
      ...trips.map((t) => [
        t.id,
        t.title || '',
        (t.destination && t.destination.country) || '',
        (t.destination && t.destination.city) || '',
        (t.status && t.status.name) || '',
        t.start_date || '',
        t.end_date || '',
        t.author ? [t.author.first_name, t.author.last_name].filter(Boolean).join(' ') || t.author.username : '',
        t.purpose || '',
      ]),
    ];

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(rows);

    // Подбор ширины колонок по максимальной длине текста
    const colWidths = rows[0].map((_, colIndex) => {
      const maxLen = rows.reduce((max, row) => {
        const cell = row[colIndex];
        return Math.max(max, String(cell ?? '').length);
      }, 0);
      return { wch: Math.max(maxLen + 2, 10) };
    });
    ws['!cols'] = colWidths;

    XLSX.utils.book_append_sheet(wb, ws, 'Командировки');
    XLSX.writeFile(wb, 'trips.xlsx');
  };

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600" />
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
        <h1 className="text-2xl font-bold text-gray-900">Мои командировки</h1>
        {trips.length > 0 && (
          <button
            type="button"
            onClick={exportXlsx}
            className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50"
          >
            Экспорт в Excel
          </button>
        )}
      </div>
      <div className="bg-white rounded-xl shadow border border-gray-200 overflow-hidden">
        {trips.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            Нет командировок. <Link to="/trips/new" className="text-primary-600 hover:underline">Создать заявку</Link>
          </div>
        ) : (
          <ul className="divide-y divide-gray-200">
            {trips.map((trip) => (
              <li key={trip.id}>
                <Link
                  to={`/trips/${trip.id}`}
                  className="block px-6 py-4 hover:bg-gray-50 transition"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="font-medium text-gray-900">{trip.title}</span>
                      <p className="text-sm text-gray-500 mt-0.5">
                        {trip.destination?.city}, {trip.destination?.country} · {trip.status?.name}
                      </p>
                      <p className="text-xs text-gray-400 mt-1">
                        {trip.start_date} — {trip.end_date}
                      </p>
                    </div>
                    <span className="text-primary-600 text-sm font-medium">Подробнее →</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
