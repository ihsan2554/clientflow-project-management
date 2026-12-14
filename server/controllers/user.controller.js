const asyncHandler = require('../utils/asyncHandler');
const { ok, created } = require('../utils/response');
const { Validator, parseId } = require('../utils/validate');
const { getPagination, buildMeta } = require('../utils/query');
const userService = require('../services/user.service');
const activity = require('../services/activity.service');

const ROLES = ['admin', 'manager', 'member'];
const STATUSES = ['active', 'inactive'];

const list = asyncHandler(async (req, res) => {
  const { page, limit, offset } = getPagination(req.query, { defaultLimit: 100 });
  const { rows, total } = await userService.list({
    search: req.query.search,
    role: req.query.role,
    status: req.query.status,
    department: req.query.department,
    sort: req.query.sort,
    dir: req.query.dir,
    limit,
    offset,
  });
  return ok(res, rows, 200, buildMeta(total, page, limit));
});

const departments = asyncHandler(async (_req, res) => {
  return ok(res, await userService.distinctDepartments());
});

const getOne = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  return ok(res, await userService.getById(id));
});

const create = asyncHandler(async (req, res) => {
  new Validator(req.body)
    .required('name', 'Name')
    .required('email', 'Email')
    .email('email', 'Email')
    .required('password', 'Password')
    .minLength('password', 6, 'Password')
    .isIn('role', ROLES, 'Role')
    .isIn('status', STATUSES, 'Status')
    .throwIfFailed();

  const user = await userService.create(req.body);
  await activity.log({
    userId: req.user.id,
    action: 'user.created',
    entityType: 'user',
    entityId: user.id,
    description: `${req.user.name} added team member ${user.name}`,
  });
  return created(res, user);
});

const update = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  new Validator(req.body)
    .email('email', 'Email')
    .isIn('role', ROLES, 'Role')
    .isIn('status', STATUSES, 'Status')
    .minLength('password', 6, 'Password')
    .throwIfFailed();

  // Only admins may change roles
  if (req.body.role && req.user.role !== 'admin') {
    delete req.body.role;
  }

  const user = await userService.update(id, req.body);
  await activity.log({
    userId: req.user.id,
    action: 'user.updated',
    entityType: 'user',
    entityId: id,
    description: `${req.user.name} updated team member ${user.name}`,
  });
  return ok(res, user);
});

const remove = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  await userService.remove(id, req.user.id);
  await activity.log({
    userId: req.user.id,
    action: 'user.deleted',
    entityType: 'user',
    entityId: id,
    description: `${req.user.name} removed a team member`,
  });
  return ok(res, { id });
});

module.exports = { list, departments, getOne, create, update, remove };
