import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import mongoSanitize from 'express-mongo-sanitize';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { setupSocket } from './socket/index.js';
import { bootstrapAdmin } from './utils/bootstrapAdmin.js';

import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import matchRoutes from './routes/matchRoutes.js';
import tournamentRoutes from './routes/tournamentRoutes.js';
import groupRoutes from './routes/groupRoutes.js';
import courtRoutes from './routes/courtRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import leaderboardRoutes from './routes/leaderboardRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import searchRoutes from './routes/searchRoutes.js';
import platformRoutes from './routes/platformRoutes.js';

connectDB().then(bootstrapAdmin);

const app = express();
const httpServer = createServer(app);
app.set('trust proxy', 1);

const isAllowedOrigin = (origin) => {
  if (!origin) return true;
  if (env.clientUrls.includes(origin)) return true;
  return env.clientOriginPatterns.some((pattern) => pattern.test(origin));
};

const corsOptions = {
  origin(origin, callback) {
    if (isAllowedOrigin(origin)) {
      callback(null, true);
      return;
    }
    callback(new Error(`CORS blocked origin: ${origin}`));
  },
  credentials: true,
};

const io = new Server(httpServer, {
  cors: {
    origin(origin, callback) {
      if (isAllowedOrigin(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error(`Socket CORS blocked origin: ${origin}`));
    },
    methods: ['GET', 'POST'],
  },
});
setupSocket(io);
app.set('io', io);

app.use(helmet());
app.use(cors(corsOptions));
app.use(morgan(env.nodeEnv === 'development' ? 'dev' : 'combined'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(mongoSanitize());

const isDevelopment = env.nodeEnv === 'development';
const rateLimitWindowMs = parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10);
const apiRateLimitMax = Math.max(parseInt(process.env.RATE_LIMIT_MAX || '5000', 10), 1000);
const authRateLimitMax = parseInt(process.env.AUTH_RATE_LIMIT_MAX || '40', 10);

const apiLimiter = rateLimit({
  windowMs: rateLimitWindowMs,
  max: apiRateLimitMax,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => isDevelopment || ['GET', 'HEAD', 'OPTIONS'].includes(req.method),
  message: { success: false, message: 'Too many requests. Please wait a moment and try again.' },
});
const authLimiter = rateLimit({
  windowMs: parseInt(process.env.AUTH_RATE_LIMIT_WINDOW_MS || '900000', 10),
  max: authRateLimitMax,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => isDevelopment,
  message: { success: false, message: 'Too many login attempts. Please try again later.' },
});
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/auth/signup', authLimiter);
app.use('/api/auth/forgot-password', authLimiter);
app.use('/api', apiLimiter);

app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'Shuttle Hyderabad API' }));
app.use('/api', platformRoutes);

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/matches', matchRoutes);
app.use('/api/tournaments', tournamentRoutes);
app.use('/api/groups', groupRoutes);
app.use('/api/communities', groupRoutes);
app.use('/api/courts', courtRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/chats', chatRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/leaderboards', leaderboardRoutes);
app.use('/api/leaderboard', leaderboardRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/search', searchRoutes);

app.use(notFound);
app.use(errorHandler);

httpServer.listen(env.port, () => {
  console.log(`Shuttle Hyderabad API running on port ${env.port}`);
});
