// Error with an HTTP status code, thrown by controllers/services and
// turned into a JSON response by the error handler middleware.
export default class ApiError extends Error {
  constructor(statusCode, message, details = undefined, code = undefined) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
    this.code = code;
  }

  static badRequest(message, details) { return new ApiError(400, message, details, "BAD_REQUEST"); }
  static unauthorized(message = "Authentication required") { return new ApiError(401, message, undefined, "UNAUTHORIZED"); }
  static forbidden(message = "You do not have permission to do this") { return new ApiError(403, message, undefined, "FORBIDDEN"); }
  static notFound(message = "Resource not found") { return new ApiError(404, message, undefined, "NOT_FOUND"); }
  static conflict(message) { return new ApiError(409, message, undefined, "CONFLICT"); }
}
