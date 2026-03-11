import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import axios from '../../api/axios';

const ORDERING_OPTIONS = [
  { value: '-start_date', label: 'Дата начала (новые первые)' },
  { value: 'start_date', label: 'Дата начала (старые первые)' },
  { value: '-end_date', label: 'Дата окончания (новые первые)' },
  { value: 'end_date', label: 'Дата окончания (старые первые)' },
  { value: 'title', label: 'Название (А–Я)' },
  { value: '-title', label: 'Название (Я–А)' },
  { value: '-created_at', label: 'Создано (новые первые)' },
  { value: 'id', label: 'ID (по возрастанию)' },
  { value: '-id', label: 'ID (по убыванию)' },
];

export function AdminTrips() {
  const [trips, setTrips] = useState([]);
  const [statuses, setStatuses] = useState([]);
  const [destinations, setDestinations] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [commentSavingId, setCommentSavingId] = useState(null);

  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
    // размер страницы для пагинации
  const [pageSize] = useState(5);
  const [filters, setFilters] = useState({
    search: '',
    status: '',
    author: '',
    destination: '',
    start_date_after: '',
    start_date_before: '',
  });
  const [ordering, setOrdering] = useState('-start_date');

  const loadTrips = useCallback(() => {
    setLoading(true);
    const params = {
      page,
      page_size: pageSize,
      ordering: ordering.startsWith('-') ? ordering : ordering,
      ...(filters.search.trim() && { search: filters.search.trim() }),
      ...(filters.status && { status: filters.status }),
      ...(filters.author && { author: filters.author }),
      ...(filters.destination && { destination: filters.destination }),
      ...(filters.start_date_after && { start_date_after: filters.start_date_after }),
      ...(filters.start_date_before && { start_date_before: filters.start_date_before }),
    };
    axios
      .get('/trips/', { params })
      .then((r) => {
        const data = r.data;
        const list = data.results ?? (Array.isArray(data) ? data : []);
        setTrips(list);
        const count = typeof data.count === 'number' ? data.count : list.length;
        setTotalCount(count);
      })
      .catch(() => {
        setTrips([]);
        setTotalCount(0);
      })
      .finally(() => setLoading(false));
  }, [
    page,
    pageSize,
    ordering,
    filters.search,
    filters.status,
    filters.author,
    filters.destination,
    filters.start_date_after,
    filters.start_date_before,
  ]);

  const loadStatuses = useCallback(() => {
    axios.get('/statuses/').then((r) => setStatuses(r.data.results ?? r.data ?? [])).catch(() => {});
  }, []);
  const loadDestinations = useCallback(() => {
    axios.get('/destinations/').then((r) => setDestinations(r.data.results ?? r.data ?? [])).catch(() => {});
  }, []);
  const loadUsers = useCallback(() => {
    axios.get('/users/').then((r) => setUsers(r.data.results ?? r.data ?? [])).catch(() => {});
  }, []);

  useEffect(() => {
    loadTrips();
  }, [loadTrips]);
  useEffect(() => {
    loadStatuses();
    loadDestinations();
    loadUsers();
  }, [loadStatuses, loadDestinations, loadUsers]);

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  const handleFilterChange = (name, value) => {
    setFilters((prev) => ({ ...prev, [name]: value }));
    setPage(1);
  };

  const changeStatus = (tripId, newStatusId) => {
    if (updatingId) return;
    setUpdatingId(tripId);
    axios
      .patch('/trips/' + tripId + '/', { status: Number(newStatusId) })
      .then(() => loadTrips())
      .catch(() => {})
      .finally(() => setUpdatingId(null));
  };

  const saveModeratorComment = (tripId, value) => {
    setCommentSavingId(tripId);
    axios
      .patch('/trips/' + tripId + '/', { moderator_comment: value ?? '' })
      .then(() => loadTrips())
      .catch(() => {})
      .finally(() => setCommentSavingId(null));
  };

  return (
    <div className="bg-white rounded-xl shadow border border-gray-200 overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-200">
        <h2 className="text-lg font-semibold text-gray-900">Заявки на командировки</h2>
        <p className="text-sm text-gray-500 mt-1">Фильтрация и сортировка по всем полям (регистронезависимо).</p>
      </div>

      <div className="px-6 py-3 border-b border-gray-200 bg-gray-50 flex flex-wrap items-center gap-3">
        <input
          type="text"
          placeholder="Поиск (название, цель, описание, комментарий)"
          value={filters.search}
          onChange={(e) => handleFilterChange('search', e.target.value)}
          className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm w-64"
        />
        <select
          value={filters.status}
          onChange={(e) => handleFilterChange('status', e.target.value)}
          className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm bg-white"
        >
          <option value="">Все статусы</option>
          {statuses.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
        <select
          value={filters.author}
          onChange={(e) => handleFilterChange('author', e.target.value)}
          className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm bg-white"
        >
          <option value="">Все инициаторы</option>
          {users.map((u) => (
            <option key={u.id} value={u.id}>{u.first_name} {u.last_name} ({u.username})</option>
          ))}
        </select>
        <select
          value={filters.destination}
          onChange={(e) => handleFilterChange('destination', e.target.value)}
          className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm bg-white"
        >
          <option value="">Все направления</option>
          {destinations.map((d) => (
            <option key={d.id} value={d.id}>{d.city}, {d.country}</option>
          ))}
        </select>
        <input
          type="date"
          placeholder="Дата от"
          value={filters.start_date_after}
          onChange={(e) => handleFilterChange('start_date_after', e.target.value)}
          className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm"
        />
        <input
          type="date"
          placeholder="Дата до"
          value={filters.start_date_before}
          onChange={(e) => handleFilterChange('start_date_before', e.target.value)}
          className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm"
        />
        <select
          value={ordering}
          onChange={(e) => {
            setOrdering(e.target.value);
            setPage(1);
          }}
          className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm bg-white"
        >
          {ORDERING_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">ID</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Название</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Инициатор</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Направление</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Статус</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Комментарий модератора</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Даты</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {loading ? (
              <tr>
                <td colSpan={7} className="px-6 py-8 text-center text-gray-500">
                  Загрузка...
                </td>
              </tr>
            ) : trips.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-6 py-8 text-center text-gray-500">
                  Нет заявок
                </td>
              </tr>
            ) : (
              trips.map((t) => {
                const author = t.author;
                const authorName = author ? [author.first_name, author.last_name].filter(Boolean).join(' ') || author.username : '—';
                const dest = t.destination || {};
                const destStr = dest.city && dest.country ? `${dest.city}, ${dest.country}` : '—';
                const statusId = t.status?.id ?? t.status;
                return (
                  <tr key={t.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{t.id}</td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      <Link to={'/trips/' + t.id} className="text-primary-600 hover:underline">
                        {t.title || '—'}
                      </Link>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{authorName}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{destStr}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <select
                        value={statusId ?? ''}
                        onChange={(e) => changeStatus(t.id, e.target.value)}
                        disabled={updatingId === t.id}
                        className="text-sm border border-gray-300 rounded-lg px-2 py-1.5 bg-white disabled:opacity-50"
                      >
                        {statuses.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <input
                        type="text"
                        defaultValue={t.moderator_comment ?? ''}
                        onBlur={(e) => {
                          const v = e.target.value.trim();
                          if (v !== (t.moderator_comment ?? '')) saveModeratorComment(t.id, v);
                        }}
                        placeholder="Например: Слишком дорого"
                        className="w-full min-w-[140px] px-2 py-1.5 border border-gray-300 rounded-lg text-sm disabled:opacity-50"
                        disabled={commentSavingId === t.id}
                      />
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {t.start_date} — {t.end_date}
                    </td>
                  </tr>
                );
              })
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
  );
}
