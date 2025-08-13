// server.js
process.env.NODE_ENV ||= 'production';
try { require('dotenv').config({ path: '.env', override: false }); } catch (_) { }
const User = require('./models/User');
const userNameCache = new Map(); // id -> { name, ts }
const USERNAME_TTL_MS = 10 * 60 * 1000;

async function getUsername(userId) {
  const key = String(userId);
  const cached = userNameCache.get(key);
  if (cached && (Date.now() - cached.ts) < USERNAME_TTL_MS) return cached.name;
  const u = await User.findById(key).select('username').lean();
  const name = u?.username || 'Usuario';
  userNameCache.set(key, { name, ts: Date.now() });
  return name;
}
const http = require('http');
const { Server } = require('socket.io');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const mongoose = require('mongoose');
const rateLimit = require('express-rate-limit');
const jwt = require('jsonwebtoken');

// Modelos y libs de chat/push
const ChatConversation = require('./models/ChatConversation');
const ChatMessage = require('./models/ChatMessage');
const { sendPushToUser } = require('./lib/sendPush');

const app = express();

/* =========================
 *  Seguridad / Compresión
 * ========================= */
app.set('trust proxy', 1);
app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(compression());

/* =========================
 *  CORS (con preflight)
 * ========================= */
const ALLOWED_ORIGINS = new Set([
  'https://recipes.reimii.com',
  'http://localhost:5173',
  'https://backendrecipes.reimii.com', // opcional si haces peticiones internas desde este host
]);

const corsOptions = {
  origin(origin, cb) {
    // Permite health checks/cURL sin header Origin
    if (!origin) return cb(null, true);
    if (ALLOWED_ORIGINS.has(origin)) return cb(null, true);
    return cb(new Error('Not allowed by CORS: ' + origin));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Authorization', 'Content-Type'],
  optionsSuccessStatus: 204,
};

app.use(cors(corsOptions));


/* =========================
 *  Body parsers
 * ========================= */
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

/* =========================
 *  Rate limit (no OPTIONS)
 * ========================= */
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 300,
  skip: (req) => req.method === 'OPTIONS',
});
app.use('/api', apiLimiter);

/* =========================
 *  Archivos estáticos
 * ========================= */
app.use('/uploads', express.static('uploads', {
  etag: true, lastModified: true, maxAge: '7d', immutable: true,
}));

/* =========================
 *  MongoDB
 * ========================= */
const { MONGO_URI } = process.env;
if (!MONGO_URI) { console.error('❌ MONGO_URI no definido'); process.exit(1); }
mongoose.connect(MONGO_URI, {
  maxPoolSize: 20,
  minPoolSize: 2,
  serverSelectionTimeoutMS: 8000,
  socketTimeoutMS: 45000,
  retryWrites: true,
  w: 'majority'
}).then(() => console.log('✅ MongoDB connected'))
  .catch(err => { console.error('❌ Mongo error', err?.message || err); process.exit(1); });

/* =========================
 *  Rutas REST
 * ========================= */
app.get('/api/health', (_req, res) => res.json({ ok: true, ts: Date.now() }));
app.use('/api/recipes', require('./routes/recipes'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/tags', require('./routes/tags'));
app.use('/api/users', require('./routes/users'));
app.use('/api/recommendations', require('./routes/recommendations'));
app.use('/api/chats', require('./routes/chats'));
app.use('/api/push', require('./routes/push'));


/* =========================
 *  Socket.IO
 * ========================= */
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin(origin, cb) {
      if (!origin || ALLOWED_ORIGINS.has(origin)) return cb(null, true);
      return cb(new Error('Not allowed by CORS (socket): ' + origin));
    },
    credentials: true,
  },
  path: '/socket.io'
});

// Auth por JWT en handshake
io.use((socket, next) => {
  try {
    let token = socket.handshake.auth?.token || '';
    if (token.startsWith('Bearer ')) token = token.slice(7);
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const uid = payload.id || payload._id || payload.userId || payload.sub;
    socket.user = { _id: uid, username: payload.username || (payload.user && payload.user.username) };
    return next();
  } catch { return next(new Error('Auth error')); }
});

/* =========================
 *  Presencia por usuario
 * ========================= */
// presencia: userId -> Set(convIds)
const presence = new Map();

