import { Router } from 'express';
import {
  createConversation,
  getConversations,
  getConversationById,
  getMessages,
  sendMessage,
  markMessageAsRead,
  updateConversation,
} from '../controllers/chatController';
import { authenticate } from '../middleware/auth';
import { upload } from '../middleware/upload';

const router = Router();

router.use(authenticate); // All routes require authentication

router.post('/conversations', createConversation);
router.get('/conversations', getConversations);
router.get('/conversations/:conversationId', getConversationById);
router.put('/conversations/:conversationId', updateConversation);
router.get('/conversations/:conversationId/messages', getMessages);
router.post('/conversations/:conversationId/messages', sendMessage);
router.post('/messages/:messageId/read', markMessageAsRead);
router.post('/upload', upload.single('file'), (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: 'No file uploaded' });
    return;
  }
  const baseUrl = process.env.BACKEND_URL || `http://localhost:${process.env.PORT || 5000}`;
  res.json({
    fileUrl: `${baseUrl}/uploads/${req.file.filename}`,
    filename: req.file.filename,
  });
});

export default router;

