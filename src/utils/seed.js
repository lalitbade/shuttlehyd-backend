import '../config/loadEnv.js';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import Group from '../models/Group.js';
import Court from '../models/Court.js';
import Match from '../models/Match.js';
import Tournament from '../models/Tournament.js';
import Leaderboard from '../models/Leaderboard.js';

const AREAS = [
  { name: 'Gachibowli Smashers', slug: 'gachibowli', area: 'Gachibowli' },
  { name: 'Kondapur Court Kings', slug: 'kondapur', area: 'Kondapur' },
  { name: 'Madhapur Shuttle Squad', slug: 'madhapur', area: 'Madhapur' },
  { name: 'Kukatpally Racquet Club', slug: 'kukatpally', area: 'Kukatpally' },
  { name: 'Miyapur Badminton Hub', slug: 'miyapur', area: 'Miyapur' },
  { name: 'Hitech City Elite', slug: 'hitech-city', area: 'Hitech City' },
  { name: 'Financial District Flyers', slug: 'financial-district', area: 'Financial District' },
];

const COURTS = [
  { name: 'Smash Arena Gachibowli', area: 'Gachibowli', weekday: 400, weekend: 550, rating: 4.7 },
  { name: 'Hyderabad Sports Complex', area: 'Madhapur', weekday: 350, weekend: 500, rating: 4.5 },
  { name: 'Shuttle Zone Kondapur', area: 'Kondapur', weekday: 450, weekend: 600, rating: 4.8 },
  { name: 'Ace Courts Hitech City', area: 'Hitech City', weekday: 500, weekend: 700, rating: 4.6 },
  { name: 'Feather Touch Miyapur', area: 'Miyapur', weekday: 300, weekend: 450, rating: 4.3 },
  { name: 'Premier Badminton Kukatpally', area: 'Kukatpally', weekday: 380, weekend: 520, rating: 4.4 },
];

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/shuttle-hyderabad');
  console.log('Seeding database...');

  await Promise.all([
    User.deleteMany(),
    Group.deleteMany(),
    Court.deleteMany(),
    Match.deleteMany(),
    Tournament.deleteMany(),
    Leaderboard.deleteMany(),
  ]);

  const admin = await User.create({
    name: 'Admin User',
    email: 'admin@shuttlehyderabad.com',
    password: 'admin123',
    role: 'admin',
    skillLevel: 'Advanced',
    isVerified: true,
    referralCode: 'ADMIN001',
    stats: { matchesPlayed: 50, wins: 35, losses: 15 },
    badges: ['Founder', 'Tournament Champion'],
  });

  const players = await User.insertMany(
    ['Arjun Reddy', 'Priya Sharma', 'Rahul Verma', 'Sneha Patel', 'Vikram Singh'].map((name, i) => ({
      name,
      email: `${name.split(' ')[0].toLowerCase()}@shuttlehyderabad.com`,
      password: 'player123',
      skillLevel: ['Beginner', 'Intermediate', 'Advanced'][i % 3],
      preferredLocations: [AREAS[i % AREAS.length].area],
      stats: { matchesPlayed: 10 + i * 5, wins: 5 + i * 2, losses: 3 + i },
      referralCode: `REF${1000 + i}`,
      badges: i > 2 ? ['Regular Player'] : [],
    }))
  );

  const groups = await Group.insertMany(
    AREAS.map((g, i) => ({
      ...g,
      description: `Badminton community for ${g.area} players`,
      members: [admin._id, players[i % players.length]._id],
      admins: [admin._id],
      memberCount: 2,
      announcements: [{
        title: 'Welcome!',
        content: `Join us for weekly matches in ${g.area}`,
        author: admin._id,
      }],
    }))
  );

  await Court.insertMany(
    COURTS.map((c) => ({
      name: c.name,
      description: `Premium badminton courts in ${c.area}`,
      images: [`https://images.unsplash.com/photo-1626224583764-f87db4ef6f8c?w=800&q=80`],
      location: { address: `${c.area}, Hyderabad`, area: c.area, lat: 17.44, lng: 78.39 },
      pricing: { weekday: c.weekday, weekend: c.weekend },
      rating: c.rating,
      reviewCount: Math.floor(Math.random() * 100) + 20,
      timings: { open: '06:00', close: '22:00' },
      amenities: ['AC', 'Parking', 'Changing Rooms', 'Equipment Rental'],
      courtsCount: 4,
    }))
  );

  const courts = await Court.find();
  const future = new Date(Date.now() + 86400000 * 2);

  await Match.insertMany([
    {
      title: 'Weekend Doubles - Gachibowli',
      host: players[0]._id,
      venue: { name: courts[0].name, address: courts[0].location.address, area: 'Gachibowli' },
      dateTime: future,
      skillLevel: 'Intermediate',
      capacity: 4,
      players: [players[0]._id, players[1]._id],
      status: 'Upcoming',
      area: 'Gachibowli',
      checkInCode: 'MATCH001',
    },
    {
      title: 'Advanced Singles Night',
      host: players[2]._id,
      venue: { name: courts[2].name, address: courts[2].location.address, area: 'Kondapur' },
      dateTime: new Date(future.getTime() + 86400000),
      skillLevel: 'Advanced',
      capacity: 2,
      players: [players[2]._id],
      status: 'Upcoming',
      area: 'Kondapur',
      checkInCode: 'MATCH002',
    },
  ]);

  await Tournament.create({
    name: 'Hyderabad Open 2026',
    description: 'City-wide badminton tournament',
    organizer: admin._id,
    startDate: new Date(Date.now() + 86400000 * 14),
    endDate: new Date(Date.now() + 86400000 * 16),
    registrationDeadline: new Date(Date.now() + 86400000 * 10),
    maxTeams: 16,
    format: 'knockout',
    skillLevel: 'Open',
    venue: 'Smash Arena Gachibowli',
    area: 'Gachibowli',
    prizePool: '₹50,000',
    status: 'registration',
    teams: [{ name: 'Team Alpha', players: [players[0]._id, players[1]._id], captain: players[0]._id }],
  });

  await Leaderboard.create({
    type: 'weekly',
    period: '2026-W20',
    entries: players.map((u, i) => ({
      user: u._id,
      score: u.stats.wins * 10,
      wins: u.stats.wins,
      matchesPlayed: u.stats.matchesPlayed,
      rank: i + 1,
    })),
  });

  console.log('Seed complete!');
  console.log('Admin: admin@shuttlehyderabad.com / admin123');
  process.exit(0);
}

seed().catch((e) => {
  console.error(e);
  process.exit(1);
});
