const asyncHandler = require('../utils/asyncHandler');
const { ok } = require('../utils/response');
const service = require('../services/calendar.service');

const events = asyncHandler(async (req, res) => {
  const data = await service.events({ from: req.query.from, to: req.query.to }, req.user);
  return ok(res, data);
});

module.exports = { events };
