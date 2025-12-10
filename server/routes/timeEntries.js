const express = require('express');
const { body, validationResult } = require('express-validator');
const { getPool, sql } = require('../config/database');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

function daysBetween(date1, date2) {
  const diff = Math.abs(date1 - date2);
  return Math.floor(diff / (1000 * 60 * 60 * 24));
}

// Списание времени
router.post('/',
  authenticate,
  body('assignment_id').isInt(),
  body('work_date').isISO8601(),
  body('hours').isFloat({ min: 0.5, max: 24 }),
  body('comment').isLength({ min: 1 }),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    const { assignment_id, work_date, hours, comment } = req.body;
    try {
      const workDateObj = new Date(work_date);
      const now = new Date();
      const days = daysBetween(workDateObj, now);
      if (days > 7) return res.status(400).json({ message: 'Нельзя списать за дату более 7 дней назад' });

      const pool = await getPool();
      // Проверка назначения
      const ass = await pool.request()
        .input('assignment_id', sql.Int, assignment_id)
        .query('SELECT TOP 1 * FROM Assignment WHERE assignment_id = @assignment_id');
      if (!ass.recordset[0]) return res.status(400).json({ message: 'Некорректное назначение' });

      const nextRes = await pool.request().query('SELECT ISNULL(MAX(time_entry_id),0)+1 AS nextId FROM Time_entry');
      const time_entry_id = nextRes.recordset[0].nextId;
      await pool.request()
        .input('time_entry_id', sql.Int, time_entry_id)
        .input('assignment_id', sql.Int, assignment_id)
        .input('work_date', sql.DateTime, workDateObj)
        .input('hours', sql.Float, hours)
        .input('comment', sql.VarChar(1024), comment)
        .query(`INSERT INTO Time_entry (time_entry_id, assignment_id, work_date, hours, comment)
                VALUES (@time_entry_id, @assignment_id, @work_date, @hours, @comment)`);
      res.status(201).json({ time_entry_id });
    } catch (e) {
      console.error(e);
      res.status(500).json({ message: 'Ошибка сервера' });
    }
  }
);

// Просмотр по сотруднику/задаче (параметры необязательны)
router.get('/', authenticate, async (req, res) => {
  try {
    const pool = await getPool();
    const { assignment_id, employee_id, task_id } = req.query;
    let query = `SELECT te.*, a.employee_id, a.task_id
                 FROM Time_entry te LEFT JOIN Assignment a ON te.assignment_id = a.assignment_id`;
    const conditions = [];
    const request = pool.request();
    if (assignment_id) {
      conditions.push('te.assignment_id = @assignment_id');
      request.input('assignment_id', sql.Int, parseInt(assignment_id, 10));
    }
    if (employee_id) {
      conditions.push('a.employee_id = @employee_id');
      request.input('employee_id', sql.Int, parseInt(employee_id, 10));
    }
    if (task_id) {
      conditions.push('a.task_id = @task_id');
      request.input('task_id', sql.Int, parseInt(task_id, 10));
    }
    if (conditions.length) query += ' WHERE ' + conditions.join(' AND ');
    query += ' ORDER BY work_date DESC';
    const result = await request.query(query);
    res.json(result.recordset);
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Ошибка сервера' });
  }
});

module.exports = router;