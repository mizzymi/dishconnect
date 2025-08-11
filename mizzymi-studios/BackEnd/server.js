// server.js
process.env.NODE_ENV ||= 'production';

// Carga .env una sola vez, sin logs ruidosos
try {
  require('dotenv').config({ path: '.env', override: false });
} catch (_) {}

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const mongoose = require('mongoose');
const rateLimit = require('express-rate-limit');

const app = express();

// Confía en proxy si usas Nginx/Cloudflare
app.set('trust proxy', 1);

// Seguridad + compresión
app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(compression());

// CORS: ajusta a tus dominios
app.use(cors({
  origin: [
    'https://backendrecipes.reimii.com',
    'http://localhost:5173',
    'https://recipes.reimii.com'
  ],
  credentials: true,
}));

// Body parsers
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// Rate limit básico (ajusta rutas sensibles)
const apiLimiter = rateLimit({ windowMs: 60 * 1000, max: 300 }); // 300 req/min
app.use('/api', apiLimiter);

// Static
app.use('/uploads', express.static('uploads', {
  etag: true,
  lastModified: true,
  maxAge: '7d',
  immutable: true,
}));

// Conexión Mongo (driver 6+ no necesita useNewUrlParser/unifiedTopology)
const { MONGO_URI } = process.env;
if (!MONGO_URI) {
  console.error('❌ MONGO_URI no definido');
  process.exit(1);
}

mongoose.connect(MONGO_URI, {
  maxPoolSize: 20,
  minPoolSize: 2,
  serverSelectionTimeoutMS: 8000,
  socketTimeoutMS: 45000,
  retryWrites: true,
  w: 'majority',
}).then(() => {
  console.log('✅ MongoDB connected');
}).catch(err => {
  console.error('❌ Mongo error', err?.message || err);
  process.exit(1);
});

// Rutas
app.get('/api/health', (_req,res)=>res.json({ ok:true, ts:Date.now() }));
app.use('/api/recipes', require('./routes/recipes'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/tags', require('./routes/tags'));
app.use('/api/users', require('./routes/users'));
app.use('/api/recommendations', require('./routes/recommendations'))

// Manejador de errores (último)
app.use((err, _req, res, _next) => {
  console.error('Unhandled error:', err);
  res.status(err.status || 500).json({ message: err.message || 'Server error' });
});

// Arranque
const PORT = Number(process.env.PORT || 3000);
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
