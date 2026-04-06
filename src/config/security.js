/**
 * Security Configuration
 * 
 * CORS, Helmet, and other security middleware configuration
 * 
 * @module config/security
 */

const helmet = require('helmet');
const cors = require('cors');

/**
 * CORS configuration
 */
const corsOptions = {
    // Allow requests from these origins
    origin: function (origin, callback) {
        const allowedOrigins = [
            process.env.CLIENT_URL || 'http://localhost:5173',
            process.env.CLIENT_URL_PROD || 'https://yourdomain.com',
            'http://localhost:3000',
            'http://localhost:5175',
            'http://localhost:5174'
        ];
        
        // Allow requests with no origin (mobile apps, Postman, etc.)
        if (!origin) return callback(null, true);
        
        // Allow configured origins + common local dev ports
        const devOrigins = process.env.NODE_ENV === 'development'
            ? ['http://localhost:3000', 'http://localhost:5173', 'http://localhost:5174', 'http://localhost:5175']
            : [];
        const allOrigins = [...allowedOrigins, ...devOrigins];
        
        if (allOrigins.indexOf(origin) !== -1) {
            callback(null, true);
        } else {
            callback(new Error('Not allowed by CORS'));
        }
    },
    
    // Allow credentials (cookies, authorization headers)
    credentials: true,
    
    // Allowed HTTP methods
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    
    // Allowed headers
    allowedHeaders: [
        'Content-Type',
        'Authorization',
        'X-Requested-With',
        'X-HTTP-Method-Override',
        'Accept',
        'Origin'
    ],
    
    // Exposed headers (accessible to client)
    exposedHeaders: [
        'X-RateLimit-Limit',
        'X-RateLimit-Remaining',
        'X-RateLimit-Reset',
        'Retry-After'
    ],
    
    // Preflight cache duration (in seconds)
    maxAge: 86400, // 24 hours
    
    // Success status for preflight requests
    optionsSuccessStatus: 204
};

/**
 * Helmet configuration
 * Helmet helps secure Express apps by setting various HTTP headers
 */
const helmetOptions = {
    // Content Security Policy
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
            scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"], // Adjust based on needs
            imgSrc: ["'self'", 'data:', 'https:', 'http:'],
            connectSrc: ["'self'", 'ws:', 'wss:', 'https:', 'http:'],
            fontSrc: ["'self'", 'https://fonts.gstatic.com'],
            objectSrc: ["'none'"],
            mediaSrc: ["'self'", 'https:', 'http:'],
            frameSrc: ["'none'"]
        }
    },
    
    // Cross-Origin-Embedder-Policy
    crossOriginEmbedderPolicy: false, // Set to true if needed
    
    // Cross-Origin-Opener-Policy
    crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
    
    // Cross-Origin-Resource-Policy
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    
    // DNS Prefetch Control
    dnsPrefetchControl: { allow: false },
    
    // Expect-CT
    expectCt: {
        maxAge: 86400,
        enforce: true
    },
    
    // Frameguard (X-Frame-Options)
    frameguard: { action: 'deny' },
    
    // Hide Powered By
    hidePoweredBy: true,
    
    // HSTS (HTTP Strict Transport Security)
    hsts: {
        maxAge: 31536000, // 1 year
        includeSubDomains: true,
        preload: true
    },
    
    // IE No Open
    ieNoOpen: true,
    
    // No Sniff (X-Content-Type-Options)
    noSniff: true,
    
    // Origin Agent Cluster
    originAgentCluster: true,
    
    // Permitted Cross-Domain Policies
    permittedCrossDomainPolicies: { permittedPolicies: 'none' },
    
    // Referrer Policy
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    
    // XSS Filter
    xssFilter: true
};

/**
 * Development-friendly Helmet configuration
 */
const helmetDevOptions = {
    contentSecurityPolicy: false, // Disable CSP in development
    crossOriginEmbedderPolicy: false,
    crossOriginOpenerPolicy: false,
    crossOriginResourcePolicy: false
};

/**
 * Get Helmet middleware based on environment
 */
const getHelmetMiddleware = () => {
    if (process.env.NODE_ENV === 'production') {
        return helmet(helmetOptions);
    } else {
        return helmet(helmetDevOptions);
    }
};

/**
 * Get CORS middleware
 */
const getCorsMiddleware = () => {
    return cors(corsOptions);
};

/**
 * Additional security headers middleware
 */
const additionalSecurityHeaders = (req, res, next) => {
    // Remove sensitive headers
    res.removeHeader('X-Powered-By');
    
    // Add custom security headers
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
    
    // Permissions Policy (formerly Feature Policy)
    res.setHeader('Permissions-Policy', 
        'geolocation=(), microphone=(), camera=(), payment=(), usb=(), magnetometer=(), gyroscope=(), accelerometer=()'
    );
    
    next();
};

/**
 * Prevent parameter pollution
 */
const preventParameterPollution = (req, res, next) => {
    // Convert array parameters to single values (take first value)
    const cleanParams = (obj) => {
        if (!obj) return obj;
        
        const cleaned = {};
        for (const [key, value] of Object.entries(obj)) {
            if (Array.isArray(value)) {
                // Take first value for most parameters
                // Whitelist parameters that should be arrays
                const arrayWhitelist = ['tags', 'participants', 'userIds', 'allowedViewers'];
                cleaned[key] = arrayWhitelist.includes(key) ? value : value[0];
            } else {
                cleaned[key] = value;
            }
        }
        return cleaned;
    };
    
    if (req.query) req.query = cleanParams(req.query);
    if (req.body) req.body = cleanParams(req.body);
    
    next();
};

/**
 * Trusted proxy configuration
 */
const configureTrustedProxy = (app) => {
    // Trust first proxy (for services like Heroku, AWS ELB, etc.)
    app.set('trust proxy', 1);
};

/**
 * Security middleware stack
 */
const securityMiddleware = [
    getHelmetMiddleware(),
    getCorsMiddleware(),
    additionalSecurityHeaders,
    preventParameterPollution
];

/**
 * Apply all security middleware to app
 */
const applySecurityMiddleware = (app) => {
    configureTrustedProxy(app);
    securityMiddleware.forEach(middleware => app.use(middleware));
};

module.exports = {
    corsOptions,
    helmetOptions,
    getCorsMiddleware,
    getHelmetMiddleware,
    additionalSecurityHeaders,
    preventParameterPollution,
    configureTrustedProxy,
    securityMiddleware,
    applySecurityMiddleware
};
