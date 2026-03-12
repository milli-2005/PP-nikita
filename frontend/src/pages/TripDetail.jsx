import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from '../api/axios';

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

const getNowLocalDateTime = () => {
  const d = new Date();
  const tzOffsetMs = d.getTimezoneOffset() * 60000;
  const local = new Date(d.getTime() - tzOffsetMs);
  return local.toISOString().slice(0, 16);
};

const emptyExpenseForm = {
  category: '',
  amount: '',
  currency: 'RUB',
  description: '',
  expense_date: getNowLocalDateTime(),
  receipt: null,
};

export function TripDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [trip, setTrip] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showExpenseForm, setShowExpenseForm] = useState(false);
  const [expenseForm, setExpenseForm] = useState(emptyExpenseForm);
  const [editingExpenseId, setEditingExpenseId] = useState(null);
  const [viewExpense, setViewExpense] = useState(null);
  const [deleteConfirmExpenseId, setDeleteConfirmExpenseId] = useState(null);

  useEffect(() => {
    axios.get('/trips/' + id + '/').then((r) => setTrip(r.data)).catch(() => setTrip(null));
    axios.get('/categories/').then((r) => setCategories(r.data.results ?? r.data)).catch(() => {});
  }, [id]);

  const refetchExpenses = useCallback(() => {
    if (!id) return;
    axios.get('/expenses/', { params: { trip: id } })
      .then((r) => setExpenses(r.data.results ?? r.data ?? []))
      .catch(() => setExpenses([]));
  }, [id]);

  useEffect(() => {
    refetchExpenses();
  }, [refetchExpenses]);

  useEffect(() => {
    setLoading(false);
  }, [trip]);

    // ← НОВЫЙ КОД ДЛЯ ПРОВЕРКИ СТАТУСА
  const [isExpensesAllowed, setIsExpensesAllowed] = useState(false);

  useEffect(() => {
    setLoading(false);
  }, [trip]);

  // Проверка статуса при загрузке заявки
  useEffect(() => {
    if (trip?.status?.code) {
      const allowedCodes = ['approved', 'completed'];
      setIsExpensesAllowed(allowedCodes.includes(trip.status.code));
    }
  }, [trip]);
  // ← КОНЕЦ НОВОГО КОДА

  const openEditExpense = (ex) => {
      setExpenseForm({
      category: ex.category?.id ?? ex.category ?? '',
      amount: ex.amount ?? '',
      currency: ex.currency || 'RUB',
      description: ex.description ?? '',
      expense_date: ex.expense_date ?? getNowLocalDateTime(),
      receipt: null,
    });
    setEditingExpenseId(ex.id);
    setShowExpenseForm(true);
  };

  const submitExpense = async (e) => {
    e.preventDefault();
    
    // ВАЛИДАЦИЯ: проверяем статус перед отправкой
    if (!isExpensesAllowed) {
      alert('❌ Нельзя добавить расходы: заявка не имеет статуса "Одобрено" или "Завершено"');
      return;
    }
    
    const formData = new FormData();
    formData.append('trip', id);
    formData.append('category', expenseForm.category);
    formData.append('amount', expenseForm.amount);
    formData.append('currency', expenseForm.currency);
    formData.append('description', expenseForm.description);
    formData.append('expense_date', expenseForm.expense_date);
    if (expenseForm.receipt) formData.append('receipt', expenseForm.receipt);
    
    try {
      if (editingExpenseId) {
        await axios.patch('/expenses/' + editingExpenseId + '/', {
          trip: id,
          category: expenseForm.category,
          amount: expenseForm.amount,
          currency: expenseForm.currency,
          description: expenseForm.description,
          expense_date: expenseForm.expense_date,
        });
        setExpenseForm({ ...emptyExpenseForm, expense_date: getNowLocalDateTime() });
        setShowExpenseForm(false);
        setEditingExpenseId(null);
        refetchExpenses();
      } else {
        await axios.post('/expenses/', formData);
        setExpenseForm({ ...emptyExpenseForm, expense_date: getNowLocalDateTime() });
        setShowExpenseForm(false);
        refetchExpenses();
      }
    } catch (error) {
      console.error('Ошибка сохранения расхода:', error);
      alert(error.response?.data?.detail || 'Ошибка сохранения расхода');
    }
  };

  const handleDeleteExpense = (expenseId) => {
    axios.delete('/expenses/' + expenseId + '/').then(() => {
      setDeleteConfirmExpenseId(null);
      refetchExpenses();
    }).catch(() => {});
  };

  const downloadReceipt = async (expenseId) => {
    try {
      const response = await axios.get('/expenses/' + expenseId + '/download-receipt/', {
        responseType: 'blob',
      });
      const disposition = response.headers['content-disposition'] || '';
      let filename = 'receipt';
      const match = disposition.match(/filename="?([^"]+)"?/);
      if (match && match[1]) {
        filename = decodeURIComponent(match[1]);
      }
      const blobUrl = window.URL.createObjectURL(response.data);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(blobUrl);
    } catch {
      // игнорируем ошибку скачивания
    }
  };

  if (loading && !trip) {
    return (
      <div className="flex justify-center py-12">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600" />
      </div>
    );
  }

  if (!trip) {
    return (
      <div className="flex justify-center py-12">
        <p className="text-gray-500">Командировка не найдена. <button type="button" onClick={() => navigate('/')} className="text-primary-600">На главную</button></p>
      </div>
    );
  }

  const dest = trip.destination || {};
  const status = trip.status || {};

  return (
    <div>
      <div className="mb-4">
        <button type="button" onClick={() => navigate('/')} className="text-primary-600 hover:underline text-sm">Назад к списку</button>
      </div>
      <div className="bg-white rounded-xl shadow border border-gray-200 overflow-hidden mb-6">
        <div className="p-6 border-b border-gray-200">
          <h1 className="text-2xl font-bold text-gray-900">{trip.title}</h1>
          <p className="text-gray-600 mt-1">{dest.city}, {dest.country} — {status.name}</p>
          <p className="text-sm text-gray-500 mt-2">{trip.start_date} — {trip.end_date}</p>
          {trip.purpose && <p className="mt-2 text-gray-700">{trip.purpose}</p>}
          {trip.description && <p className="mt-1 text-gray-600 text-sm">{trip.description}</p>}
          {trip.employees && trip.employees.length > 0 && (
            <p className="mt-2 text-sm text-gray-600">Участники: {trip.employees.map((e) => (e.first_name + ' ' + e.last_name)).join(', ')}</p>
          )}
          {/* Красное уведомление если заявка ОТКЛОНЕНА */}
{trip.status?.code === 'rejected' && trip.moderator_comment && (
  <div className="mt-3 bg-red-50 border border-red-200 rounded-lg p-4">
    <div className="flex items-start gap-3">
      <svg className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
      <div>
        <h3 className="font-medium text-red-800">Заявка отклонена</h3>
        <p className="text-sm text-red-700 mt-1">{trip.moderator_comment}</p>
      </div>
    </div>
  </div>
)}

{/* Обычный комментарий модератора */}
{trip.moderator_comment && trip.status?.code !== 'rejected' && (
  <p className="mt-3 text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
    <strong>Комментарий модератора:</strong> {trip.moderator_comment}
  </p>
)}
        </div>
      </div>

      <div className="bg-white rounded-xl shadow border border-gray-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
          <h2 className="text-lg font-semibold text-gray-900">Расходы</h2>
          {/* Кнопка только если есть разрешение на расходы */}
{isExpensesAllowed ? (
  <button
    type="button"
    onClick={() => {
      setEditingExpenseId(null);
      setExpenseForm({ ...emptyExpenseForm, expense_date: new Date().toISOString().slice(0, 10) });
      setShowExpenseForm(!showExpenseForm);
    }}
    className="px-4 py-2 bg-primary-600 text-white text-sm rounded-lg hover:bg-primary-700"
  >
    {showExpenseForm ? 'Отмена' : 'Добавить расход'}
  </button>
) : (
  <span className="text-sm text-red-600 font-medium">
    ❌ Нельзя добавить расходы (статус: {trip.status?.name || 'Неизвестный'})
  </span>
)}
        </div>
        {showExpenseForm && (
          <form onSubmit={submitExpense} className="p-6 border-b border-gray-200 bg-gray-50 space-y-3">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Категория</label>
                <select
                  value={expenseForm.category}
                  onChange={(e) => setExpenseForm((f) => ({ ...f, category: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  required
                >
                  <option value="">Выберите...</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Сумма</label>
                <input
                  type="number"
                  step="0.01"
                  value={expenseForm.amount}
                  onChange={(e) => setExpenseForm((f) => ({ ...f, amount: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  required
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Валюта</label>
                <input
                  value={expenseForm.currency}
                  onChange={(e) => setExpenseForm((f) => ({ ...f, currency: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Дата и время расхода</label>
                <input
                  type="datetime-local"
                  value={expenseForm.expense_date}
                  onChange={(e) => setExpenseForm((f) => ({ ...f, expense_date: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Описание</label>
              <input
                value={expenseForm.description}
                onChange={(e) => setExpenseForm((f) => ({ ...f, description: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Чек (PDF или JPG)</label>
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg"
                onChange={(e) => setExpenseForm((f) => ({ ...f, receipt: e.target.files?.[0] || null }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
              />
            </div>
            <button type="submit" className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700">{editingExpenseId ? 'Сохранить' : 'Добавить'}</button>
          </form>
        )}
        <ul className="divide-y divide-gray-200">
          {expenses.length === 0 ? (
            <li className="px-6 py-8 text-center text-gray-500">Нет расходов</li>
          ) : (
            expenses.map((ex) => {
              const rawReceipt = ex.receipt;
              const receiptUrl = rawReceipt ? (rawReceipt.startsWith('http') ? rawReceipt : (window.location.origin + (rawReceipt.startsWith('/') ? rawReceipt : '/media/' + rawReceipt))) : null;
              const isImage = receiptUrl && /\.(jpe?g|png|gif|webp)$/i.test(ex.receipt || '');
              const categoryName = (ex.category && typeof ex.category === 'object' && ex.category.name) ? ex.category.name : (categories.find((c) => c.id === ex.category)?.name ?? ex.category ?? '—');
              return (
                <li key={ex.id} className="px-6 py-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-col gap-1">
                    <span>{categoryName} — {ex.description || '—'}</span>
                    {receiptUrl && (
                      <span className="text-sm flex flex-col gap-1">
                        <span>
                          Чек:{' '}
                          <button
                            type="button"
                            onClick={() => window.open(receiptUrl, '_blank', 'noopener,noreferrer')}
                            className="text-primary-600 hover:underline mr-2"
                          >
                            Открыть
                          </button>
                          <button
                            type="button"
                            onClick={() => downloadReceipt(ex.id)}
                            className="text-primary-600 hover:underline"
                          >
                            Скачать
                          </button>
                        </span>
                        {isImage && (
                          <img
                            src={receiptUrl}
                            alt="Чек"
                            className="max-h-20 rounded border border-gray-200 mt-1"
                          />
                        )}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{ex.amount} {ex.currency}</span>
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => setViewExpense(ex)} className="p-1 rounded hover:bg-gray-100" aria-label="Просмотр"><IconView /></button>
                      <button type="button" onClick={() => openEditExpense(ex)} className="p-1 rounded hover:bg-gray-100" aria-label="Изменить"><IconEdit /></button>
                      <button type="button" onClick={() => setDeleteConfirmExpenseId(ex.id)} className="p-1 rounded hover:bg-gray-100" aria-label="Удалить"><IconDelete /></button>
                    </div>
                  </div>
                </li>
              );
            })
          )}
        </ul>
      </div>

      {viewExpense && (() => {
        const rawReceipt = viewExpense.receipt;
        const receiptUrl = rawReceipt ? (rawReceipt.startsWith('http') ? rawReceipt : (window.location.origin + (rawReceipt.startsWith('/') ? rawReceipt : '/media/' + rawReceipt))) : null;
        const isImage = receiptUrl && /\.(jpe?g|png|gif|webp)$/i.test(viewExpense.receipt || '');
        const categoryName = (viewExpense.category && typeof viewExpense.category === 'object' && viewExpense.category.name) ? viewExpense.category.name : (categories.find((c) => c.id === viewExpense.category)?.name ?? viewExpense.category ?? '—');
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setViewExpense(null)}>
            <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6" onClick={(e) => e.stopPropagation()}>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Расход</h3>
              <dl className="space-y-2 text-sm">
                <div><dt className="text-gray-500">ID</dt><dd className="font-medium">{viewExpense.id}</dd></div>
                <div><dt className="text-gray-500">Категория</dt><dd className="font-medium">{categoryName}</dd></div>
                <div><dt className="text-gray-500">Сумма</dt><dd>{viewExpense.amount} {viewExpense.currency}</dd></div>
                <div><dt className="text-gray-500">Дата расхода</dt><dd>{viewExpense.expense_date}</dd></div>
                <div><dt className="text-gray-500">Описание</dt><dd>{viewExpense.description || '—'}</dd></div>
                {receiptUrl && (
                  <div>
                    <dt className="text-gray-500">Чек</dt>
                    <dd className="space-y-2">
                      <div className="flex gap-3">
                        <button
                          type="button"
                          onClick={() => window.open(receiptUrl, '_blank', 'noopener,noreferrer')}
                          className="text-primary-600 hover:underline"
                        >
                          Открыть
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadReceipt(viewExpense.id)}
                          className="text-primary-600 hover:underline"
                        >
                          Скачать
                        </button>
                      </div>
                      {isImage && (
                        <div>
                          <img src={receiptUrl} alt="Чек" className="max-h-52 rounded border border-gray-200" />
                        </div>
                      )}
                    </dd>
                  </div>
                )}
              </dl>
              <div className="mt-4 flex gap-2">
                <button type="button" onClick={() => { openEditExpense(viewExpense); setViewExpense(null); }} className="px-3 py-1.5 bg-primary-600 text-white rounded-lg text-sm">Редактировать</button>
                <button type="button" onClick={() => setViewExpense(null)} className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm">Закрыть</button>
              </div>
            </div>
          </div>
        );
      })()}

      {deleteConfirmExpenseId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setDeleteConfirmExpenseId(null)}>
          <div className="bg-white rounded-xl shadow-xl max-w-sm w-full p-6" onClick={(e) => e.stopPropagation()}>
            <p className="text-gray-700 mb-4">Удалить этот расход? Действие необратимо.</p>
            <div className="flex gap-2">
              <button type="button" onClick={() => handleDeleteExpense(deleteConfirmExpenseId)} className="px-3 py-1.5 bg-red-600 text-white rounded-lg text-sm">Удалить</button>
              <button type="button" onClick={() => setDeleteConfirmExpenseId(null)} className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm">Отмена</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
