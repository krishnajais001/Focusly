import express from 'express';
import cors from 'cors';
import { sendResponse } from './utils/apiResponse.js';
import taskRoutes from './routes/taskRoutes.js';
import authRoutes from './routes/authRoutes.js';

const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_URL || ['http://localhost:5173', 'http://localhost:5174'],
    credentials: true,
  })
);
app.use(express.json());

app.get('/health', (req, res) => {
  return sendResponse(res, 200, 'Server is healthy', { status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api/tasks', taskRoutes);

export default app;
