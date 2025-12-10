import { Link, useNavigate } from 'react-router-dom';

export default function Dashboard() {
  const role = localStorage.getItem('ksup_role');
  const fio = localStorage.getItem('ksup_fio');
  const navigate = useNavigate();

  function logout() {
    localStorage.removeItem('ksup_token');
    localStorage.removeItem('ksup_role');
    localStorage.removeItem('ksup_fio');
    navigate('/login');
  }

  if (!role) {
    return (
      <div style={{ padding: 24 }}>
        <h3>Требуется вход</h3>
        <Link to="/login">Перейти к форме входа</Link>
      </div>
    );
  }

  return (
    <div style={{ padding: 24 }}>
      <h2>Дашборд ({role})</h2>
      <div>Добро пожаловать, {fio}</div>
      <div style={{ marginTop: 12 }}>
        <Link to="/projects">Проекты</Link> |{' '}
        <Link to="/employees">Сотрудники</Link> |{' '}
        <Link to="/time-entry">Списание времени</Link>
      </div>
      <button style={{ marginTop: 12 }} onClick={logout}>Выйти</button>
    </div>
  );
}