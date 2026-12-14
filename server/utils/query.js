/**
 * Helpers for building safe dynamic SQL fragments for list endpoints.
 */

/**
 * Parse pagination params from a query object.
 * @returns {{ page: number, limit: number, offset: number }}
 */
function getPagination(reqQuery, { defaultLimit = 10, maxLimit = 100 } = {}) {
  let page = parseInt(reqQuery.page, 10);
  let limit = parseInt(reqQuery.limit, 10);
  if (!Number.isFinite(page) || page < 1) page = 1;
  if (!Number.isFinite(limit) || limit < 1) limit = defaultLimit;
  if (limit > maxLimit) limit = maxLimit;
  return { page, limit, offset: (page - 1) * limit };
}

/**
 * Build an ORDER BY clause from an allow-list.
 * @param {string} sortField   requested field
 * @param {string} sortDir     'asc' | 'desc'
 * @param {Object} allowed     map of apiField -> sql column
 * @param {string} fallback    sql column used when field not allowed
 */
function buildOrderBy(sortField, sortDir, allowed, fallback) {
  const column = allowed[sortField] || fallback;
  const dir = String(sortDir).toLowerCase() === 'asc' ? 'ASC' : 'DESC';
  return `ORDER BY ${column} ${dir}`;
}

function buildMeta(total, page, limit) {
  return {
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

module.exports = { getPagination, buildOrderBy, buildMeta };
