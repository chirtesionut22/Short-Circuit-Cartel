const express = require('express');
const router = express.Router();
const phController = require('../controllers/phController');

router.get('/history', phController.getHistory);
router.get('/latest', phController.getLatest);

module.exports = router;
