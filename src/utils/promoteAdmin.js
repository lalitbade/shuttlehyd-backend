import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';

const email = process.argv[2]?.trim().toLowerCase();

if (!email) {
  console.error('Usage: npm run admin:promote -- user@example.com');
  process.exit(1);
}

await connectDB();

const user = await User.findOne({ email });
if (!user) {
  console.error(`No user found for ${email}`);
  await mongoose.disconnect();
  process.exit(1);
}

user.role = 'admin';
user.isVerified = true;
await user.save();

console.log(`${email} is now an admin`);
await mongoose.disconnect();
