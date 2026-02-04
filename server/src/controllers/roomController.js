// controllers/roomController.js
import Room from '../models/Rooms.js';
import crypto from 'crypto';

// Create room (host only)
export const createRoom = async (req, res) => {
  try {
    const { title } = req.body;
    
    // Validate user is authenticated
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'User not authenticated' });
    }

    if (!title || title.trim() === '') {
      return res.status(400).json({ success: false, error: 'Room title is required' });
    }

    const code = crypto.randomBytes(3).toString('hex').toUpperCase(); // e.g. "A1B2C3"
    const room = await Room.create({
      code,
      title: title.trim(),
      hostId: req.user._id,
      isLocked: false,
      participants: [req.user._id]
    });
    
    console.log('Room created:', { id: room._id, code, hostId: req.user._id });
    res.status(201).json({ success: true, room });
  } catch (err) {
    console.error('Room creation error:', err);
    res.status(500).json({ success: false, error: 'Failed to create room', details: err.message });
  }
};

// Get room by code
export const getRoomByCode = async (req, res) => {
  try {
    const room = await Room.findOne({ code: req.params.code.toUpperCase() }).populate('participants');
    if (!room) return res.status(404).json({ success: false, error: 'Room not found' });
    res.json({ success: true, room });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to fetch room', details: err.message });
  }
};

// Get all rooms created by the host
export const getMyRooms = async (req, res) => {
  try {
    const rooms = await Room.find({ hostId: req.user._id });
    res.json({ success: true, rooms });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to fetch rooms', details: err.message });
  }
};

// Delete a room (host only)
export const deleteRoom = async (req, res) => {
  try {
    const room = await Room.findOneAndDelete({ _id: req.params.id, hostId: req.user._id });
    if (!room) return res.status(404).json({ success: false, error: 'Room not found or not yours' });
    res.json({ success: true, message: 'Room deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to delete room', details: err.message });
  }
};

// Toggle lock/unlock room (host only)
export const toggleLockRoom = async (req, res) => {
  try {
    const room = await Room.findOne({ _id: req.params.id, hostId: req.user._id });
    if (!room) return res.status(404).json({ success: false, error: 'Room not found or not yours' });

    room.isLocked = !room.isLocked;
    await room.save();
    res.json({ success: true, room });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to toggle lock', details: err.message });
  }
};

// Join room (participant)
export const joinRoom = async (req, res) => {
  try {
    const room = await Room.findOne({ code: req.params.code.toUpperCase() });
    if (!room) return res.status(404).json({ success: false, error: 'Room not found' });
    if (room.isLocked) return res.status(403).json({ success: false, error: 'Room is locked' });

    // Add participant if not already in room
    if (!room.participants.includes(req.user._id)) {
      room.participants.push(req.user._id);
      await room.save();
    }

    const populatedRoom = await room.populate('participants');
    res.json({ success: true, room: populatedRoom });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to join room', details: err.message });
  }
};