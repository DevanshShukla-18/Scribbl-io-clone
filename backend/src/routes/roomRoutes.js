const express = require('express');
const {
  listPublicRooms,
  getRoomInfo,
  createRoomViaRest,
} = require('../controllers/roomController');

const router = express.Router();

router.get('/public', listPublicRooms);
router.get('/:roomCode', getRoomInfo);
router.post('/', createRoomViaRest);

module.exports = router;
