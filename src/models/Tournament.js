import mongoose from 'mongoose';

const teamSchema = new mongoose.Schema({
  name: String,
  players: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  captain: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { _id: true });

const bracketMatchSchema = new mongoose.Schema({
  round: Number,
  matchNumber: Number,
  team1: { type: mongoose.Schema.Types.ObjectId },
  team2: { type: mongoose.Schema.Types.ObjectId },
  winner: { type: mongoose.Schema.Types.ObjectId },
  scheduledAt: Date,
  status: { type: String, enum: ['pending', 'live', 'completed'], default: 'pending' },
}, { _id: true });

const tournamentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    description: String,
    organizer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    startDate: Date,
    endDate: Date,
    registrationDeadline: Date,
    maxTeams: { type: Number, default: 16 },
    teams: [teamSchema],
    format: { type: String, enum: ['knockout', 'round-robin', 'league'], default: 'knockout' },
    skillLevel: { type: String, enum: ['Beginner', 'Intermediate', 'Advanced', 'Open'], default: 'Open' },
    venue: String,
    area: String,
    prizePool: String,
    status: { type: String, enum: ['upcoming', 'registration', 'live', 'completed'], default: 'upcoming' },
    bracket: [bracketMatchSchema],
    winners: [{ place: Number, teamId: mongoose.Schema.Types.ObjectId }],
    posterUrl: String,
  },
  { timestamps: true }
);

export default mongoose.model('Tournament', tournamentSchema);
