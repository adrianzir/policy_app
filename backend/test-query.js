const db = require('./src/models/db');

async function checkSchema() {
  console.log("Inspeccionando columnas de la tabla polizas...");
  try {
    const queryText = `
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'polizas'
    `;
    const result = await db.query(queryText);
    console.log("Columnas en la BD actual:", result.rows);
  } catch (error) {
    console.error("Error al inspeccionar columnas:", error);
  } finally {
    await db.pool.end();
  }
}

checkSchema();
