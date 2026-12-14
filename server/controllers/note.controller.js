const asyncHandler = require('../utils/asyncHandler');
const { ok, created } = require('../utils/response');
const { Validator, parseId } = require('../utils/validate');
const noteService = require('../services/note.service');

const list = asyncHandler(async (req, res) => {
  return ok(
    res,
    await noteService.list({ entity_type: req.query.entity_type, entity_id: req.query.entity_id })
  );
});

const create = asyncHandler(async (req, res) => {
  new Validator(req.body)
    .required('entity_type', 'Target type')
    .isIn('entity_type', noteService.ENTITIES, 'Target type')
    .required('entity_id', 'Target id')
    .isInt('entity_id', 'Target id')
    .required('body', 'Note')
    .maxLength('body', 5000, 'Note')
    .throwIfFailed();

  return created(res, await noteService.create(req.body, req.user));
});

const remove = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  await noteService.remove(id, req.user);
  return ok(res, { id });
});

module.exports = { list, create, remove };
