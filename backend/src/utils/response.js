// Every successful response has the same shape: { success: true, message?, data }
export function sendSuccess(res, data = null, message = undefined, statusCode = 200) {
  const body = { success: true };
  if (message) body.message = message;
  body.data = data;
  return res.status(statusCode).json(body);
}

export function parsePagination(q) {
  const page = Math.max(1, Number(q.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(q.limit) || 20));
  return { page, limit, offset: (page - 1) * limit };
}

// Wraps rows that carry a window "total_count" column into { items, pagination }
export function withPage(rows, page, limit) {
  const total = rows[0]?.total_count ?? 0;
  return {
    items: rows.map(({ total_count, ...r }) => r),
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  };
}
