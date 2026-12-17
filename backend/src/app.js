const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const authRoutes = require('./routes/auth.routes');
const policyRoutes = require('./routes/policy.routes');
const clientRoutes = require('./routes/client.routes');

const app = express();

// ---------------------------------------------------------------------------
// CORS: solo la app desplegada en Vercel puede llamar a esta API.
// Sin esto, cualquier sitio web podía hacer peticiones con las credenciales
// del navegador de un usuario. Los orígenes se pueden ampliar desde Render
// con la variable de entorno CORS_ORIGINS (separada por comas).
// ---------------------------------------------------------------------------
const ORIGENES_PERMITIDOS = (
  process.env.CORS_ORIGINS || 'https://policy-app-two.vercel.app,http://localhost:5173,http://localhost:4173'
)
  .split(',')
  .map((origen) => origen.trim())
  .filter(Boolean);

const esOrigenPermitido = (origen) => {
  // Sin cabecera Origin: curl, Postman, peticiones del propio servidor.
  if (!origen) return true;
  return ORIGENES_PERMITIDOS.includes(origen);
};

app.use(
  cors({
    origin: (origen, callback) => {
      // cb(null, false) omite las cabeceras CORS: el navegador bloquea la
      // respuesta. No se lanza error para no convertirlo en un 500 del servidor.
      callback(null, esOrigenPermitido(origen));
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-user-id'],
    maxAge: 600
  })
);

app.use(express.json({ limit: '100kb' }));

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
