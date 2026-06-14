import { Router } from 'express';
import {
  getGroups,
  getGroup,
  createGroup,
  updateGroup,
  deleteGroup,
  joinGroup,
  leaveGroup,
  addAnnouncement,
  addFeedPost,
} from '../controllers/groupController.js';
import { authorize, protect } from '../middleware/auth.js';

const router = Router();

router.get('/', getGroups);
router.post('/', protect, authorize('admin', 'moderator'), createGroup);
router.put('/:id', protect, authorize('admin', 'moderator'), updateGroup);
router.delete('/:id', protect, authorize('admin', 'moderator'), deleteGroup);
router.get('/:slug', getGroup);
router.post('/:slug/join', protect, joinGroup);
router.post('/:id/join', protect, joinGroup);
router.post('/:slug/leave', protect, leaveGroup);
router.post('/:id/leave', protect, leaveGroup);
router.post('/:id/announcements', protect, addAnnouncement);
router.post('/:id/feed', protect, addFeedPost);

export default router;
