const asyncHandler = require('../utils/asyncHandler');
const { ok } = require('../utils/response');
const service = require('../services/dashboard.service');

const stats = asyncHandler(async (req, res) => ok(res, await service.stats(req.user)));
const revenue = asyncHandler(async (_req, res) => ok(res, await service.revenue()));
const projects = asyncHandler(async (req, res) => ok(res, await service.projects(req.user)));
const tasks = asyncHandler(async (req, res) => ok(res, await service.tasks(req.user)));
const overview = asyncHandler(async (req, res) => ok(res, await service.overview(req.user)));

module.exports = { stats, revenue, projects, tasks, overview };
