const express = require('express');
const { body, validationResult } = require('express-validator');
const { getPool, sql } = require('../config/database');
const { authenticate, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// Список проектов (фильтр: архивные/активные)
router.get('/', authenticate, authorizeRoles('Руководитель', 'PM'), async (req, res) => {
  try {
    const pool = await getPool();
    const { archived } = req.query;
    let query = 'SELECT * FROM Project';
    const request = pool.request();
    if (typeof archived !== 'undefined') {
      query += ' WHERE is_archived = @archived';
      request.input('archived', sql.Bit, archived === '1' || archived === 'true');
    }
    query += ' ORDER BY priority DESC, start_plan DESC';
    const result = await request.query(query);
    res.json(result.recordset);
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Ошибка сервера' });
  }
});

// Создание проекта
router.post('/',
  authenticate,
  authorizeRoles('Руководитель', 'PM'),
  body('name').isLength({ min: 1 }),
  body('description').isLength({ min: 1 }),
  body('budget_plan').isNumeric(),
  body('start_plan').isISO8601(),
  body('end_plan').isISO8601(),
  body('priority').isInt(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    const { report_id = null, name, description, budget_plan, budget_fact = 0, start_plan, end_plan, priority } = req.body;
    try {
      const pool = await getPool();
      const nextRes = await pool.request().query('SELECT ISNULL(MAX(project_id),0)+1 AS nextId FROM Project');
      const project_id = nextRes.recordset[0].nextId;
      await pool.request()
        .input('project_id', sql.Int, project_id)
        .input('report_id', sql.Int, report_id)
        .input('name', sql.VarChar(100), name)
        .input('description', sql.VarChar(1024), description)
        .input('budget_plan', sql.Decimal(18, 2), budget_plan)
        .input('budget_fact', sql.Decimal(18, 2), budget_fact)
        .input('start_plan', sql.DateTime, new Date(start_plan))
        .input('end_plan', sql.DateTime, new Date(end_plan))
        .input('priority', sql.Int, priority)
        .query(`INSERT INTO Project (project_id, report_id, name, description, budget_plan, budget_fact, start_plan, end_plan, priority, is_archived)
                VALUES (@project_id, @report_id, @name, @description, @budget_plan, @budget_fact, @start_plan, @end_plan, @priority, 0)`);
      res.status(201).json({ project_id });
    } catch (e) {
      console.error(e);
      res.status(500).json({ message: 'Ошибка сервера' });
    }
  }
);

// Обновление проекта
router.put('/:id', authenticate, authorizeRoles('Руководитель', 'PM'), async (req, res) => {
  const { id } = req.params;
  const { name, description, budget_plan, budget_fact, start_plan, end_plan, priority } = req.body;
  try {
    const pool = await getPool();
    await pool.request()
      .input('project_id', sql.Int, parseInt(id, 10))
      .input('name', sql.VarChar(100), name)
      .input('description', sql.VarChar(1024), description)
      .input('budget_plan', sql.Decimal(18, 2), budget_plan)
      .input('budget_fact', sql.Decimal(18, 2), budget_fact)
      .input('start_plan', sql.DateTime, start_plan ? new Date(start_plan) : null)
      .input('end_plan', sql.DateTime, end_plan ? new Date(end_plan) : null)
      .input('priority', sql.Int, priority)
      .query(`UPDATE Project SET name=@name, description=@description, budget_plan=@budget_plan, budget_fact=@budget_fact,
              start_plan=@start_plan, end_plan=@end_plan, priority=@priority WHERE project_id=@project_id`);
    res.json({ updated: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Ошибка сервера' });
  }
});

// Удаление проекта с запретом при наличии задач
router.delete('/:id', authenticate, authorizeRoles('Руководитель', 'PM'), async (req, res) => {
  const { id } = req.params;
  try {
    const pool = await getPool();
    const tasks = await pool.request()
      .input('project_id', sql.Int, parseInt(id, 10))
      .query('SELECT TOP 1 task_id FROM Task WHERE project_id = @project_id');
    if (tasks.recordset.length) {
      return res.status(400).json({ message: 'Нельзя удалить проект с привязанными задачами' });
    }
    await pool.request()
      .input('project_id', sql.Int, parseInt(id, 10))
      .query('DELETE FROM Project WHERE project_id = @project_id');
    res.json({ deleted: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Ошибка сервера' });
  }
});

// Архивация проекта только если нет активных задач
router.post('/:id/archive', authenticate, authorizeRoles('Руководитель', 'PM'), async (req, res) => {
  const { id } = req.params;
  try {
    const pool = await getPool();
    const activeTasks = await pool.request()
      .input('project_id', sql.Int, parseInt(id, 10))
      .query(`SELECT t.task_id, s.name AS status_name
              FROM Task t LEFT JOIN Status s ON t.status_id = s.status_id
              WHERE t.project_id = @project_id AND (s.name IS NULL OR s.name <> 'Завершена')`);
    if (activeTasks.recordset.length) {
      return res.status(400).json({ message: 'Есть активные задачи, архивирование запрещено' });
    }
    await pool.request()
      .input('project_id', sql.Int, parseInt(id, 10))
      .query('UPDATE Project SET is_archived = 1 WHERE project_id = @project_id');
    res.json({ archived: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Ошибка сервера' });
  }
});

module.exports = router;