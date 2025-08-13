// middleware/auth.js
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const dotenv = require('dotenv');
dotenv.config();

function extractBearer(req) {
  const h = req.headers.authorization || req.get('authorization') || '';
  const m = /^Bearer\s+(.+)$/i.exec(h);
  return m ? m[1] : null;
}

exports.protect = async (req, res, next) => {
  try {
    // 1) Extraer token de Authorization o cookie
    let token = extractBearer(req) || (req.cookies && req.cookies.token);
    if (!token) {
      return res.status(401).json({ message: 'Not authorized, no token' });
    }

    // 2) Verificar JWT
    const decoded = jwt.verify(token, process.env.JWT_SECRET /*, { clockTolerance: 5 }*/);

    // 3) Normalizar id del payload (id | _id | userId | sub)
    const userId = decoded.id || decoded._id || decoded.userId || decoded.sub;
    if (!userId) {
      return res.status(401).json({ message: 'Not authorized, invalid payload' });
    }

    // 4) Cargar usuario
    const user = await User.findById(userId).select('_id username email');
    if (!user) {
      return res.status(401).json({ message: 'Not authorized, user not found' });
    }

    // 5) Adjuntar a la request
    req.user = user;
    req.auth = decoded; // útil si luego quieres roles/claims
    return next();

  } catch (error) {
    if (error && error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Not authorized, token expired' });
    }
    return res.status(401).json({ message: 'Not authorized, token invalid' });
  }
};

// ✅ Alias para que rutas que esperen `requireAuth` funcionen
exports.requireAuth = exports.protect;
