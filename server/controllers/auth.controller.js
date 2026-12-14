const asyncHandler = require('../utils/asyncHandler');
const { ok, created } = require('../utils/response');
const { Validator } = require('../utils/validate');
const authService = require('../services/auth.service');

const register = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;
  new Validator(req.body)
    .required('name', 'Name')
    .maxLength('name', 120, 'Name')
    .required('email', 'Email')
    .email('email', 'Email')
    .required('password', 'Password')
    .minLength('password', 6, 'Password')
    .isIn('role', ['manager', 'member'], 'Role')
    .throwIfFailed();

  const result = await authService.register({ name, email, password, role });
  return created(res, result);
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  new Validator(req.body)
    .required('email', 'Email')
    .email('email', 'Email')
    .required('password', 'Password')
    .throwIfFailed();

  const result = await authService.login({ email, password });
  return ok(res, result);
});

const me = asyncHandler(async (req, res) => {
  const user = await authService.me(req.user.id);
  return ok(res, user);
});

const updateProfile = asyncHandler(async (req, res) => {
  new Validator(req.body)
    .email('email', 'Email')
    .minLength('password', 6, 'Password')
    .maxLength('name', 120, 'Name')
    .throwIfFailed();
  const user = await authService.updateProfile(req.user.id, req.body);
  return ok(res, user);
});

module.exports = { register, login, me, updateProfile };
