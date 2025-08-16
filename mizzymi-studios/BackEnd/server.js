// server.js (CommonJS)
process.env.NODE_ENV ||= 'production';
try { require('dotenv').config({ path: '.env', override: false }); } catch (_) {}

const http = require('http');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const mongoose = require('mongoose');
const rateLimit = require('express-rate-limit');
const jwt = require('jsonwebtoken');
const { Server } = require('socket.io');

// Modelos
const User = require('./models/User');
const ChatConversation = require('./models/ChatConversation');
const ChatMessage = require('./models/ChatMessage');

// Push (CJS estático)
const { sendPushToUser } = require('./lib/sendPush');

const app = express();

// ---------- Express ----------
app.set('trust proxy', 1);
app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(compression());

// CORS
const ALLOWED_ORIGINS = new Set([
  'https://backendrecipes.reimii.com',
  'http://localhost:5173',
  'https://recipes.reimii.com'
]);

app.use(cors({
  origin(origin, cb) {
    if (!origin) return cb(null, true);              // permite cURL/health-checks sin Origin
    if (ALLOWED_ORIGINS.has(origin)) return cb(null, true);
    return cb(new Error('Not allowed by CORS: ' + origin));
  },
  credentials: true,
}));

// Parsers
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// Rate limit (no limita OPTIONS)
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 300,
  skip: (req) => req.method === 'OPTIONS',
});
app.use('/api', apiLimiter);

// estáticos
app.use('/uploads', express.static('uploads', {
  etag: true, lastModified: true, maxAge: '7d', immutable: true,
}));

// ---------- Mongo ----------
const { MONGO_URI, JWT_SECRET } = process.env;
if (!MONGO_URI) { console.error('❌ MONGO_URI no definido'); process.exit(1); }
if (!JWT_SECRET) { console.error('❌ JWT_SECRET no definido'); process.exit(1); }

mongoose.connect(MONGO_URI, {
  maxPoolSize: 20,
  minPoolSize: 2,
  serverSelectionTimeoutMS: 8000,
  socketTimeoutMS: 45000,
  retryWrites: true,
  w: 'majority'
}).then(() => console.log('✅ MongoDB connected'))
  .catch(err => { console.error('❌ Mongo error', err?.message || err); process.exit(1); });