io.on('connection', async (socket) => {
  if (!socket.user.username) {
    socket.user.username = await getUsername(socket.user._id);
  }
  const userIdStr = String(socket.user._id);
  console.log('🔌 socket connected', socket.id, userIdStr);

  // Sala del usuario para notificaciones generales
  socket.join(`user:${userIdStr}`);

  // --- Presencia / salas ---
  socket.on('presence:enter', (convId) => {
    if (!convId) return;
    socket.join(`conv:${convId}`);
    const set = presence.get(userIdStr) || new Set();
    set.add(String(convId));
    presence.set(userIdStr, set);
  });

  socket.on('presence:leave', (convId) => {
    if (!convId) return;
    socket.leave(`conv:${convId}`);
    const set = presence.get(userIdStr);
    if (set) {
      set.delete(String(convId));
      if (set.size === 0) presence.delete(userIdStr);
    }
  });

  socket.on('disconnect', () => {
    presence.delete(userIdStr);
    console.log('🔌 socket disconnected', socket.id, userIdStr);
  });

  // Compat con tu ChatProvider
  socket.on('conversation:join', (convId) => {
    if (!convId) return;
    socket.join(`conv:${convId}`);
    const set = presence.get(userIdStr) || new Set();
    set.add(String(convId));
    presence.set(userIdStr, set);
  });

  /* =========================
   *  Mensajería
   * ========================= */
  socket.on('message:send', async ({ convId, text }) => {
    const senderId = userIdStr;

    if (!convId || !text || !String(text).trim()) {
      return socket.emit('error:message', { convId, message: 'Mensaje vacío o convId inválido' });
    }

    try {
      const conv = await ChatConversation.findById(convId);
      if (!conv) {
        return socket.emit('error:message', { convId, message: 'Conversación no encontrada' });
      }
      const isMember = conv.members.some(m => String(m) === senderId);
      if (!isMember) {
        return socket.emit('error:message', { convId, message: 'No perteneces a esta conversación' });
      }

      // 1) Persistir mensaje
      const msg = await ChatMessage.create({
        conv: conv._id,
        from: senderId,
        text: String(text).trim()
      });

      // 2) Actualizar lastMessage
      conv.lastMessage = { text: msg.text, at: msg.createdAt, from: senderId };
      await conv.save();

      // 3) Emitir a sala de la conversación
      const payload = {
        _id: String(msg._id),
        conv: String(conv._id),
        from: senderId,
        text: msg.text,
        createdAt: msg.createdAt
      };
      io.to(`conv:${convId}`).emit('message:new', payload);

      // 4) Actualizar lista de conversaciones de cada miembro
      for (const m of conv.members) {
        io.to(`user:${String(m)}`).emit('conversation:updated', {
          convId: String(conv._id),
          lastMessage: { text: msg.text, at: msg.createdAt, from: senderId }
        });
      }

      // 5) Push a quienes no están viendo la sala
      const convRoom = io.sockets.adapter.rooms.get(`conv:${convId}`);
      const viewerSocketIds = convRoom ? [...convRoom] : [];
      const viewingUserIds = new Set(
        viewerSocketIds
          .map(sid => io.sockets.sockets.get(sid)?.user?._id)
          .filter(Boolean)
          .map(x => String(x))
      );

      const others = conv.members.map(x => String(x)).filter(x => x !== senderId);
      for (const otherId of others) {
        const otherIsViewing = viewingUserIds.has(otherId);
        if (!otherIsViewing) {
          const senderName = socket.user.username || await getUsername(senderId) || 'Contacto';
          await sendPushToUser(otherId, {
            title: `Nuevo mensaje de ${senderName}`,
            body: msg.text.length > 120 ? msg.text.slice(0, 117) + '…' : msg.text,
            url: `/chat/${convId}`,
            icon: '/icono.png',
            tag: `chat:${convId}`
          });
        }
      }
    } catch (err) {
      console.error('message:send error', err);
      socket.emit('error:message', { convId, message: 'No se pudo enviar el mensaje' });
    }
  });

  // Marcar leídos → limpiar badges en otras pestañas del mismo user
  socket.on('conversation:read', ({ convId }) => {
    if (!convId) return;
    io.to(`user:${userIdStr}`).emit('conversation:read', { convId: String(convId) });
  });
});

// Exponer io para rutas REST (likes, comentarios, etc.)
app.set('io', io);

/* =========================
 *  Handler de errores
 * ========================= */
app.use((err, _req, res, _next) => {
  console.error('Unhandled error:', err);
  res.status(err.status || 500).json({ message: err.message || 'Server error' });
});

/* =========================
 *  Arranque
 * ========================= */
const PORT = Number(process.env.PORT || 3000);
server.listen(PORT, () => console.log(`🚀 Server + Socket.IO on port ${PORT}`));
