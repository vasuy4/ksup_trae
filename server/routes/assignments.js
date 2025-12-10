const express = require('express');
const { body, validationResult } = require('express-validator');
const { getPool, sql } = require('../config/database');
const { authenticate, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// Назначение исполнителя на задачу
router.post('/',
  authenticate,
  authorizeRoles('Руководитель', 'PM'),
  body('employee_id').isInt(),
  body('task_id').isInt(),
  body('role_on_task').isLength({ min: 1 }),
  body('allocation_pct').isInt({ min: 1, max: 100 }),
  body('hourly_rate').isNumeric(),
  body('date_from').isISO8601(),
  body('date_to').isISO8601(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    const { employee_id, task_id, role_on_task, allocation_pct, hourly_rate, date_from, date_to } = req.body;
    try {
      const pool = await getPool();
      const nextRes = await pool.request().query('SELECT ISNULL(MAX(assignment_id),0)+1 AS nextId FROM Assignment');
      const assignment_id = nextRes.recordset[0].nextId;
      await pool.request()
        .input('assignment_id', sql.Int, assignment_id)
        .input('employee_id', sql.Int, employee_id)
        .input('task_id', sql.Int, task_id)
        .input('role_on_task', sql.VarChar(100), role_on_task)
        .input('allocation_pct', sql.Int, allocation_pct)
        .input('hourly_rate', sql.Decimal(18, 2), hourly_rate)
        .input('date_from', sql.DateTime, new Date(date_from))
        .input('date_to', sql.DateTime, new Date(date_to))
        .query(`INSERT INTO Assignment (assignment_id, employee_id, task_id, role_on_task, allocation_pct, hourly_rate, date_from, date_to)
                VALUES (@assignment_id, @employee_id, @task_id, @role_on_task, @allocation_pct, @hourly_rate, @date_from, @date_to)`);
      res.status(201).json({ assignment_id });
    } catch (e) {
      console.error(e);
      res.status(500).json({ message: 'Ошибка сервера' });
    }
  }
);

module.exports = router;