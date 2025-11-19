import express from 'express';
import http from 'http';
import net from 'net';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';

import { connectDB } from './config/database';
import { initializeFirebase } from './config/firebase';
import { initializeSocket } from './sockets/socketHandlers';

import authRoutes from './routes/authRoutes';
import userRoutes from './routes/userRoutes';
import chatRoutes from './routes/chatRoutes';
import { setIOInstance } from './controllers/chatController';

dotenv.config();

const app = express();
const server = http.createServer(app);

// Initialize Socket.IO
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/chat', chatRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Initialize Socket.IO handlers
initializeSocket(io);
setIOInstance(io);

const preferredPort = Number(process.env.PORT) || 5000;

const isPortFree = (port: number): Promise<boolean> => {
  return new Promise((resolve, reject) => {
    const tester = net
      .createServer()
      .once('error', (err: NodeJS.ErrnoException) => {
        if (err.code === 'EADDRINUSE') {
          resolve(false);
        } else {
          reject(err);
        }
      })
      .once('listening', () => {
        tester.close(() => resolve(true));
      })
      .listen(port, '0.0.0.0');
  });
};

const findAvailablePort = async (port: number): Promise<number> => {
  let nextPort = port;

  while (!(await isPortFree(nextPort))) {
    console.warn(`⚠️  Port ${nextPort} in use, trying ${nextPort + 1}...`);
    nextPort += 1;
  }

  return nextPort;
};

const startServer = async () => {
  try {
    await connectDB();
    initializeFirebase();

    const port = await findAvailablePort(preferredPort);

    server.listen(port, () => {
      if (port !== preferredPort) {
        console.info(`🚀 Server running on fallback port ${port}`);
      } else {
        console.info(`🚀 Server running on port ${port}`);
      }
      console.info('📡 Socket.IO server initialized');
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();

export { io };

