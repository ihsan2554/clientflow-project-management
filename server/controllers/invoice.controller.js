const asyncHandler = require('../utils/asyncHandler');
const { ok, created } = require('../utils/response');
const { Validator, parseId } = require('../utils/validate');
const { getPagination, buildMeta } = require('../utils/query');
const invoiceService = require('../services/invoice.service');

const list = asyncHandler(async (req, res) => {
  const { page, limit, offset } = getPagination(req.query);
  const { rows, total, totals } = await invoiceService.list({
    search: req.query.search,
    status: req.query.status,
    client_id: req.query.client_id,
    project_id: req.query.project_id,
    date_from: req.query.date_from,
    date_to: req.query.date_to,
    sort: req.query.sort,
    dir: req.query.dir,
    limit,
    offset,
  });
  return ok(res, rows, 200, { ...buildMeta(total, page, limit), totals });
});

const nextNumber = asyncHandler(async (_req, res) => {
  return ok(res, { invoice_number: await invoiceService.nextInvoiceNumber() });
});

const getOne = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  return ok(res, await invoiceService.getById(id));
});

const create = asyncHandler(async (req, res) => {
  new Validator(req.body)
    .required('client_id', 'Client')
    .isInt('client_id', 'Client')
    .isInt('project_id', 'Project')
    .required('invoice_date', 'Invoice date')
    .isDate('invoice_date', 'Invoice date')
    .required('due_date', 'Due date')
    .isDate('due_date', 'Due date')
    .required('amount', 'Amount')
    .isNumber('amount', 'Amount', { min: 0 })
    .isIn('status', ['draft', 'sent'], 'Status')
    .throwIfFailed();

  const invoice = await invoiceService.create(req.body, req.user);
  return created(res, invoice);
});

const update = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  new Validator(req.body)
    .isInt('client_id', 'Client')
    .isInt('project_id', 'Project')
    .isDate('invoice_date', 'Invoice date')
    .isDate('due_date', 'Due date')
    .isNumber('amount', 'Amount', { min: 0 })
    .isIn('status', invoiceService.STATUSES, 'Status')
    .throwIfFailed();

  const invoice = await invoiceService.update(id, req.body, req.user);
  return ok(res, invoice);
});

const remove = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  await invoiceService.remove(id);
  return ok(res, { id });
});

const listPayments = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  return ok(res, await invoiceService.listPayments(id));
});

const recordPayment = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  new Validator(req.body)
    .required('amount', 'Amount')
    .isNumber('amount', 'Amount', { min: 0.01 })
    .required('payment_date', 'Payment date')
    .isDate('payment_date', 'Payment date')
    .isIn('method', invoiceService.METHODS, 'Method')
    .throwIfFailed();

  const invoice = await invoiceService.recordPayment(id, req.body, req.user);
  return created(res, invoice);
});

module.exports = { list, nextNumber, getOne, create, update, remove, listPayments, recordPayment };
