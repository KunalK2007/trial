import { Router, Response } from 'express';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { prisma } from '../lib/prisma';

const router = Router();

// Placeholder for LLM integration
const getAIMentorResponse = async (message: string, context: any) => {
  // In a real app, you would pass `message` and `context` to OpenAI, Gemini, etc.
  // We can pass `context.preferredLanguage` in the system instructions.
  return `This is an AI response generated based on your message: "${message}". ` + 
         `I can see you are asking about project context (Problem: ${context.projectTitle}). ` +
         `[System: Responding in language ${context.preferredLanguage || 'en'}] ` +
         `Please consider reviewing the latest milestones!`;
};

router.post('/chat', authenticateToken, async (req: AuthRequest, res: Response) => {
  const { message, projectId, preferredLanguage } = req.body;
  
  let context: any = { preferredLanguage };
  if (projectId) {
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: { problem: true }
    });
    if (project) {
      context.projectTitle = project.problem.title;
    }
  }

  const aiResponse = await getAIMentorResponse(message, context);
  res.json({ reply: aiResponse });
});

router.post('/escalate', authenticateToken, async (req: AuthRequest, res: Response) => {
  const { projectId, chatHistory } = req.body;
  
  // Format chat history into a single message or multiple messages
  const content = `[AI Mentor Escalation]\n\n${chatHistory.map((h: any) => `${h.role === 'user' ? 'Student' : 'AI'}: ${h.text}`).join('\n')}`;
  
  const msg = await prisma.message.create({
    data: {
      projectId,
      senderId: req.user!.userId,
      content
    },
    include: { sender: { select: { email: true, role: true } } }
  });

  const io = req.app.get('io');
  if (io) {
    io.to(`project_${projectId}`).emit('chat_message', msg);
  }

  res.json({ success: true });
});

export default router;
