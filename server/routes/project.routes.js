const express = require('express');
const ctrl = require('../controllers/project.controller');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

router.get('/', ctrl.list);
router.get('/:id', ctrl.getOne);

router.post('/', authorize('admin', 'manager'), ctrl.create);
router.put('/:id', authorize('admin', 'manager'), ctrl.update);
router.delete('/:id', authorize('admin'), ctrl.remove);

router.post('/:id/members', authorize('admin', 'manager'), ctrl.addMember);
router.delete('/:id/members/:userId', authorize('admin', 'manager'), ctrl.removeMember);

module.exports = router;
