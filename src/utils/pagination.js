/**
 * Pagination Utility
 * 
 * Helper functions for paginating database queries
 * 
 * @module utils/pagination
 */

/**
 * Pagination options
 * @typedef {Object} PaginationOptions
 * @property {number} page - Current page number (1-indexed)
 * @property {number} limit - Items per page
 * @property {string} sortBy - Field to sort by
 * @property {string} sortOrder - Sort order ('asc' or 'desc')
 */

/**
 * Pagination result
 * @typedef {Object} PaginationResult
 * @property {Array} data - Paginated data
 * @property {Object} pagination - Pagination metadata
 * @property {number} pagination.currentPage - Current page number
 * @property {number} pagination.totalPages - Total number of pages
 * @property {number} pagination.totalItems - Total number of items
 * @property {number} pagination.itemsPerPage - Items per page
 * @property {boolean} pagination.hasNextPage - Whether there is a next page
 * @property {boolean} pagination.hasPrevPage - Whether there is a previous page
 * @property {number|null} pagination.nextPage - Next page number or null
 * @property {number|null} pagination.prevPage - Previous page number or null
 */

/**
 * Default pagination options
 */
const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;
const DEFAULT_SORT_ORDER = 'desc';

/**
 * Parse pagination parameters from request query
 * @param {Object} query - Request query object
 * @returns {PaginationOptions} Parsed pagination options
 */
const parsePaginationParams = (query) => {
    const page = Math.max(1, parseInt(query.page) || DEFAULT_PAGE);
    const limit = Math.min(MAX_LIMIT, Math.max(1, parseInt(query.limit) || DEFAULT_LIMIT));
    const sortBy = query.sortBy || 'createdAt';
    const sortOrder = query.sortOrder === 'asc' ? 'asc' : DEFAULT_SORT_ORDER;
    
    return { page, limit, sortBy, sortOrder };
};

/**
 * Calculate skip value for pagination
 * @param {number} page - Page number
 * @param {number} limit - Items per page
 * @returns {number} Number of items to skip
 */
const calculateSkip = (page, limit) => {
    return (page - 1) * limit;
};

/**
 * Calculate total pages
 * @param {number} totalItems - Total number of items
 * @param {number} limit - Items per page
 * @returns {number} Total number of pages
 */
const calculateTotalPages = (totalItems, limit) => {
    return Math.ceil(totalItems / limit);
};

/**
 * Build pagination metadata
 * @param {number} page - Current page
 * @param {number} limit - Items per page
 * @param {number} totalItems - Total number of items
 * @returns {Object} Pagination metadata
 */
const buildPaginationMeta = (page, limit, totalItems) => {
    const totalPages = calculateTotalPages(totalItems, limit);
    const hasNextPage = page < totalPages;
    const hasPrevPage = page > 1;
    
    return {
        currentPage: page,
        totalPages,
        totalItems,
        itemsPerPage: limit,
        hasNextPage,
        hasPrevPage,
        nextPage: hasNextPage ? page + 1 : null,
        prevPage: hasPrevPage ? page - 1 : null
    };
};

/**
 * Paginate Mongoose query
 * @param {Object} model - Mongoose model
 * @param {Object} query - Query conditions
 * @param {PaginationOptions} options - Pagination options
 * @returns {Promise<PaginationResult>} Paginated result
 */
const paginateQuery = async (model, query = {}, options = {}) => {
    const { page, limit, sortBy, sortOrder } = {
        page: options.page || DEFAULT_PAGE,
        limit: options.limit || DEFAULT_LIMIT,
        sortBy: options.sortBy || 'createdAt',
        sortOrder: options.sortOrder || DEFAULT_SORT_ORDER
    };
    
    const skip = calculateSkip(page, limit);
    const sort = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };
    
    // Execute query with pagination
    const [data, totalItems] = await Promise.all([
        model.find(query)
            .sort(sort)
            .skip(skip)
            .limit(limit)
            .lean(),
        model.countDocuments(query)
    ]);
    
    const pagination = buildPaginationMeta(page, limit, totalItems);
    
    return { data, pagination };
};

/**
 * Paginate Mongoose query with populate
 * @param {Object} model - Mongoose model
 * @param {Object} query - Query conditions
 * @param {PaginationOptions} options - Pagination options
 * @param {Array|Object} populate - Fields to populate
 * @returns {Promise<PaginationResult>} Paginated result
 */
