const ApiError = require('./ApiError');

/**
 * Tiny validation helper. Build a list of { field, message } and throw 422.
 */
class Validator {
  constructor(data) {
    this.data = data || {};
    this.errors = [];
  }

  _add(field, message) {
    this.errors.push({ field, message });
  }

  required(field, label) {
    const v = this.data[field];
    if (v === undefined || v === null || String(v).trim() === '') {
      this._add(field, `${label || field} is required`);
    }
    return this;
  }

  email(field, label) {
    const v = this.data[field];
    if (v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v))) {
      this._add(field, `${label || field} must be a valid email address`);
    }
    return this;
  }

  minLength(field, len, label) {
    const v = this.data[field];
    if (v !== undefined && v !== null && String(v).length < len) {
      this._add(field, `${label || field} must be at least ${len} characters`);
    }
    return this;
  }

  maxLength(field, len, label) {
    const v = this.data[field];
    if (v !== undefined && v !== null && String(v).length > len) {
      this._add(field, `${label || field} must be at most ${len} characters`);
    }
    return this;
  }

  isIn(field, values, label) {
    const v = this.data[field];
    if (v !== undefined && v !== null && v !== '' && !values.includes(v)) {
      this._add(field, `${label || field} must be one of: ${values.join(', ')}`);
    }
    return this;
  }

  isNumber(field, label, { min, max } = {}) {
    const v = this.data[field];
    if (v === undefined || v === null || v === '') return this;
    const n = Number(v);
    if (Number.isNaN(n)) {
      this._add(field, `${label || field} must be a number`);
      return this;
    }
    if (min !== undefined && n < min) this._add(field, `${label || field} must be >= ${min}`);
    if (max !== undefined && n > max) this._add(field, `${label || field} must be <= ${max}`);
    return this;
  }

  isInt(field, label, opts) {
    const v = this.data[field];
    if (v === undefined || v === null || v === '') return this;
    if (!Number.isInteger(Number(v))) {
      this._add(field, `${label || field} must be an integer`);
      return this;
    }
    return this.isNumber(field, label, opts);
  }

  isDate(field, label) {
    const v = this.data[field];
    if (v === undefined || v === null || v === '') return this;
    if (Number.isNaN(Date.parse(v))) {
      this._add(field, `${label || field} must be a valid date`);
    }
    return this;
  }

  custom(condition, field, message) {
    if (!condition) this._add(field, message);
    return this;
  }

  throwIfFailed(message = 'Validation failed') {
    if (this.errors.length) {
      throw ApiError.unprocessable(message, this.errors);
    }
  }
}

/**
 * Ensure a route param is a positive integer id.
 */
function parseId(value, label = 'id') {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1) {
    throw ApiError.badRequest(`Invalid ${label}`);
  }
  return n;
}

module.exports = { Validator, parseId };
