const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';

if (!process.env.JWT_SECRET) {
  console.warn(
    '[AVISO] JWT_SECRET no está definido en .env. Se usa un secreto de desarrollo: define tu propio secreto en producción.'
  );
}

// Genera un token firmado para el usuario autenticado
const signToken = (payload, expiresIn = '12h') =>
  jwt.sign(payload, JWT_SECRET, { expiresIn });

// Middleware: exige un token JWT válido en el header Authorization: Bearer <token>
const requireAuth = (req, res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'Autenticación requerida. Inicie sesión nuevamente.' });
  }

  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch (err) {
    const expired = err.name === 'TokenExpiredError';
    return res.status(401).json({
      error: expired
        ? 'La sesión expiró. Inicie sesión nuevamente.'
        : 'Token inválido. Inicie sesión nuevamente.'
    });
  }
};

// Middleware: solo personal interno (cualquier rol que no sea Cliente)
// Valida el token internamente para que no dependa del orden de los middlewares
const requireStaff = (req, res, next) => {
  requireAuth(req, res, () => {
    if (req.user.rol === 'Cliente') {
      return res.status(403).json({ error: 'Acceso restringido al personal interno.' });
    }
    next();
  });
};

// Middleware: solo clientes autenticados (el token debe portar su RUT)
// Valida el token internamente para que no dependa del orden de los middlewares
const requireClient = (req, res, next) => {
  requireAuth(req, res, () => {
    if (req.user.rol !== 'Cliente' || !req.user.rut) {
      return res.status(403).json({ error: 'Acceso restringido a clientes.' });
    }
    next();
  });
};

module.exports = { JWT_SECRET, signToken, requireAuth, requireStaff, requireClient };
