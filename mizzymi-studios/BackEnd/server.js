// server.js
process.env.NODE_ENV ||= 'production';
try { require('dotenv').config({ path: '.env', override: false }); } catch (_) { }

const http = require('http');
const { Server } = require('socket.io');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const mongoose = require('mongoose');
const rateLimit = require('express-rate-limit');
const jwt = require('jsonwebtoken');

const app = express();

// --- config Express idéntica a la tuya ---
app.set('trust proxy', 1);
app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(compression());
app.use(cors({
  origin: [
    'https://backendrecipes.reimii.com',
    'http://localhost:5173',
    'https://recipes.reimii.com'
  ],
  credentials: true,
}));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
const apiLimiter = rateLimit({ windowMs: 60 * 1000, max: 300 });
app.use('/api', apiLimiter);
app.use('/uploads', express.static('uploads', {
  etag: true, lastModified: true, maxAge: '7d', immutable: true,
}));

// --- Mongo idéntico a tuyo ---
const { MONGO_URI, JWT_SECRET } = process.env;
if (!MONGO_URI) { console.error('❌ MONGO_URI no definido'); process.exit(1); }
mongoose.connect(MONGO_URI, { maxPoolSize: 20, minPoolSize: 2, serverSelectionTimeoutMS: 8000, socketTimeoutMS: 45000, retryWrites: true, w: 'majority' })
  .then(() => console.log('✅ MongoDB connected'))
  .catch(err => { console.error('❌ Mongo error', err?.message || err); process.exit(1); });

// --- Rutas ---
app.get('/api/health', (_req, res) => res.json({ ok: true, ts: Date.now() }));
app.use('/api/recipes', require('./routes/recipes'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/tags', require('./routes/tags'));
app.use('/api/users', require('./routes/users'));
app.use('/api/recommendations', require('./routes/recommendations'));
app.use('/api/chats', require('./routes/chats'));

// --- Socket.IO sobre HTTP server ---
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: [
      'https://backendrecipes.reimii.com',
      'http://localhost:5173',
      'https://recipes.reimii.com'
    ],
    credentials: true,
  },
  // path: '/socket.io' // (opcional; por defecto ya es /socket.io)
});

// auth del socket con el mismo JWT del backend
io.use((socket, next) => {
  try {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('No token'));
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    socket.user = { _id: payload.id || payload._id };
    next();
  } catch (e) {
    next(new Error('Auth error'));
  }
});

io.on('connection', (socket) => {
  const userId = String(socket.user._id);
  console.log('socket connected', socket.id, userId);

  // Unirse a una conversación (sala)
  socket.on('conversation:join', (convId) => {
    if (!convId) return;
    socket.join(`conv:${convId}`);
  });

  // Enviar mensaje
  socket.on('message:send', async ({ convId, text }) => {
    try {
      if (!convId || !text || !text.trim()) return;
      const ChatConversation = require('./models/ChatConversation');
      const ChatMessage = require('./models/ChatMessage');

      // Validar que el usuario pertenece a la conversación
      const conv = await ChatConversation.findById(convId).lean();
      if (!conv || !conv.members?.some((m) => String(m) === userId)) return;

      // Guardar mensaje
      const msg = await ChatMessage.create({
        conv: convId,
        from: userId,
        text: text.trim(),
      });

      // Actualizar último mensaje en la conversación
      await ChatConversation.findByIdAndUpdate(convId, {
        $set: { lastMessage: { text: msg.text, at: msg.createdAt, from: userId } },
      });

      // Emitir a los conectados en esa conversación
      const raw = msg.toObject ? msg.toObject() : msg;
      const payload = { ...raw, conv: String(convId) }; // 👈 conv normalizado
      io.to(`conv:${convId}`).emit('message:new', payload);

      // (Opcional) notificar actualización de la conversación a sus miembros
      for (const m of conv.members) {
        io.to(`user:${m}`).emit('conversation:updated', {
          convId,
          lastMessage: msg.text,
          at: msg.createdAt,
        });
      }
    } catch (e) {
      console.error('message:send error', e);
    }
  });
});

// haz accesible io en rutas (req.app.get('io'))
app.set('io', io);

// --- manejador de errores ---
app.use((err, _req, res, _next) => {
  console.error('Unhandled error:', err);
  res.status(err.status || 500).json({ message: err.message || 'Server error' });
});

// Arranque
const PORT = Number(process.env.PORT || 3000);
server.listen(PORT, () => console.log(`🚀 Server + Socket.IO on port ${PORT}`));
