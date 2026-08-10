import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import http from 'http';
import { Server } from 'socket.io';
import path from 'path';
import authRoutes from './routes/auth';
import problemRoutes from './routes/problems';
import applicationRoutes from './routes/applications';
import projectRoutes from './routes/projects';
import evaluationRoutes from './routes/evaluations';
import showcaseRoutes from './routes/showcase';
import botRoutes from './routes/bot';
import gamificationRoutes from './routes/gamification';
import certificateRoutes from './routes/certificates';
import analyticsRoutes from './routes/analytics';
import creditsRoutes from './routes/credits';
import profileRoutes from './routes/profile';
import digilockerRoutes from './routes/digilocker';
import translationRoutes from './routes/translation';
import adminRoutes from './routes/admin';
import schemesRoutes from './routes/schemes';
import csrRoutes from './routes/csr';
import pipelineRoutes from './routes/pipeline';
import inclusionRoutes from './routes/inclusion';
import { prisma } from './lib/prisma';
import { apiLimiter } from './middleware/rateLimiter';
import { errorHandler } from './middleware/errorHandler';

dotenv.config();

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, '../../uploads')));
app.set('io', io);

// Apply general API rate limiter
app.use('/api/', apiLimiter);

app.use('/api/auth', authRoutes);
app.use('/api/problems', problemRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/evaluations', evaluationRoutes);
app.use('/api/showcase', showcaseRoutes);
app.use('/api/bot', botRoutes);
app.use('/api/gamification', gamificationRoutes);
app.use('/api/certificates', certificateRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/credits', creditsRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/digilocker', digilockerRoutes);
app.use('/api/translation', translationRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/schemes', schemesRoutes);
app.use('/api/csr', csrRoutes);
app.use('/api/pipeline', pipelineRoutes);
app.use('/api/inclusion', inclusionRoutes);

// Apply global error handler
app.use(errorHandler);

io.on('connection', (socket) => {
  socket.on('join', (room) => {
    socket.join(room);
  });

  socket.on('chat_message', async (data) => {
    const { projectId, senderId, content } = data;
    // Save to DB
    const msg = await prisma.message.create({
      data: { projectId, senderId, content },
      include: { sender: { select: { email: true, role: true } } }
    });
    // Update activity
    await prisma.project.update({ where: { id: projectId }, data: { lastActivityAt: new Date() } });
    // Broadcast
    io.to(`project_${projectId}`).emit('chat_message', msg);
  });

  socket.on('kanban_update', async (data) => {
    const { projectId, tasks } = data;
    // Update activity
    await prisma.project.update({ where: { id: projectId }, data: { lastActivityAt: new Date() } });
    socket.to(`project_${projectId}`).emit('kanban_update', tasks);
  });
  
  socket.on('milestone_update', async (data) => {
    const { projectId } = data;
    await prisma.project.update({ where: { id: projectId }, data: { lastActivityAt: new Date() } });
    socket.to(`project_${projectId}`).emit('milestone_update', data);
  });
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

server.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
