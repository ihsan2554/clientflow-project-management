const express = require('express');
const ctrl = require('../controllers/task.controller');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

router.get('/', ctrl.list);
router.get('/:id', ctrl.getOne);

router.post('/', authorize('admin', 'manager'), ctrl.create);
// Members may update their own tasks; finer checks live in the service
router.put('/:id', ctrl.update);
router.delete('/:id', authorize('admin', 'manager'), ctrl.remove);

module.exports = router;
