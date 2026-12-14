const express = require('express');

const router = express.Router();

router.use('/auth', require('./auth.routes'));
router.use('/users', require('./user.routes'));
router.use('/clients', require('./client.routes'));
router.use('/projects', require('./project.routes'));
router.use('/tasks', require('./task.routes'));
router.use('/invoices', require('./invoice.routes'));
router.use('/notes', require('./note.routes'));
router.use('/notifications', require('./notification.routes'));
router.use('/activities', require('./activity.routes'));
router.use('/dashboard', require('./dashboard.routes'));
router.use('/calendar', require('./calendar.routes'));

module.exports = router;
