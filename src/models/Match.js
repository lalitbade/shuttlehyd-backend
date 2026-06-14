import mongoose from 'mongoose';

const matchSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    description: String,
    host: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    venue: {
      name: String,
      address: String,
      area: String,
      courtId: { type: mongoose.Schema.Types.ObjectId, ref: 'Court' },
    },
    dateTime: { type: Date, required: true },
    skillLevel: {
      type: String,
      enum: ['Beginner', 'Intermediate', 'Advanced', 'All'],
      default: 'All',
    },
    matchType: { type: String, enum: ['Singles', 'Doubles', 'Mixed'], default: 'Doubles' },
    capacity: { type: Number, default: 4, min: 2 },
    players: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    waitlist: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    joinRequests: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        message: String,
        status: {
          type: String,
          enum: ['pending', 'approved', 'rejected'],
          default: 'pending',
        },
        createdAt: { type: Date, default: Date.now },
        reviewedAt: Date,
      },
    ],
    status: {
      type: String,
      enum: ['Upcoming', 'Live', 'Completed', 'Cancelled'],
      default: 'Upcoming',
    },
    group: { type: mongoose.Schema.Types.ObjectId, ref: 'Group' },
    checkInCode: String,
    area: String,
  },
  { timestamps: true }
);

matchSchema.index({ dateTime: 1, status: 1 });
matchSchema.index({ area: 1, skillLevel: 1 });
matchSchema.index({ host: 1, status: 1 });

export default mongoose.model('Match', matchSchema);
