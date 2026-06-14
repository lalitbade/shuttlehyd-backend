import mongoose from 'mongoose';

const entrySchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  score: { type: Number, default: 0 },
  matchesPlayed: { type: Number, default: 0 },
  wins: { type: Number, default: 0 },
  rank: Number,
}, { _id: false });

const leaderboardSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['weekly', 'tournament', 'all-time', 'participation'], required: true },
    period: String,
    entries: [entrySchema],
    tournament: { type: mongoose.Schema.Types.ObjectId, ref: 'Tournament' },
    updatedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export default mongoose.model('Leaderboard', leaderboardSchema);
