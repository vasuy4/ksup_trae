const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { getPool, sql } = require('../config/database');
const { body, validationResult } = require('express-validator');

const router = express.Router();

router.post('/login',
  body('email').isEmail().withMessage('Некорректный email'),
  body('password').isLength({ min: 6 }).withMessage('Пароль не менее 6 символов'),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    const { email, password } = req.body;
    try {
      const pool = await getPool();
      const result = await pool.request()
        .input('email', sql.VarChar(100), email)
        .query('SELECT TOP 1 * FROM Employee WHERE email = @email AND active = 1');
      const user = result.recordset[0];
      if (!user) return res.status(401).json({ message: 'Пользователь не найден или деактивирован' });

      const isMatch = await bcrypt.compare(password, user.password_hash);
      if (!isMatch) return res.status(401).json({ message: 'Неверный пароль' });

      const token = jwt.sign(
        { employee_id: user.employee_id, role: user.role, fio: user.fio, email: user.email },
        process.env.JWT_SECRET || 'secret',
        { expiresIn: '8h' }
      );
      res.json({ token, role: user.role, fio: user.fio, email: user.email });
    } catch (e) {
      console.error(e);
      res.status(500).json({ message: 'Ошибка сервера' });
    }
  }
);

module.exports = router;