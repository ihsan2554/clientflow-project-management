const express = require('express');
const ctrl = require('../controllers/client.controller');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

router.get('/', ctrl.list);
router.get('/industries', ctrl.industries);
router.get('/:id', ctrl.getOne);

router.post('/', authorize('admin', 'manager'), ctrl.create);
router.put('/:id', authorize('admin', 'manager'), ctrl.update);
router.delete('/:id', authorize('admin'), ctrl.remove);

module.exports = router;
