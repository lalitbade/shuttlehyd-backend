import { env } from '../config/env.js';
import User from '../models/User.js';

export const bootstrapAdmin = async () => {
  const emails = [...new Set(env.adminEmails.map((email) => email.toLowerCase()))];
  if (emails.length === 0) return;

  for (const email of emails) {
    const existing = await User.findOne({ email });
    if (existing) {
      if (existing.role !== 'admin') {
        existing.role = 'admin';
        existing.isVerified = true;
        await existing.save();
        console.log(`Admin bootstrap: promoted ${email}`);
      }
      continue;
    }

    if (email !== env.adminEmail.toLowerCase() || !env.adminPassword) {
      console.warn(`Admin bootstrap: ${email} not found. Set ADMIN_PASSWORD to create it automatically.`);
      continue;
    }

    await User.create({
      name: 'Shuttle Hyderabad Admin',
      email,
      password: env.adminPassword,
      role: 'admin',
      isVerified: true,
    });
    console.log(`Admin bootstrap: created ${email}`);
  }
};
