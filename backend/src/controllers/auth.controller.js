const bcrypt = require('bcryptjs');
const db = require('../models/db');
const { signToken } = require('../middleware/auth.middleware');

// Verifica una contraseña contra el valor almacenado.
// Soporta migración legado: si la contraseña quedó en texto plano (antes de bcrypt),
// se valida igual y se re-hashea automáticamente la primera vez que el usuario entra.
const verificarPassword = async (passwordAlmacenado, passwordIngresada) => {
  const esHash = /^\$2[aby]\$/.test(passwordAlmacenado || '');

  if (esHash) {
    try {
      return await bcrypt.compare(passwordIngresada, passwordAlmacenado);
    } catch (e) {
      return false;
    }
  }

  // Texto plano (datos de prueba antiguos)
  if (passwordAlmacenado === passwordIngresada) {
    return true;
  }
  return false;
};

const rehashearSiPlano = async (tabla, columna, idColumna, id, password) => {
  const hash = await bcrypt.hash(password, 10);
  await db.query(
    `UPDATE ${tabla} SET ${columna} = $1 WHERE ${idColumna} = $2`,
    [hash, id]
  );
};

// Iniciar sesión de colaborador interno (Postventa / Administración)
exports.login = async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: "Faltan credenciales obligatorias: username y password." });
  }

  try {
    const result = await db.query(
      'SELECT id, username, password, nombre, rol, activo FROM usuarios WHERE username = $1',
      [username]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: "Usuario o contraseña incorrectos." });
    }

    const usuario = result.rows[0];

    const passwordOk = await verificarPassword(usuario.password, password);
    if (!passwordOk) {
      return res.status(401).json({ error: "Usuario o contraseña incorrectos." });
    }

    if (!usuario.activo) {
      return res.status(403).json({ error: "El usuario se encuentra inactivo." });
    }

    // Migración automática de contraseñas antiguas en texto plano
    if (!/^\$2[aby]\$/.test(usuario.password || '')) {
      try {
        await rehashearSiPlano('usuarios', 'password', 'id', usuario.id, password);
      } catch (e) {
        console.error("No se pudo actualizar el hash de la contraseña:", e.message);
      }
    }

    const token = signToken(
      { id: usuario.id, username: usuario.username, rol: usuario.rol },
      '12h'
    );

    res.json({
      message: "Inicio de sesión exitoso",
      token,
      user: {
        id: usuario.id,
        username: usuario.username,
        nombre: usuario.nombre,
        rol: usuario.rol
      }
    });
  } catch (error) {
    console.error("Error en login:", error);
    res.status(500).json({ error: "Error interno al intentar iniciar sesión." });
  }
};

// Obtener historial de la bitácora (solo personal interno autorizado)
exports.getAuditLogs = async (req, res) => {
  try {
    const result = await db.query(`
      SELECT b.id, b.operacion, b.descripcion, b.fecha, u.nombre as usuario_nombre, u.rol as usuario_rol
      FROM bitacora_operaciones b
      LEFT JOIN usuarios u ON b.usuario_id = u.id
      ORDER BY b.fecha DESC
      LIMIT 100
    `);
    res.json(result.rows);
  } catch (error) {
    console.error("Error al obtener la bitácora:", error);
    res.status(500).json({ error: "Error al obtener el historial de operaciones." });
  }
};

// Iniciar sesión del Cliente (Portal de Clientes)
exports.clientLogin = async (req, res) => {
  const { rut, contraseña, password } = req.body;
  const passwordIngresada = contraseña || password;

  if (!rut || !passwordIngresada) {
    return res.status(400).json({ error: "Faltan credenciales obligatorias: rut y contraseña." });
  }

  try {
    const result = await db.query(
      'SELECT rut, nombre, email, telefono, contraseña FROM clientes WHERE rut = $1',
      [rut.trim()]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: "RUT o contraseña incorrectos." });
    }

    const cliente = result.rows[0];

    const passwordOk = await verificarPassword(cliente.contraseña, passwordIngresada);
    if (!passwordOk) {
      return res.status(401).json({ error: "RUT o contraseña incorrectos." });
    }

    // Migración automática de contraseñas antiguas en texto plano
    if (!/^\$2[aby]\$/.test(cliente.contraseña || '')) {
      try {
        await rehashearSiPlano('clientes', '"contraseña"', 'rut', cliente.rut, passwordIngresada);
      } catch (e) {
        console.error("No se pudo actualizar el hash de la contraseña del cliente:", e.message);
      }
    }

    // El token del cliente porta su RUT: el backend filtra sus pólizas del lado servidor
    const token = signToken(
      { rut: cliente.rut, rol: 'Cliente' },
      '30d'
    );

    res.json({
      message: "Inicio de sesión de cliente exitoso",
      token,
      client: {
        rut: cliente.rut,
        nombre: cliente.nombre,
        email: cliente.email,
        telefono: cliente.telefono,
        rol: 'Cliente'
      }
    });
  } catch (error) {
    console.error("Error en login de cliente:", error);
    res.status(500).json({ error: "Error interno al intentar iniciar sesión como cliente." });
  }
};
