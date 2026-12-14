const express = require('express');
const ctrl = require('../controllers/activity.controller');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);
router.get('/', ctrl.list);

module.exports = router;
