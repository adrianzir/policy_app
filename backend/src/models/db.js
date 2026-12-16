const { Pool } = require('pg');
require('dotenv').config();

// Configuración del Pool de conexiones de PostgreSQL
const pool = new Pool({
  user: process.env.DB_USER || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'policy_db',
  password: process.env.DB_PASSWORD || '1234',
  port: parseInt(process.env.DB_PORT || '5432'),
  // En la nube (Render/Neon/Supabase) se requiere SSL: DB_SSL=true
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
});

pool.on('connect', () => {
  console.log('Conectado a la base de datos PostgreSQL exitosamente.');
});

pool.on('error', (err) => {
  console.error('Error inesperado en el cliente del Pool de base de datos:', err);
});

module.exports = {
  query: (text, params) => pool.query(text, params),
  pool
};
