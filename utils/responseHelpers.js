/**
 * API Response Helpers
 * Standardizes all API responses to consistent format
 * 
 * Usage:
 *   const { sendSuccess, sendError, sendPaginated } = require('./utils/responseHelpers');
 * 
 * See RESPONSE_STANDARDIZATION_PATTERN.md for examples
 */

/**
 * Send standardized success response
 * @param {Object} res - Express response object
 * @param {Object} data - Response data (optional)
 * @param {number} statusCode - HTTP status code (default 200)
 * 
 * @example
 * sendSuccess(res, { user: userData });
 * // Returns: { success: true, data: { user: {...} } }
 * 
 * @example
 * sendSuccess(res); // No data
 * // Returns: { success: true }
 */
function sendSuccess(res, data = null, statusCode = 200) {
  const response = { success: true };
  
  // Only include data key if data is provided
  if (data !== null && data !== undefined) {
    response.data = data;
  }
  
  return res.status(statusCode).json(response);
}

/**
 * Send standardized error response
 * @param {Object} res - Express response object
 * @param {string} message - Human-readable error message
 * @param {string} code - Error code from ERROR_CODES.md
 * @param {number} statusCode - HTTP status code (default 400)
 * @param {Object} details - Additional error details (optional)
 * 
 * @example
 * sendError(res, 'User not found', 'USER_NOT_FOUND', 404);
 * // Returns: { success: false, error: "User not found", code: "USER_NOT_FOUND" }
 * 
 * @example
 * sendError(res, 'Validation failed', 'VALIDATION_ERROR', 400, { field: 'email' });
 * // Returns: { success: false, error: "...", code: "...", details: {...} }
 */
function sendError(res, message, code, statusCode = 400, details = null) {
  const response = {
    success: false,
    error: message,
    code: code
  };
  
  // Include details if provided
  if (details !== null && details !== undefined) {
    response.details = details;
  }
  
  return res.status(statusCode).json(response);
}

/**
 * Send paginated success response
 * @param {Object} res - Express response object
 * @param {Array} items - Array of items
 * @param {Object} pagination - Pagination metadata
 * 
 * @example
 * sendPaginated(res, messages, {
 *   total: 150,
 *   hasMore: true,
 *   page: 2,
 *   limit: 50
 * });
 * // Returns: { success: true, data: { items: [...], pagination: {...} } }
 */
function sendPaginated(res, items, pagination = {}) {
  return sendSuccess(res, {
    items,
    pagination: {
      total: pagination.total || items.length,
      hasMore: pagination.hasMore || false,
      page: pagination.page || 1,
      limit: pagination.limit || items.length
    }
  });
}

module.exports = {
  sendSuccess,
  sendError,
  sendPaginated
};
