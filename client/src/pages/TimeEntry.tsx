import { useState } from 'react';
import { request } from '../api';

export default function TimeEntry() {
  const [assignment_id, setAssignmentId] = useState<number>(0);
  const [work_date, setWorkDate] = useState<string>('');
  const [hours, setHours] = useState<number>(8);
  const [comment, setComment] = useState<string>('');
  const [msg, setMsg] = useState<string | null>(null);

  async function submit() {
    setMsg(null);
    try {
      await request('/time-entries', {
        method: 'POST',
        body: JSON.stringify({ assignment_id, work_date, hours, comment }),
      });
      setMsg('Списано успешно');
      setAssignmentId(0);
      setWorkDate('');
      setHours(8);
      setComment('');
    } catch (e: any) {
      setMsg(e.message);
    }
  }

  return (
    <div style={{ padding: 24 }}>
      <h2>Списание трудозатрат</h2>
      {msg && <div style={{ color: msg.includes('успешно') ? 'green' : 'red' }}>{msg}</div>}
      <div style={{ display: 'grid', gap: 8, maxWidth: 420 }}>
        <input type="number" placeholder="ID назначения" value={assignment_id} onChange={(e) => setAssignmentId(Number(e.target.value))} />
        <input type="date" value={work_date} onChange={(e) => setWorkDate(e.target.value)} />
        <input type="number" step="0.5" min={0.5} max={24} placeholder="Часы" value={hours} onChange={(e) => setHours(Number(e.target.value))} />
        <textarea placeholder="Комментарий" value={comment} onChange={(e) => setComment(e.target.value)} />
        <button onClick={submit}>Списать</button>
      </div>
    </div>
  );
}