// ---------- Rutas REST ----------
app.get('/api/health', (_req, res) => res.json({ ok: true, ts: Date.now() }));
app.use('/api/recipes', require('./routes/recipes'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/tags', require('./routes/tags'));
app.use('/api/users', require('./routes/users'));
app.use('/api/recommendations', require('./routes/recommendations'));
app.use('/api/chats', require('./routes/chats'));
app.use('/api/push', require('./routes/push')); // claves y suscripción push

// ---------- Socket.IO ----------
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

// JWT del socket (misma secret que REST)
io.use((socket, next) => {
  try {
    let token = socket.handshake.auth?.token || socket.handshake.query?.token;
    if (!token) return next(new Error('No token'));
    if (typeof token === 'string' && token.startsWith('Bearer ')) token = token.slice(7);
    const payload = jwt.verify(token, JWT_SECRET);
    socket.user = { _id: String(payload.id || payload._id || payload.userId || payload.sub || '') };
    if (!socket.user._id) return next(new Error('Invalid token payload'));
    next();
  } catch (e) {
    next(new Error('Auth error'));
  }
});

// presencia simple
const presence = new Map(); // userId -> Set(convIds)
const toStr = (v) => String(v || '');

// ---------- Eventos ----------
io.on('connection', (socket) => {
  const userIdStr = String(socket.user._id);

  // cachea username (en socket.data)
  (async () => {
    try {
      const me = await User.findById(userIdStr).select('username').lean();
      socket.data = socket.data || {};
      socket.data.username = me?.username || 'Usuario';
    } catch {
      socket.data = socket.data || {};
      socket.data.username = 'Usuario';
    }
  })();

  console.log('🔌 socket connected', socket.id, userIdStr);
  socket.join(`user:${userIdStr}`);

  socket.on('conversation:join', (convId) => {
    if (!convId) return;
    socket.join(`conv:${convId}`);
    const set = presence.get(userIdStr) || new Set();
    set.add(toStr(convId));
    presence.set(userIdStr, set);
  });

  socket.on('presence:enter', (convId) => {
    if (!convId) return;
    socket.join(`conv:${convId}`);
    const set = presence.get(userIdStr) || new Set();
    set.add(toStr(convId));
    presence.set(userIdStr, set);
  });

  socket.on('presence:leave', (convId) => {
    if (!convId) return;
    socket.leave(`conv:${convId}`);
    const set = presence.get(userIdStr);
    if (set) {
      set.delete(toStr(convId));
      if (set.size === 0) presence.delete(userIdStr);
    }
  });

  socket.on('disconnect', () => {
    presence.delete(userIdStr);
  });

  // ---- Mensajería ----
  socket.on('message:send', async ({ convId, text }) => {
    const senderId = String(socket.user._id);
    if (!convId || !text || !String(text).trim()) {
      return socket.emit('error:message', { convId, message: 'Mensaje vacío o convId inválido' });
    }

    try {
      const conv = await ChatConversation.findById(convId);
      if (!conv) {
        return socket.emit('error:message', { convId, message: 'Conversación no encontrada' });
      }
      const isMember = conv.members.some(m => toStr(m) === senderId);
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

      // 3) Emitir a la sala
      const payloadMsg = {
        _id: toStr(msg._id),
        conv: toStr(conv._id),
        from: senderId,
        text: msg.text,
        createdAt: msg.createdAt
      };
      io.to(`conv:${convId}`).emit('message:new', payloadMsg);

      // 4) Actualizar lista de conversaciones
      for (const m of conv.members) {
        io.to(`user:${toStr(m)}`).emit('conversation:updated', {
          convId: toStr(conv._id),
          lastMessage: { text: msg.text, at: msg.createdAt, from: senderId }
        });
      }

      // 5) PUSH a otros miembros (URL e icono absolutos)
      const others = conv.members.map(x => String(x)).filter(x => x !== senderId);

      // nombre del emisor (cacheado; fallback BD)
      let senderName = socket.data?.username;
      if (!senderName) {
        try {
          const me = await User.findById(senderId).select('username').lean();
          senderName = me?.username || 'Usuario';
          socket.data = socket.data || {};
          socket.data.username = senderName;
        } catch { senderName = 'Usuario'; }
      }

      if (others.length) {
        for (const otherId of others) {
          await sendPushToUser(otherId, {
            title: `Nuevo mensaje de ${senderName}`,
            body: msg.text.length > 120 ? msg.text.slice(0, 117) + '…' : msg.text,
            url: `https://recipes.reimii.com/chat/${convId}`, // ABSOLUTA
            icon: 'https://recipes.reimii.com/icono.png',     // ABSOLUTA
            tag: `chat:${convId}`
          });
        }
      }
    } catch (err) {
      console.error('message:send error', err);
      return socket.emit('error:message', { convId, message: 'No se pudo enviar el mensaje' });
    }
  });

  // marcar leídos → refresca badges en otras pestañas
  socket.on('conversation:read', ({ convId }) => {
    if (!convId) return;
    io.to(`user:${userIdStr}`).emit('conversation:read', { convId: toStr(convId) });
  });
});

// expón io si lo necesitas desde rutas REST
app.set('io', io);

// ---------- errores ----------
app.use((err, _req, res, _next) => {
  console.error('Unhandled error:', err);
  res.status(err.status || 500).json({ message: err.message || 'Server error' });
});

// ---------- arranque ----------
const PORT = Number(process.env.PORT || 3000);
server.listen(PORT, () => console.log(`🚀 Server + Socket.IO on port ${PORT}`));
