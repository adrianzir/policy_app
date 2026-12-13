const express = require('express');
const router = express.Router();
const clientController = require('../controllers/client.controller');
const authController = require('../controllers/auth.controller');
const logOperation = require('../middleware/logging.middleware');
const { requireAuth, requireClient } = require('../middleware/auth.middleware');

// Login del cliente (público)
router.post('/login', authController.clientLogin);

// Pólizas del cliente autenticado: el RUT se toma del token, nunca de la URL.
// Filtrado 100% en el servidor (nunca se envía el listado completo al navegador).
router.get(
  '/policies',
  requireAuth,
  requireClient,
  logOperation('CONSULTA_POLIZAS_CLIENTE', (req) => `Cliente ${req.user.rut} consultó sus pólizas.`),
  clientController.getMyPolicies
);

module.exports = router;
