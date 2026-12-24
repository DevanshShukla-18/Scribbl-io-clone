const express = require('express');
const {
  getHealth,
  listWordCategories,
  listGameHistory,
} = require('../controllers/roomController');

const router = express.Router();

router.get('/health', getHealth);
router.get('/words/categories', listWordCategories);
router.get('/history', listGameHistory);

module.exports = router;
