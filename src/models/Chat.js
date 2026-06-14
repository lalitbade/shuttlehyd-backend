import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema({
  sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  content: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
}, { _id: true });

const chatSchema = new mongoose.Schema(
  {
    name: String,
    type: { type: String, enum: ['group', 'match', 'direct'], default: 'group' },
    participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    group: { type: mongoose.Schema.Types.ObjectId, ref: 'Group' },
    match: { type: mongoose.Schema.Types.ObjectId, ref: 'Match' },
    messages: [messageSchema],
    lastMessage: String,
    lastMessageAt: Date,
  },
  { timestamps: true }
);

export default mongoose.model('Chat', chatSchema);
