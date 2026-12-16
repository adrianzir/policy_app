const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const authRoutes = require('./routes/auth.routes');
const policyRoutes = require('./routes/policy.routes');
const clientRoutes = require('./routes/client.routes');

const app = express();

// Middlewares generales
app.use(cors());
app.use(express.json());

// Asegurar que exista la carpeta de archivos cargados (uploads/polizas)
const uploadDir = path.join(__dirname, '../uploads/polizas');
try {
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }
} catch (e) {
  // En entornos con filesystem de solo lectura no es crítico: la carpeta
  // solo se usa si el código llega a guardar archivos físicos.
  console.warn('No se pudo crear la carpeta de uploads:', e.message);
}

// Servir estáticos de archivos de póliza cargados
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Rutas de la API REST
app.use('/api/auth', authRoutes);
app.use('/api/policies', policyRoutes);
app.use('/api/clients', clientRoutes);

// Ruta base informativa
app.get('/', (req, res) => {
  res.json({
    message: "Bienvenido a la API REST de Gestión y Consulta de Pólizas",
    version: "1.0.0",
    endpoints: {
      auth: "/api/auth/*",
      policies: "/api/policies/*",
      clients: "/api/clients/*"
    }
  });
});

// Middleware de manejo de errores globales
app.use((err, req, res, next) => {
  console.error("Error detectado en el servidor:", err.stack);
  res.status(500).json({
    error: "Ocurrió un error interno en el servidor",
    details: err.message
  });
});

module.exports = app;
