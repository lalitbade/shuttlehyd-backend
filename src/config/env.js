import './loadEnv.js';

const parseList = (value, fallback = '') =>
  (value || fallback)
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

const parseRegexList = (value) =>
  parseList(value).flatMap((pattern) => {
    try {
      return [new RegExp(pattern)];
    } catch {
      console.warn(`Ignoring invalid CLIENT_ORIGIN_PATTERNS entry: ${pattern}`);
      return [];
    }
  });

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '5000', 10),
  mongoUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/shuttle-hyderabad',
  jwtSecret: process.env.JWT_SECRET || 'dev-secret-change-me',
  jwtExpire: process.env.JWT_EXPIRE || '7d',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  clientUrls: parseList(process.env.CLIENT_URLS || process.env.CLIENT_URL, 'http://localhost:5173'),
  clientOriginPatterns: parseRegexList(process.env.CLIENT_ORIGIN_PATTERNS),
  googleClientId: process.env.GOOGLE_CLIENT_ID || '',
  adminEmails: parseList(process.env.ADMIN_EMAILS || process.env.ADMIN_EMAIL),
  adminEmail: process.env.ADMIN_EMAIL || '',
  adminPassword: process.env.ADMIN_PASSWORD || '',
};
