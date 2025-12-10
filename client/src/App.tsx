import './App.css';
import { BrowserRouter, Routes, Route, Navigate, Link } from 'react-router-dom';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Employees from './pages/Employees';
import Projects from './pages/Projects';
import ProjectTasks from './pages/ProjectTasks';
import TimeEntry from './pages/TimeEntry';

function App() {
  return (
    <BrowserRouter>
      <nav style={{ padding: 12, borderBottom: '1px solid #ddd' }}>
        <Link to="/">Главная</Link>{' | '}
        <Link to="/employees">Сотрудники</Link>{' | '}
        <Link to="/projects">Проекты</Link>{' | '}
        <Link to="/time-entry">Трудозатраты</Link>
      </nav>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<Dashboard />} />
        <Route path="/employees" element={<Employees />} />
        <Route path="/projects" element={<Projects />} />
        <Route path="/projects/:projectId/tasks" element={<ProjectTasks />} />
        <Route path="/time-entry" element={<TimeEntry />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
