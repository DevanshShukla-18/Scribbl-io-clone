const crypto = require('crypto');

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const generateRoomCode = (length = 6) => {
  const bytes = crypto.randomBytes(length);
  let code = '';
  for (let i = 0; i < length; i += 1) {
    code += ALPHABET[bytes[i] % ALPHABET.length];
  }
  return code;
};

const generateId = (prefix = 'id') => `${prefix}_${crypto.randomBytes(6).toString('hex')}`;

module.exports = {
  generateRoomCode,
  generateId,
};
