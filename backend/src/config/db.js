const mongoose = require('mongoose');
const dns = require("dns");

dns.setServers([
    '1.1.1.1',
    '8.8.8.8'
]);

const { MONGODB_URI } = require('./env');

let connected = false;

const connectDatabase = async () => {
  try {
    mongoose.set('strictQuery', true);
    await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 4000,
    });
    connected = true;
    console.log(`[DB] Connected to MongoDB: ${mongoose.connection.name}`);

    mongoose.connection.on('disconnected', () => {
      connected = false;
      console.warn('[DB] MongoDB disconnected.');
    });

    mongoose.connection.on('reconnected', () => {
      connected = true;
      console.log('[DB] MongoDB reconnected.');
    });
  } catch (err) {
    connected = false;
    console.warn(
      `[DB] MongoDB unavailable (${err.message}). Running with in-memory game state only.`
    );
  }
  return connected;
};

const isDbConnected = () => connected && mongoose.connection.readyState === 1;

module.exports = {
  connectDatabase,
  isDbConnected,
};
