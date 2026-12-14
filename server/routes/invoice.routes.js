const express = require('express');
const ctrl = require('../controllers/invoice.controller');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

// Financial data is restricted to admins and managers
router.use(authorize('admin', 'manager'));

router.get('/', ctrl.list);
router.get('/next-number', ctrl.nextNumber);
router.get('/:id', ctrl.getOne);
router.get('/:id/payments', ctrl.listPayments);

router.post('/', ctrl.create);
router.put('/:id', ctrl.update);
router.delete('/:id', authorize('admin'), ctrl.remove);

router.post('/:id/payments', ctrl.recordPayment);

module.exports = router;
