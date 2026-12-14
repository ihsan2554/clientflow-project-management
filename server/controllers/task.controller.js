const asyncHandler = require('../utils/asyncHandler');
const { ok, created } = require('../utils/response');
const { Validator, parseId } = require('../utils/validate');
const { getPagination, buildMeta } = require('../utils/query');
const taskService = require('../services/task.service');

const list = asyncHandler(async (req, res) => {
  const { page, limit, offset } = getPagination(req.query, { defaultLimit: 20 });
  const { rows, total } = await taskService.list(
    {
      search: req.query.search,
      status: req.query.status,
      priority: req.query.priority,
      project_id: req.query.project_id,
      assigned_to: req.query.assigned_to,
      overdue: req.query.overdue,
      due_before: req.query.due_before,
      due_after: req.query.due_after,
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
  return ok(res, await taskService.getById(id, req.user));
});

const create = asyncHandler(async (req, res) => {
  new Validator(req.body)
    .required('name', 'Task name')
    .required('project_id', 'Project')
    .isInt('project_id', 'Project')
    .isInt('assigned_to', 'Assignee')
    .isIn('status', taskService.STATUSES, 'Status')
    .isIn('priority', taskService.PRIORITIES, 'Priority')
    .isNumber('estimated_hours', 'Estimated hours', { min: 0 })
    .isInt('progress', 'Progress', { min: 0, max: 100 })
    .isDate('due_date', 'Due date')
    .throwIfFailed();

  const task = await taskService.create(req.body, req.user);
  return created(res, task);
});

const update = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  new Validator(req.body)
    .isInt('project_id', 'Project')
    .isInt('assigned_to', 'Assignee')
    .isIn('status', taskService.STATUSES, 'Status')
    .isIn('priority', taskService.PRIORITIES, 'Priority')
    .isNumber('estimated_hours', 'Estimated hours', { min: 0 })
    .isNumber('actual_hours', 'Actual hours', { min: 0 })
    .isInt('progress', 'Progress', { min: 0, max: 100 })
    .isDate('due_date', 'Due date')
    .throwIfFailed();

  const task = await taskService.update(id, req.body, req.user);
  return ok(res, task);
});

const remove = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  await taskService.remove(id, req.user);
  return ok(res, { id });
});

module.exports = { list, getOne, create, update, remove };
