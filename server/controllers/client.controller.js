const asyncHandler = require('../utils/asyncHandler');
const { ok, created } = require('../utils/response');
const { Validator, parseId } = require('../utils/validate');
const { getPagination, buildMeta } = require('../utils/query');
const clientService = require('../services/client.service');
const activity = require('../services/activity.service');

const list = asyncHandler(async (req, res) => {
  const { page, limit, offset } = getPagination(req.query);
  const { rows, total } = await clientService.list({
    search: req.query.search,
    status: req.query.status,
    industry: req.query.industry,
    sort: req.query.sort,
    dir: req.query.dir,
    limit,
    offset,
  });
  return ok(res, rows, 200, buildMeta(total, page, limit));
});

const industries = asyncHandler(async (_req, res) => {
  return ok(res, await clientService.industries());
});

const getOne = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  return ok(res, await clientService.getById(id));
});

const create = asyncHandler(async (req, res) => {
  new Validator(req.body)
    .required('company_name', 'Company name')
    .required('contact_person', 'Contact person')
    .required('email', 'Email')
    .email('email', 'Email')
    .isIn('status', clientService.STATUSES, 'Status')
    .maxLength('website', 190, 'Website')
    .throwIfFailed();

  const client = await clientService.create(req.body, req.user.id);
  await activity.log({
    userId: req.user.id,
    action: 'client.created',
    entityType: 'client',
    entityId: client.id,
    description: `${req.user.name} added client ${client.company_name}`,
  });
  return created(res, client);
});

const update = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  new Validator(req.body)
    .email('email', 'Email')
    .isIn('status', clientService.STATUSES, 'Status')
    .throwIfFailed();

  const client = await clientService.update(id, req.body);
  await activity.log({
    userId: req.user.id,
    action: 'client.updated',
    entityType: 'client',
    entityId: id,
    description: `${req.user.name} updated client ${client.company_name}`,
  });
  return ok(res, client);
});

const remove = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  await clientService.remove(id);
  await activity.log({
    userId: req.user.id,
    action: 'client.deleted',
    entityType: 'client',
    entityId: id,
    description: `${req.user.name} deleted a client`,
  });
  return ok(res, { id });
});

module.exports = { list, industries, getOne, create, update, remove };
