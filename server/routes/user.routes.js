const express = require('express');
const ctrl = require('../controllers/user.controller');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

// Any authenticated user can view the team directory (needed for assignments)
router.get('/', ctrl.list);
router.get('/departments', ctrl.departments);
router.get('/:id', ctrl.getOne);

// Mutations are admin-only
router.post('/', authorize('admin'), ctrl.create);
router.put('/:id', authorize('admin'), ctrl.update);
router.delete('/:id', authorize('admin'), ctrl.remove);

module.exports = router;
