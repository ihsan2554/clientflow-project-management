const express = require('express');
const ctrl = require('../controllers/dashboard.controller');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

router.get('/stats', ctrl.stats);
router.get('/revenue', authorize('admin', 'manager'), ctrl.revenue);
router.get('/projects', ctrl.projects);
router.get('/tasks', ctrl.tasks);
router.get('/overview', ctrl.overview);

module.exports = router;
