const asyncHandler = require('../utils/asyncHandler');
const { ok } = require('../utils/response');
const { getPagination, buildMeta } = require('../utils/query');
const service = require('../services/activity.service');

const list = asyncHandler(async (req, res) => {
  const { page, limit, offset } = getPagination(req.query, { defaultLimit: 20 });
  const { rows, total } = await service.list({
    limit,
    offset,
    entityType: req.query.entity_type,
    entityId: req.query.entity_id ? Number(req.query.entity_id) : undefined,
    userId: req.query.user_id ? Number(req.query.user_id) : undefined,
  });
  return ok(res, rows, 200, buildMeta(total, page, limit));
});

module.exports = { list };
