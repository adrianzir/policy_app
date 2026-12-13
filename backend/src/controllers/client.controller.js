const db = require("../models/db");

// Devuelve las pólizas del cliente autenticado.
// El RUT se toma del token JWT (req.user.rut), nunca del cliente:
// así ningún usuario puede consultar las pólizas de otro.
exports.getMyPolicies = async (req, res) => {
  const { search } = req.query;
  const rut = req.user.rut;

  try {
    let queryText = `
      SELECT p.*, c.nombre as cliente_nombre, c.email as cliente_email, c.telefono as cliente_telefono
      FROM polizas p
      JOIN clientes c ON p.cliente_rut = c.rut
      WHERE p.cliente_rut = $1
    `;
    const queryParams = [rut];

    if (search) {
      queryParams.push(`%${search}%`);
      queryText += `
        AND (
          CAST(p.numero_poliza AS TEXT) ILIKE $2
          OR p.tipo_seguro ILIKE $2
          OR p.estado ILIKE $2
        )
      `;
    }

    queryText += ` ORDER BY p.fecha_creacion DESC`;

    const result = await db.query(queryText, queryParams);
    res.json(result.rows);
  } catch (error) {
    console.error("Error al obtener pólizas del cliente:", error);
    res.status(500).json({ error: "Error al obtener las pólizas del cliente." });
  }
};
