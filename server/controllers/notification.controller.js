const asyncHandler = require('../utils/asyncHandler');
const { ok } = require('../utils/response');
const { parseId } = require('../utils/validate');
const service = require('../services/notification.service');

const list = asyncHandler(async (req, res) => {
  const onlyUnread = req.query.unread === 'true';
  const { rows, unread } = await service.listForUser(req.user.id, { onlyUnread });
  return ok(res, rows, 200, { unread });
});

const markRead = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const done = await service.markRead(id, req.user.id);
  return ok(res, { id, updated: done });
});

const markAllRead = asyncHandler(async (req, res) => {
  await service.markAllRead(req.user.id);
  return ok(res, { updated: true });
});

module.exports = { list, markRead, markAllRead };
