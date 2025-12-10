import { useEffect, useState } from 'react';
import { request } from '../api';

interface Employee {
  employee_id: number;
  fio: string;
  email: string;
  phone: string;
  hire_date: string;
  active: boolean;
  role: string;
}

export default function Employees() {
  const [items, setItems] = useState<Employee[]>([]);
  const [q, setQ] = useState('');
  const [active, setActive] = useState<'all' | '1' | '0'>('all');
  const [form, setForm] = useState({ fio: '', email: '', phone: '', password: '', role: 'Исполнитель' });
  const [error, setError] = useState<string | null>(null);

  async function load() {
    try {
      const query = new URLSearchParams();
      if (q) query.set('q', q);
      if (active !== 'all') query.set('active', active);
      const data = await request(`/employees?${query.toString()}`);
      setItems(data);
    } catch (e: any) {
      setError(e.message);
    }
  }

  useEffect(() => { load(); }, []);

  async function add() {
    setError(null);
    try {
      await request('/employees', { method: 'POST', body: JSON.stringify(form) });
      setForm({ fio: '', email: '', phone: '', password: '', role: 'Исполнитель' });
      await load();
    } catch (e: any) {
      setError(e.message);
    }
  }

  async function deactivate(id: number) {
    await request(`/employees/${id}/deactivate`, { method: 'PATCH' });
    await load();
  }

  return (
    <div style={{ padding: 24 }}>
      <h2>Сотрудники</h2>
      <div style={{ display: 'flex', gap: 8 }}>
        <input placeholder="Поиск" value={q} onChange={(e) => setQ(e.target.value)} />
        <select value={active} onChange={(e) => setActive(e.target.value as any)}>
          <option value="all">Все</option>
          <option value="1">Активные</option>
          <option value="0">Неактивные</option>
        </select>
        <button onClick={load}>Обновить</button>
      </div>
      {error && <div style={{ color: 'red' }}>{error}</div>}
      <table style={{ marginTop: 12, width: '100%' }}>
        <thead>
          <tr>
            <th>ФИО</th><th>Email</th><th>Телефон</th><th>Роль</th><th>Статус</th><th></th>
          </tr>
        </thead>
        <tbody>
          {items.map(e => (
            <tr key={e.employee_id}>
              <td>{e.fio}</td>
              <td>{e.email}</td>
              <td>{e.phone}</td>
              <td>{e.role}</td>
              <td>{e.active ? 'Активен' : 'Неактивен'}</td>
              <td>{e.active && <button onClick={() => deactivate(e.employee_id)}>Деактивировать</button>}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h3 style={{ marginTop: 24 }}>Добавить сотрудника</h3>
      <div style={{ display: 'grid', gap: 8, maxWidth: 420 }}>
        <input placeholder="ФИО" value={form.fio} onChange={(e) => setForm({ ...form, fio: e.target.value })} />
        <input placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <input placeholder="Телефон (11 цифр)" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        <input type="password" placeholder="Пароль" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
          <option>Исполнитель</option>
          <option>PM</option>
          <option>Руководитель</option>
        </select>
        <button onClick={add}>Добавить</button>
      </div>
    </div>
  );
}