import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from '../api/axios';

const STEPS = [
  { id: 1, title: 'Основное' },
  { id: 2, title: 'Направление и даты' },
  { id: 3, title: 'Участники' },
];

export function TripCreate() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [destinations, setDestinations] = useState([]);
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState({
    title: '',
    description: '',
    purpose: '',
    destination: '',
    start_date: '',
    end_date: '',
    employees: [],
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const today = new Date().toISOString().split('T')[0];

  useEffect(() => {
    Promise.all([
      axios.get('/destinations/').then((r) => setDestinations(r.data.results ?? r.data)),
      axios.get('/users/').then((r) => setUsers(r.data.results ?? r.data)),
    ]).catch(() => {});
  }, []);

  const update = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setError('');
  };

  const canNext = () => {
    if (step === 1) return form.title.trim();
    if (step === 2) {
      if (!form.destination || !form.start_date || !form.end_date) return false;
      // Проверка: дата окончания не раньше даты начала
      if (new Date(form.end_date) < new Date(form.start_date)) {
        setError('Дата окончания не может быть раньше даты начала');
        return false;
      }
      return true;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (step < 3) {
      setStep((s) => s + 1);
      return;
    }
    setError('');
    setLoading(true);
    try {
      const payload = {
        title: form.title,
        description: form.description,
        purpose: form.purpose,
        destination: Number(form.destination),
        start_date: form.start_date,
        end_date: form.end_date,
        employees: form.employees.map(Number),
      };
      const { data } = await axios.post('/trips/', payload);
      navigate('/trips/' + data.id);
    } catch (err) {
      const backendErrors = err.response?.data;
      // Если есть ошибки по полям start_date/end_date, покажем их
      if (backendErrors?.start_date?.[0]) {
        setError(backendErrors.start_date[0]);
      } else if (backendErrors?.end_date?.[0]) {
        setError(backendErrors.end_date[0]);
      } else {
        setError(backendErrors?.detail || JSON.stringify(backendErrors) || 'Ошибка сохранения');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Новая заявка на командировку</h1>
      <div className="flex gap-2 mb-8">
        {STEPS.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setStep(s.id)}
            className={'px-4 py-2 rounded-lg text-sm font-medium ' + (step === s.id ? 'bg-primary-600 text-white' : 'bg-gray-200 text-gray-700')}
          >
            {s.id}. {s.title}
          </button>
        ))}
      </div>
      <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow border border-gray-200 p-6 space-y-4">
        {error && <div className="p-3 rounded-lg bg-red-50 text-red-700 text-sm">{error}</div>}

        {step === 1 && (
          <>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Название *</label>
              <input
                value={form.title}
                onChange={(e) => update('title', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Цель поездки</label>
              <input
                value={form.purpose}
                onChange={(e) => update('purpose', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Описание</label>
              <textarea
                value={form.description}
                onChange={(e) => update('description', e.target.value)}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Направление *</label>
              <select
                value={form.destination}
                onChange={(e) => update('destination', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                required
              >
                <option value="">Выберите...</option>
                {destinations.map((d) => (
                  <option key={d.id} value={d.id}>{d.city}, {d.country}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-4">
  <div>
    <label className="block text-sm font-medium text-gray-700 mb-1">Дата начала *</label>
    <input
      type="date"
      value={form.start_date}
      onChange={(e) => update('start_date', e.target.value)}
      min={today}  // ← ДОБАВЛЕНО: запрет прошедших дат
      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
      required
    />
  </div>
  <div>
    <label className="block text-sm font-medium text-gray-700 mb-1">Дата окончания *</label>
    <input
      type="date"
      value={form.end_date}
      onChange={(e) => update('end_date', e.target.value)}
      min={form.start_date || today}  // ← ДОБАВЛЕНО: не раньше даты начала
      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
      required
    />
  </div>
</div>
          </>
        )}

        {step === 3 && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Участники командировки</label>
            <div className="space-y-2 max-h-48 overflow-y-auto border border-gray-200 rounded-lg p-3">
              {users.map((u) => (
                <label key={u.id} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.employees.includes(u.id)}
                    onChange={(e) => {
                      if (e.target.checked) update('employees', [...form.employees, u.id]);
                      else update('employees', form.employees.filter((id) => id !== u.id));
                    }}
                    className="rounded border-gray-300 text-primary-600"
                  />
                  <span>{u.first_name} {u.last_name} ({u.username})</span>
                </label>
              ))}
            </div>
          </div>
        )}

        <div className="flex justify-between pt-4">
          <button
            type="button"
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Назад
          </button>
          <button
            type="submit"
            disabled={loading || (step < 3 && !canNext())}
            className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50"
          >
            {loading ? 'Сохранение...' : step === 3 ? 'Создать заявку' : 'Далее'}
          </button>
        </div>
      </form>
    </div>
  );
}
