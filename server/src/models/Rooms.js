import mongoose from 'mongoose';

const roomSchema = new mongoose.Schema({
  code: { type: String, unique: true, index: true },
  title: { type: String, default: 'Untitled Meeting' },
  hostId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  isLocked: { type: Boolean, default: false },
  participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }]
}, { timestamps: true });

export default mongoose.model('Room', roomSchema);