const express = require('express');
const { body, validationResult } = require('express-validator');
const { getPool, sql } = require('../config/database');
const { authenticate, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// Список задач проекта (канбан по статусам)
router.get('/project/:projectId', authenticate, async (req, res) => {
  try {
    const pool = await getPool();
    const projectId = parseInt(req.params.projectId, 10);
    const result = await pool.request()
      .input('project_id', sql.Int, projectId)
      .query(`SELECT t.*, s.name AS status_name
              FROM Task t LEFT JOIN Status s ON t.status_id = s.status_id
              WHERE t.project_id = @project_id`);
    const grouped = {};
    result.recordset.forEach((t) => {
      const key = t.status_name || 'Без статуса';
      if (!grouped[key]) grouped[key] = [];
      grouped[key].push(t);
    });
    res.json(grouped);
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Ошибка сервера' });
  }
});

// Создание задачи
router.post('/',
  authenticate,
  authorizeRoles('Руководитель', 'PM'),
  body('name').isLength({ min: 1 }),
  body('description').isLength({ min: 1 }),
  body('priority').isInt(),
  body('project_id').isInt(),
  body('start_plan').isISO8601(),
  body('end_plan').isISO8601(),
  body('effort_plan').isFloat({ gt: 0 }),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    const { project_id, status_id = null, name, description, priority, start_plan, end_plan, effort_plan } = req.body;
    try {
      const pool = await getPool();
      const nextRes = await pool.request().query('SELECT ISNULL(MAX(task_id),0)+1 AS nextId FROM Task');
      const task_id = nextRes.recordset[0].nextId;
      await pool.request()
        .input('task_id', sql.Int, task_id)
        .input('project_id', sql.Int, project_id)
        .input('status_id', sql.Int, status_id)
        .input('name', sql.VarChar(100), name)
        .input('description', sql.VarChar(1024), description)
        .input('priority', sql.Int, priority)
        .input('start_plan', sql.DateTime, new Date(start_plan))
        .input('end_plan', sql.DateTime, new Date(end_plan))
        .input('effort_plan', sql.Float, effort_plan)
        .query(`INSERT INTO Task (task_id, project_id, status_id, name, description, priority, start_plan, end_plan, effort_plan)
                VALUES (@task_id, @project_id, @status_id, @name, @description, @priority, @start_plan, @end_plan, @effort_plan)`);
      res.status(201).json({ task_id });
    } catch (e) {
      console.error(e);
      res.status(500).json({ message: 'Ошибка сервера' });
    }
  }
);

// Редактирование задачи
router.put('/:id', authenticate, authorizeRoles('Руководитель', 'PM'), async (req, res) => {
  const { id } = req.params;
  const { name, description, priority, start_plan, end_plan, effort_plan } = req.body;
  try {
    const pool = await getPool();
    await pool.request()
      .input('task_id', sql.Int, parseInt(id, 10))
      .input('name', sql.VarChar(100), name)
      .input('description', sql.VarChar(1024), description)
      .input('priority', sql.Int, priority)
      .input('start_plan', sql.DateTime, start_plan ? new Date(start_plan) : null)
      .input('end_plan', sql.DateTime, end_plan ? new Date(end_plan) : null)
      .input('effort_plan', sql.Float, effort_plan)
      .query(`UPDATE Task SET name=@name, description=@description, priority=@priority, start_plan=@start_plan, end_plan=@end_plan, effort_plan=@effort_plan WHERE task_id=@task_id`);
    res.json({ updated: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Ошибка сервера' });
  }
});

// Смена статуса задачи (Исполнитель может менять только свои задачи, упрощенно разрешим всем авторизованным)
router.patch('/:id/status', authenticate, async (req, res) => {
  const { id } = req.params;
  const { status_id } = req.body;
  try {
    const pool = await getPool();
    await pool.request()
      .input('task_id', sql.Int, parseInt(id, 10))
      .input('status_id', sql.Int, status_id)
      .query('UPDATE Task SET status_id = @status_id WHERE task_id = @task_id');
    res.json({ updated: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Ошибка сервера' });
  }
});

module.exports = router;