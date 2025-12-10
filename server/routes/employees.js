const express = require('express');
const bcrypt = require('bcryptjs');
const { body, validationResult } = require('express-validator');
const { getPool, sql } = require('../config/database');
const { authenticate, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// Список сотрудников с поиском и фильтрацией
router.get('/', authenticate, authorizeRoles('Руководитель', 'PM'), async (req, res) => {
  try {
    const pool = await getPool();
    const { q, active } = req.query;
    let query = 'SELECT * FROM Employee';
    const conditions = [];
    const request = pool.request();
    if (typeof active !== 'undefined') {
      conditions.push('active = @active');
      request.input('active', sql.Bit, active === '1' || active === 'true');
    }
    if (q) {
      conditions.push('(fio LIKE @q OR email LIKE @q)');
      request.input('q', sql.VarChar(100), `%${q}%`);
    }
    if (conditions.length) {
      query += ' WHERE ' + conditions.join(' AND ');
    }
    query += ' ORDER BY fio';
    const result = await request.query(query);
    res.json(result.recordset);
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Ошибка сервера' });
  }
});

// Добавление сотрудника
router.post('/',
  authenticate,
  authorizeRoles('Руководитель', 'PM'),
  body('fio').isLength({ min: 3 }),
  body('email').isEmail(),
  body('phone').matches(/^\d{11}$/),
  body('password').isLength({ min: 6 }),
  body('role').optional().isString(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    const { fio, email, phone, password, role = 'Исполнитель', active = true } = req.body;
    try {
      const pool = await getPool();
      const nextIdRes = await pool.request().query('SELECT ISNULL(MAX(employee_id),0)+1 AS nextId FROM Employee');
      const employee_id = nextIdRes.recordset[0].nextId;
      const password_hash = await bcrypt.hash(password, 10);
      const now = new Date();
      await pool.request()
        .input('employee_id', sql.Int, employee_id)
        .input('fio', sql.VarChar(100), fio)
        .input('email', sql.VarChar(100), email)
        .input('phone', sql.VarChar(11), phone)
        .input('hire_date', sql.DateTime, now)
        .input('active', sql.Bit, active)
        .input('role', sql.VarChar(50), role)
        .input('password_hash', sql.VarChar(255), password_hash)
        .query(`INSERT INTO Employee (employee_id, fio, email, phone, hire_date, active, role, password_hash)
                VALUES (@employee_id, @fio, @email, @phone, @hire_date, @active, @role, @password_hash)`);
      res.status(201).json({ employee_id });
    } catch (e) {
      console.error(e);
      res.status(500).json({ message: 'Ошибка сервера' });
    }
  }
);

// Редактирование сотрудника
router.put('/:id', authenticate, authorizeRoles('Руководитель', 'PM'), async (req, res) => {
  const { id } = req.params;
  const { fio, email, phone, role, active } = req.body;
  try {
    const pool = await getPool();
    const request = pool.request()
      .input('employee_id', sql.Int, parseInt(id, 10))
      .input('fio', sql.VarChar(100), fio)
      .input('email', sql.VarChar(100), email)
      .input('phone', sql.VarChar(11), phone)
      .input('role', sql.VarChar(50), role)
      .input('active', sql.Bit, active);
    await request.query(`UPDATE Employee SET fio=@fio, email=@email, phone=@phone, role=@role, active=@active WHERE employee_id=@employee_id`);
    res.json({ updated: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Ошибка сервера' });
  }
});

// Деактивация
router.patch('/:id/deactivate', authenticate, authorizeRoles('Руководитель', 'PM'), async (req, res) => {
  const { id } = req.params;
  try {
    const pool = await getPool();
    await pool.request()
      .input('employee_id', sql.Int, parseInt(id, 10))
      .query('UPDATE Employee SET active = 0 WHERE employee_id = @employee_id');
    res.json({ deactivated: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Ошибка сервера' });
  }
});

module.exports = router;