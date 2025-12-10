require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { getPool } = require('./config/database');

const authRoutes = require('./routes/auth');
const employeeRoutes = require('./routes/employees');
const projectRoutes = require('./routes/projects');
const taskRoutes = require('./routes/tasks');
const assignmentRoutes = require('./routes/assignments');
const timeEntryRoutes = require('./routes/timeEntries');

const app = express();
app.use(cors());
app.use(express.json());

// Проверка соединения с БД на старте
getPool().catch((err) => {
  console.error('Ошибка подключения к БД:', err.message);
});

app.get('/api/health', async (req, res) => {
  try {
    const pool = await getPool();
    await pool.request().query('SELECT 1 AS ok');
    res.json({ status: 'ok' });
  } catch (e) {
    res.status(500).json({ status: 'error', message: e.message });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/employees', employeeRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/assignments', assignmentRoutes);
app.use('/api/time-entries', timeEntryRoutes);

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`Server listening on port ${PORT}`));