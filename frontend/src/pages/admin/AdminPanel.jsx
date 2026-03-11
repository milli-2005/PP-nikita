import { useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';

const TABS = [
  { path: 'users', label: 'Пользователи' },
  { path: 'trips', label: 'Заявки' },
  { path: 'references', label: 'Справочники' },
  { path: 'audit', label: 'Аудит' },
];

export function AdminPanel() {
  const location = useLocation();
  const navigate = useNavigate();
  const base = '/admin-panel';
  const current = location.pathname.replace(base, '').replace(/^\//, '') || 'users';

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Админ-панель</h1>
      <div className="flex gap-2 border-b border-gray-200 mb-6">
        {TABS.map((tab) => (
          <button
            key={tab.path}
            type="button"
            onClick={() => navigate(base + '/' + tab.path)}
            className={'px-4 py-2 rounded-t-lg text-sm font-medium ' + (current === tab.path ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200')}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <Outlet />
    </div>
  );
}
