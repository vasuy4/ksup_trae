import { useEffect, useState } from 'react';
import { request } from '../api';
import { Link } from 'react-router-dom';

interface Project {
  project_id: number;
  name: string;
  description: string;
  budget_plan: number;
  budget_fact: number;
  start_plan: string;
  end_plan: string;
  priority: number;
  is_archived: boolean;
}

export default function Projects() {
  const [items, setItems] = useState<Project[]>([]);
  const [archived, setArchived] = useState<'all' | '1' | '0'>('all');
  const [form, setForm] = useState({ name: '', description: '', budget_plan: 0, budget_fact: 0, start_plan: '', end_plan: '', priority: 1 });
  const [msg, setMsg] = useState<string | null>(null);

  async function load() {
    const qs = new URLSearchParams();
    if (archived !== 'all') qs.set('archived', archived);
    const data = await request(`/projects?${qs.toString()}`);
    setItems(data);
  }

  useEffect(() => { load(); }, []);

  async function add() {
    setMsg(null);
    await request('/projects', { method: 'POST', body: JSON.stringify(form) });
    setForm({ name: '', description: '', budget_plan: 0, budget_fact: 0, start_plan: '', end_plan: '', priority: 1 });
    await load();
  }

  async function archive(id: number) {
    try {
      await request(`/projects/${id}/archive`, { method: 'POST' });
      await load();
    } catch (e: any) {
      setMsg(e.message);
    }
  }

  return (
    <div style={{ padding: 24 }}>
      <h2>Проекты</h2>
      <div style={{ display: 'flex', gap: 8 }}>
        <select value={archived} onChange={(e) => setArchived(e.target.value as any)}>
          <option value="all">Все</option>
          <option value="0">Активные</option>
          <option value="1">Архивные</option>
        </select>
        <button onClick={load}>Обновить</button>
      </div>
      {msg && <div style={{ color: 'red' }}>{msg}</div>}
      <table style={{ marginTop: 12, width: '100%' }}>
        <thead>
          <tr>
            <th>Название</th><th>Приоритет</th><th>План</th><th>Архив</th><th></th>
          </tr>
        </thead>
        <tbody>
          {items.map(p => (
            <tr key={p.project_id}>
              <td><Link to={`/projects/${p.project_id}/tasks`}>{p.name}</Link></td>
              <td>{p.priority}</td>
              <td>{new Date(p.start_plan).toLocaleDateString()} — {new Date(p.end_plan).toLocaleDateString()}</td>
              <td>{p.is_archived ? 'Да' : 'Нет'}</td>
              <td>{!p.is_archived && <button onClick={() => archive(p.project_id)}>В архив</button>}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h3 style={{ marginTop: 24 }}>Создать проект</h3>
      <div style={{ display: 'grid', gap: 8, maxWidth: 520 }}>
        <input placeholder="Название" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <textarea placeholder="Описание" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        <input type="number" placeholder="Бюджет план" value={form.budget_plan} onChange={(e) => setForm({ ...form, budget_plan: Number(e.target.value) })} />
        <input type="date" value={form.start_plan} onChange={(e) => setForm({ ...form, start_plan: e.target.value })} />
        <input type="date" value={form.end_plan} onChange={(e) => setForm({ ...form, end_plan: e.target.value })} />
        <input type="number" placeholder="Приоритет" value={form.priority} onChange={(e) => setForm({ ...form, priority: Number(e.target.value) })} />
        <button onClick={add}>Создать</button>
      </div>
    </div>
  );
}