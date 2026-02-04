import { Router } from 'express';
import {
  createRoom,
  getRoomByCode,
  getMyRooms,
  deleteRoom,
  toggleLockRoom,
  joinRoom
} from '../controllers/roomController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

// Only hosts can create rooms
router.post('/', requireAuth, requireRole('host'), createRoom);

// Host: list own rooms (must be BEFORE dynamic /:code route)
router.get('/my', requireAuth, requireRole('host'), getMyRooms);

// Anyone logged in can fetch room by code
router.get('/:code', requireAuth, getRoomByCode);

// Host: delete room
router.delete('/:id', requireAuth, requireRole('host'), deleteRoom);

// Host: lock/unlock room
router.patch('/:id/lock', requireAuth, requireRole('host'), toggleLockRoom);

// Participant: join room by code
router.post('/:code/join', requireAuth, joinRoom);

export default router;