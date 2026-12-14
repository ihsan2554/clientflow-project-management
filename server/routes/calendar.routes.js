const express = require('express');
const ctrl = require('../controllers/calendar.controller');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);
router.get('/', ctrl.events);

module.exports = router;
