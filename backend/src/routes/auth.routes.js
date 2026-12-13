const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const logOperation = require('../middleware/logging.middleware');
const { requireStaff } = require('../middleware/auth.middleware');

// Ruta de Login (pública; registra automáticamente en la bitácora tras éxito)
router.post(
  '/login',
  logOperation('LOGIN', (req) => `El usuario '${req.body.username}' inició sesión exitosamente.`),
  authController.login
);

// Ruta para obtener la bitácora de auditoría - solo personal interno
router.get('/logs', requireStaff, authController.getAuditLogs);

module.exports = router;