const paginateQueryWithPopulate = async (model, query = {}, options = {}, populate = []) => {
    const { page, limit, sortBy, sortOrder } = {
        page: options.page || DEFAULT_PAGE,
        limit: options.limit || DEFAULT_LIMIT,
        sortBy: options.sortBy || 'createdAt',
        sortOrder: options.sortOrder || DEFAULT_SORT_ORDER
    };
    
    const skip = calculateSkip(page, limit);
    const sort = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };
    
    // Build query
    let queryBuilder = model.find(query)
        .sort(sort)
        .skip(skip)
        .limit(limit);
    
    // Add populate
    if (Array.isArray(populate)) {
        populate.forEach(pop => {
            queryBuilder = queryBuilder.populate(pop);
        });
    } else if (populate) {
        queryBuilder = queryBuilder.populate(populate);
    }
    
    // Execute query
    const [data, totalItems] = await Promise.all([
        queryBuilder.lean(),
        model.countDocuments(query)
    ]);
    
    const pagination = buildPaginationMeta(page, limit, totalItems);
    
    return { data, pagination };
};

/**
 * Paginate array (for in-memory pagination)
 * @param {Array} array - Array to paginate
 * @param {number} page - Page number
 * @param {number} limit - Items per page
 * @returns {PaginationResult} Paginated result
 */
const paginateArray = (array, page = DEFAULT_PAGE, limit = DEFAULT_LIMIT) => {
    const totalItems = array.length;
    const skip = calculateSkip(page, limit);
    const data = array.slice(skip, skip + limit);
    const pagination = buildPaginationMeta(page, limit, totalItems);
    
    return { data, pagination };
};

/**
 * Cursor-based pagination (for real-time feeds)
 * @param {Object} model - Mongoose model
 * @param {Object} query - Query conditions
 * @param {Object} options - Pagination options
 * @param {string} options.cursor - Cursor value (ID of last item)
 * @param {number} options.limit - Items per page
 * @param {string} options.sortBy - Field to sort by
 * @param {string} options.sortOrder - Sort order
 * @returns {Promise<Object>} Cursor-based result
 */
const paginateCursor = async (model, query = {}, options = {}) => {
    const {
        cursor,
        limit = DEFAULT_LIMIT,
        sortBy = 'createdAt',
        sortOrder = DEFAULT_SORT_ORDER
    } = options;
    
    // Build query with cursor
    const cursorQuery = { ...query };
    if (cursor) {
        const cursorDoc = await model.findById(cursor);
        if (cursorDoc) {
            const cursorValue = cursorDoc[sortBy];
            cursorQuery[sortBy] = sortOrder === 'asc' 
                ? { $gt: cursorValue }
                : { $lt: cursorValue };
        }
    }
    
    const sort = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };
    
    // Fetch one extra to check if there are more items
    const data = await model.find(cursorQuery)
        .sort(sort)
        .limit(limit + 1)
        .lean();
    
    const hasMore = data.length > limit;
    const items = hasMore ? data.slice(0, limit) : data;
    const nextCursor = hasMore ? items[items.length - 1]._id : null;
    
    return {
        data: items,
        cursor: {
            next: nextCursor,
            hasMore
        }
    };
};

/**
 * Build pagination links
 * @param {string} baseUrl - Base URL
 * @param {number} page - Current page
 * @param {number} totalPages - Total pages
 * @param {Object} queryParams - Additional query parameters
 * @returns {Object} Pagination links
 */
const buildPaginationLinks = (baseUrl, page, totalPages, queryParams = {}) => {
    const buildUrl = (pageNum) => {
        const params = new URLSearchParams({ ...queryParams, page: pageNum });
        return `${baseUrl}?${params.toString()}`;
    };
    
    const links = {
        self: buildUrl(page),
        first: buildUrl(1),
        last: buildUrl(totalPages)
    };
    
    if (page > 1) {
        links.prev = buildUrl(page - 1);
    }
    
    if (page < totalPages) {
        links.next = buildUrl(page + 1);
    }
    
    return links;
};

/**
 * Validate pagination parameters
 * @param {number} page - Page number
 * @param {number} limit - Items per page
 * @throws {Error} If parameters are invalid
 */
const validatePaginationParams = (page, limit) => {
    if (page < 1) {
        throw new Error('Page number must be greater than 0');
    }
    
    if (limit < 1) {
        throw new Error('Limit must be greater than 0');
    }
    
    if (limit > MAX_LIMIT) {
        throw new Error(`Limit cannot exceed ${MAX_LIMIT}`);
    }
};

module.exports = {
    parsePaginationParams,
    calculateSkip,
    calculateTotalPages,
    buildPaginationMeta,
    paginateQuery,
    paginateQueryWithPopulate,
    paginateArray,
    paginateCursor,
    buildPaginationLinks,
    validatePaginationParams,
    DEFAULT_PAGE,
    DEFAULT_LIMIT,
    MAX_LIMIT
};
