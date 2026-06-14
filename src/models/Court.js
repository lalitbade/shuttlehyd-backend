import mongoose from 'mongoose';

const courtSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    description: String,
    images: [String],
    location: {
      address: String,
      area: String,
      lat: Number,
      lng: Number,
    },
    pricing: {
      weekday: Number,
      weekend: Number,
      currency: { type: String, default: 'INR' },
    },
    rating: { type: Number, default: 4.0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0 },
    timings: {
      open: String,
      close: String,
    },
    amenities: [String],
    courtsCount: { type: Number, default: 2 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

courtSchema.index({ 'location.area': 1, rating: -1 });

export default mongoose.model('Court', courtSchema);
