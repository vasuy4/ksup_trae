import { useEffect, useState } from 'react';
import { request } from '../api';
import { useParams } from 'react-router-dom';

interface Task {
  task_id: number;
  name: string;
  description: string;
  priority: number;
  status_name: string;
}

type Grouped = Record<string, Task[]>;

export default function ProjectTasks() {
  const { projectId } = useParams();
  const [data, setData] = useState<Grouped>({});
  const [error, setError] = useState<string | null>(null);

  async function load() {
    try {
      const g = await request(`/tasks/project/${projectId}`);
      setData(g);
    } catch (e: any) {
      setError(e.message);
    }
  }

  useEffect(() => { load(); }, [projectId]);

  return (
    <div style={{ padding: 24 }}>
      <h2>Задачи проекта #{projectId}</h2>
      {error && <div style={{ color: 'red' }}>{error}</div>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
        {['Создана','В работе','На проверке','Завершена','Без статуса'].map((col) => (
          <div key={col} style={{ border: '1px solid #ccc', padding: 8 }}>
            <h3>{col}</h3>
            <ul>
              {(data[col] || []).map(t => (
                <li key={t.task_id}>
                  <b>{t.name}</b> (prio {t.priority})
                  <div style={{ fontSize: 12 }}>{t.description}</div>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}