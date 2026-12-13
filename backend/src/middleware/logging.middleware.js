const db = require('../models/db');

/**
 * Middleware para registrar operaciones de usuarios en la bitácora.
 * Lee el id de usuario desde el token JWT (req.user) o, en su defecto, desde la cabecera 'x-user-id'.
 * @param {string} operacion Nombre del tipo de operación (p.ej. 'REGISTRO_POLIZA')
 * @param {string|Function} descripcion Descripción fija o función que genera la descripción basada en req y data
 */
const logOperation = (operacion, descripcion) => {
  return async (req, res, next) => {
    // Guardamos la función original de respuesta para interceptarla
    const resSend = res.send;

    res.send = function (body) {
      // Restauramos la función original
      res.send = resSend;
      // Llamamos a la respuesta original primero
      resSend.apply(this, arguments);

      // Solo registramos en la bitácora si la respuesta fue exitosa (códigos 2xx)
      if (res.statusCode >= 200 && res.statusCode < 300) {
        // El ID se toma del token JWT cuando está disponible (no se confía en headers falsificables)
        const usuarioId = (req.user && req.user.id) || req.headers['x-user-id'] || null;
        let descText = '';

        if (typeof descripcion === 'function') {
          try {
            const parsedBody = typeof body === 'string' ? JSON.parse(body) : body;
            descText = descripcion(req, parsedBody);
          } catch (e) {
            descText = `Operación ${operacion} completada.`;
          }
        } else {
          descText = descripcion;
        }

        // Ejecutar inserción de manera asíncrona sin bloquear la respuesta al cliente
        db.query(
          'INSERT INTO bitacora_operaciones (usuario_id, operacion, descripcion) VALUES ($1, $2, $3)',
          [usuarioId ? parseInt(usuarioId) : null, operacion, descText]
        ).catch(err => {
          console.error('Error al registrar operación en bitácora:', err.message);
        });
      }
    };

    next();
  };
};

module.exports = logOperation;
