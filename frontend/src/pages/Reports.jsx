import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

export function Reports() {
  const { user } = useAuth();
  const [trips, setTrips] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const params = user?.role === 'admin' ? {} : { author: user?.id };
    axios.get('/trips/', { params }).then((r) => {
      const list = r.data.results ?? r.data ?? [];
      setTrips(list);
      return axios.get('/expenses/').then((er) => {
        const all = er.data.results ?? er.data ?? [];
        const tripIds = list.map((t) => t.id);
        setExpenses(all.filter((e) => tripIds.includes(e.trip)));
      });
    }).catch(() => setTrips([])).finally(() => setLoading(false));
  }, [user?.id, user?.role]);

  const byCategory = expenses.reduce((acc, ex) => {
    const name = (ex.category && ex.category.name) || ex.category || 'Прочее';
    if (!acc[name]) acc[name] = { name, sum: 0, count: 0 };
    acc[name].sum += Number(ex.amount);
    acc[name].count += 1;
    return acc;
  }, {});
  const chartData = Object.values(byCategory).sort((a, b) => b.sum - a.sum);
  const pieData = chartData.map((d) => ({ name: d.name, value: d.sum }));

  const byTrip = expenses.reduce((acc, ex) => {
    const id = ex.trip;
    if (!acc[id]) acc[id] = { tripId: id, sum: 0 };
    acc[id].sum += Number(ex.amount);
    return acc;
  }, {});
  const tripNames = trips.reduce((acc, t) => { acc[t.id] = t.title; return acc; }, {});
  const tripChartData = Object.entries(byTrip).map(([id, v]) => ({ name: tripNames[Number(id)] || 'Командировка #' + id, sum: v.sum }));

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600" />
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Отчёты и аналитика</h1>

      {expenses.length === 0 ? (
        <div className="bg-white rounded-xl shadow border border-gray-200 p-8 text-center text-gray-500">
          Нет расходов для отображения. Создайте командировки и добавьте расходы, чтобы увидеть графики.
          <br />
          <Link to="/" className="text-primary-600 hover:underline mt-2 inline-block">К списку командировок</Link>
        </div>
      ) : (
        <div className="space-y-8">
          <div className="bg-white rounded-xl shadow border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Расходы по категориям</h2>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip formatter={(value) => [value + ' ₽', 'Сумма']} />
                  <Legend />
                  <Bar dataKey="sum" name="Сумма (₽)" fill="#3b82f6" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Доля по категориям (круговая диаграмма)</h2>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={120}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  >
                    {pieData.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => [value + ' ₽', 'Сумма']} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Расходы по командировкам</h2>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={tripChartData} layout="vertical" margin={{ left: 80 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" />
                  <YAxis type="category" dataKey="name" width={120} />
                  <Tooltip formatter={(value) => [value + ' ₽', 'Сумма']} />
                  <Bar dataKey="sum" name="Сумма (₽)" fill="#10b981" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
