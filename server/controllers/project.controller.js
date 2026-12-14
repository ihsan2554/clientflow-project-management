const asyncHandler = require('../utils/asyncHandler');
const { ok, created } = require('../utils/response');
const { Validator, parseId } = require('../utils/validate');
const { getPagination, buildMeta } = require('../utils/query');
const projectService = require('../services/project.service');

const list = asyncHandler(async (req, res) => {
  const { page, limit, offset } = getPagination(req.query);
  const { rows, total } = await projectService.list(
    {
      search: req.query.search,
      status: req.query.status,
      priority: req.query.priority,
      client_id: req.query.client_id,
      manager_id: req.query.manager_id,
      sort: req.query.sort,
      dir: req.query.dir,
      limit,
      offset,
    },
    req.user
  );
  return ok(res, rows, 200, buildMeta(total, page, limit));
});

const getOne = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  return ok(res, await projectService.getById(id, req.user));
});

const create = asyncHandler(async (req, res) => {
  new Validator(req.body)
    .required('name', 'Project name')
    .required('client_id', 'Client')
    .isInt('client_id', 'Client')
    .isInt('manager_id', 'Manager')
    .isIn('status', projectService.STATUSES, 'Status')
    .isIn('priority', projectService.PRIORITIES, 'Priority')
    .isNumber('budget', 'Budget', { min: 0 })
    .isInt('progress', 'Progress', { min: 0, max: 100 })
    .isDate('start_date', 'Start date')
    .isDate('deadline', 'Deadline')
    .throwIfFailed();

  const project = await projectService.create(req.body, req.user);
  return created(res, project);
});

const update = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  new Validator(req.body)
    .isInt('client_id', 'Client')
    .isInt('manager_id', 'Manager')
    .isIn('status', projectService.STATUSES, 'Status')
    .isIn('priority', projectService.PRIORITIES, 'Priority')
    .isNumber('budget', 'Budget', { min: 0 })
    .isInt('progress', 'Progress', { min: 0, max: 100 })
    .isDate('start_date', 'Start date')
    .isDate('deadline', 'Deadline')
    .throwIfFailed();

  const project = await projectService.update(id, req.body, req.user);
  return ok(res, project);
});

const remove = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  await projectService.remove(id);
  return ok(res, { id });
});

const addMember = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  new Validator(req.body).required('user_id', 'User').isInt('user_id', 'User').throwIfFailed();
  const project = await projectService.addMember(id, Number(req.body.user_id), req.body.role_in_project, req.user);
  return ok(res, project);
});

const removeMember = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const userId = parseId(req.params.userId, 'user id');
  const project = await projectService.removeMember(id, userId, req.user);
  return ok(res, project);
});

module.exports = { list, getOne, create, update, remove, addMember, removeMember };
