const express = require('express');
const router = express.Router();
const policyController = require('../controllers/policy.controller');
const logOperation = require('../middleware/logging.middleware');
const { requireAuth, requireStaff } = require('../middleware/auth.middleware');

// Opciones de los desplegables de filtro (tipo de seguro y estado) - solo personal
router.get('/meta/filters', requireStaff, policyController.getFilterOptions);

// Listar pólizas con filtros (texto libre, tipo de seguro, estado) - solo personal
router.get('/', requireStaff, policyController.getAllPolicies);

// Crear una nueva póliza - solo personal (registra en la bitácora tras éxito)
router.post(
  '/',
  requireStaff,
  logOperation('CREACION_POLIZA', (req) => `Creó la póliza N° ${req.body.numero_poliza} (${req.body.tipo_seguro}) del cliente ${req.body.cliente_nombre || req.body.cliente_rut}.`),
  policyController.createPolicy
);

// Obtener póliza por ID - solo personal
router.get('/:id', requireStaff, policyController.getPolicyById);

// Actualizar póliza - solo personal
router.put(
  '/:id',
  requireStaff,
  logOperation('ACTUALIZACION_POLIZA', (req) => `Actualizó póliza ID ${req.params.id} (${req.body.tipo_seguro || 'datos generales'}).`),
  policyController.updatePolicy
);

// Anular póliza - solo personal.
// Registra la fecha de anulación como fecha de término (queda en la columna "Vence").
// Va antes de GET /:id para no competir con las rutas de parámetro.
router.put(
  '/:id/anular',
  requireStaff,
  logOperation('ANULACION_POLIZA', (req) => `Anuló la póliza ID ${req.params.id}.`),
  policyController.anularPolicy
);

// Descargar póliza en PDF (personal: cualquiera; cliente: solo las suyas)
router.get(
  '/:id/download',
  requireAuth,
  logOperation('DESCARGA_PDF', (req) => `Descargó PDF de la póliza ID ${req.params.id}.`),
  policyController.downloadPolicyPdf
);

module.exports = router;
