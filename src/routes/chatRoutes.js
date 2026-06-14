import { Router } from 'express';
import {
  getChats,
  getChat,
  getChatMessages,
  sendMessage,
  getOrCreateMatchChat,
  getOrCreateDirectChat,
} from '../controllers/chatController.js';
import { protect } from '../middleware/auth.js';

const router = Router();
router.use(protect);

router.get('/conversations', getChats);
router.get('/', getChats);
router.post('/direct/:userId', getOrCreateDirectChat);
router.get('/match/:matchId', getOrCreateMatchChat);
router.get('/:id/messages', getChatMessages);
router.get('/:id', getChat);
router.post('/:id/messages', sendMessage);

export default router;
