"""
Professional Python Logger with Redis Integration
==================================================

Features:
- Structured logging with JSON format
- Multiple handlers (console, file, rotating file, Redis)
- Different log levels per handler
- Contextual logging with extra fields
- Performance tracking
- Request ID tracking for distributed systems
- Redis pub/sub for centralized logging

Dependencies:
    pip install redis python-json-logger

Usage:
    from python_logger_example import get_logger, log_context
    
    logger = get_logger(__name__)
    logger.info("User logged in", extra={"user_id": 123, "ip": "192.168.1.1"})
    
    with log_context(request_id="abc-123"):
        logger.info("Processing request")
"""

import logging
import logging.handlers
import json
import sys
import os
from datetime import datetime
from pathlib import Path
from typing import Optional, Dict, Any
from contextvars import ContextVar
import traceback

try:
    import redis
    REDIS_AVAILABLE = True
except ImportError:
    REDIS_AVAILABLE = False
    print("Warning: redis not installed. Redis logging disabled.")

try:
    from pythonjsonlogger import jsonlogger
    JSON_LOGGER_AVAILABLE = True
except ImportError:
    JSON_LOGGER_AVAILABLE = False
    print("Warning: python-json-logger not installed. Using standard formatter.")


# ============================================================================
# CONFIGURATION
# ============================================================================

class LogConfig:
    """Centralized logging configuration"""
    
    # Log levels
    CONSOLE_LEVEL = logging.INFO
    FILE_LEVEL = logging.DEBUG
    REDIS_LEVEL = logging.WARNING
    
    # File paths
    LOG_DIR = Path.home() / "Desktop" / "logs"
    LOG_FILE = LOG_DIR / "app.log"
    ERROR_LOG_FILE = LOG_DIR / "error.log"
    
    # Rotation settings
    MAX_BYTES = 10 * 1024 * 1024  # 10MB
    BACKUP_COUNT = 5
    
    # Redis settings
    REDIS_HOST = os.getenv("REDIS_HOST", "localhost")
    REDIS_PORT = int(os.getenv("REDIS_PORT", 6379))
    REDIS_DB = int(os.getenv("REDIS_DB", 0))
    REDIS_CHANNEL = "app_logs"
    
    # Format
    JSON_FORMAT = True
    INCLUDE_HOSTNAME = True
    INCLUDE_PROCESS_INFO = True


# ============================================================================
# CONTEXT MANAGEMENT
# ============================================================================

# Context variables for request tracking
_request_id: ContextVar[Optional[str]] = ContextVar('request_id', default=None)
_user_id: ContextVar[Optional[str]] = ContextVar('user_id', default=None)
_session_id: ContextVar[Optional[str]] = ContextVar('session_id', default=None)


class LogContext:
    """Context manager for adding contextual information to logs"""
    
    def __init__(self, request_id=None, user_id=None, session_id=None, **kwargs):
        self.request_id = request_id
        self.user_id = user_id
        self.session_id = session_id
        self.extra = kwargs
        self.tokens = []
    
    def __enter__(self):
        if self.request_id:
            self.tokens.append((_request_id, _request_id.set(self.request_id)))
        if self.user_id:
            self.tokens.append((_user_id, _user_id.set(self.user_id)))
        if self.session_id:
            self.tokens.append((_session_id, _session_id.set(self.session_id)))
        return self
    
    def __exit__(self, exc_type, exc_val, exc_tb):
        for var, token in reversed(self.tokens):
            var.reset(token)


def log_context(**kwargs):
    """Convenience function for creating log context"""
    return LogContext(**kwargs)


# ============================================================================
# CUSTOM FORMATTERS
# ============================================================================

class ContextualFormatter(logging.Formatter):
    """Formatter that includes context variables"""
    
    def format(self, record):
        # Add context variables to record
        record.request_id = _request_id.get()
        record.user_id = _user_id.get()
        record.session_id = _session_id.get()
        
        # Add hostname and process info if configured
        if LogConfig.INCLUDE_HOSTNAME:
            import socket
            record.hostname = socket.gethostname()
        
        if LogConfig.INCLUDE_PROCESS_INFO:
            record.process_name = record.processName
            record.thread_name = record.threadName
        
        return super().format(record)


class CustomJsonFormatter(jsonlogger.JsonFormatter):
    """JSON formatter with context variables"""
    
    def add_fields(self, log_record, record, message_dict):
        super().add_fields(log_record, record, message_dict)
        
        # Add timestamp
        log_record['timestamp'] = datetime.utcnow().isoformat()
        
        # Add context variables
        if _request_id.get():
            log_record['request_id'] = _request_id.get()
        if _user_id.get():
            log_record['user_id'] = _user_id.get()
        if _session_id.get():
            log_record['session_id'] = _session_id.get()
        
        # Add hostname
        if LogConfig.INCLUDE_HOSTNAME:
            import socket
            log_record['hostname'] = socket.gethostname()
        
        # Add exception info if present
        if record.exc_info:
            log_record['exception'] = {
                'type': record.exc_info[0].__name__,
                'message': str(record.exc_info[1]),
                'traceback': traceback.format_exception(*record.exc_info)
            }


# ============================================================================
# REDIS HANDLER
# ============================================================================

class RedisHandler(logging.Handler):
    """Handler that publishes logs to Redis pub/sub"""
    
    def __init__(self, host=LogConfig.REDIS_HOST, port=LogConfig.REDIS_PORT, 
                 db=LogConfig.REDIS_DB, channel=LogConfig.REDIS_CHANNEL):
        super().__init__()
        
        if not REDIS_AVAILABLE:
            raise ImportError("redis package not installed")
        
        try:
            self.redis_client = redis.Redis(
                host=host,
                port=port,
                db=db,
                decode_responses=True,
                socket_connect_timeout=5
            )
            # Test connection
            self.redis_client.ping()
            self.channel = channel
            self.connected = True
        except Exception as e:
            print(f"Warning: Could not connect to Redis: {e}")
            self.connected = False
    
    def emit(self, record):
        if not self.connected:
            return
        
        try:
            # Format the log record
            log_entry = self.format(record)
            
            # Publish to Redis channel
            self.redis_client.publish(self.channel, log_entry)
            
            # Also store in a list for persistence (optional)
            key = f"logs:{record.levelname.lower()}:{datetime.now().strftime('%Y-%m-%d')}"
            self.redis_client.lpush(key, log_entry)
            self.redis_client.ltrim(key, 0, 999)  # Keep last 1000 logs
            self.redis_client.expire(key, 86400 * 7)  # Expire after 7 days
            
        except Exception as e:
            print(f"Error publishing log to Redis: {e}")


# ============================================================================
# LOGGER SETUP
# ============================================================================

def setup_logging(
    name: str = "app",
    console_level: int = LogConfig.CONSOLE_LEVEL,
    file_level: int = LogConfig.FILE_LEVEL,
    redis_level: int = LogConfig.REDIS_LEVEL,
    enable_redis: bool = True,
    enable_file: bool = True
) -> logging.Logger:
    """
    Setup comprehensive logging with multiple handlers
    
    Args:
        name: Logger name
        console_level: Console log level
        file_level: File log level
        redis_level: Redis log level
        enable_redis: Enable Redis handler
        enable_file: Enable file handlers
    
    Returns:
        Configured logger instance
    """
    
    # Create logger
    logger = logging.getLogger(name)
    logger.setLevel(logging.DEBUG)  # Capture all levels, handlers will filter
    
    # Remove existing handlers to avoid duplicates
    logger.handlers.clear()
    
    # Create log directory
    if enable_file:
        LogConfig.LOG_DIR.mkdir(parents=True, exist_ok=True)
    
    # ========================================================================
    # CONSOLE HANDLER - Colored output for development
    # ========================================================================
    console_handler = logging.StreamHandler(sys.stdout)
    console_handler.setLevel(console_level)
    
    if LogConfig.JSON_FORMAT and JSON_LOGGER_AVAILABLE:
        console_formatter = CustomJsonFormatter(
            '%(timestamp)s %(name)s %(levelname)s %(message)s'
        )
    else:
        console_formatter = ContextualFormatter(
            fmt='%(asctime)s [%(levelname)s] %(name)s - %(message)s '
                '[req:%(request_id)s user:%(user_id)s]',
            datefmt='%Y-%m-%d %H:%M:%S'
        )
    
    console_handler.setFormatter(console_formatter)
    logger.addHandler(console_handler)
    
    # ========================================================================
    # FILE HANDLER - Rotating file for all logs
    # ========================================================================
    if enable_file:
        file_handler = logging.handlers.RotatingFileHandler(
            LogConfig.LOG_FILE,
            maxBytes=LogConfig.MAX_BYTES,
            backupCount=LogConfig.BACKUP_COUNT
        )
        file_handler.setLevel(file_level)
        
        if JSON_LOGGER_AVAILABLE:
            file_formatter = CustomJsonFormatter()
        else:
            file_formatter = ContextualFormatter(
                fmt='%(asctime)s [%(levelname)s] %(name)s - %(message)s '
                    '[req:%(request_id)s user:%(user_id)s] '
                    '(%(filename)s:%(lineno)d)',
                datefmt='%Y-%m-%d %H:%M:%S'
            )
        
        file_handler.setFormatter(file_formatter)
        logger.addHandler(file_handler)
        
        # ====================================================================
        # ERROR FILE HANDLER - Separate file for errors only
        # ====================================================================
        error_handler = logging.handlers.RotatingFileHandler(
            LogConfig.ERROR_LOG_FILE,
            maxBytes=LogConfig.MAX_BYTES,
            backupCount=LogConfig.BACKUP_COUNT
        )
        error_handler.setLevel(logging.ERROR)
        error_handler.setFormatter(file_formatter)
        logger.addHandler(error_handler)
    
    # ========================================================================
    # REDIS HANDLER - Centralized logging
    # ========================================================================
    if enable_redis and REDIS_AVAILABLE:
        try:
            redis_handler = RedisHandler()
            redis_handler.setLevel(redis_level)
            
            if JSON_LOGGER_AVAILABLE:
                redis_formatter = CustomJsonFormatter()
            else:
                redis_formatter = ContextualFormatter()
            
            redis_handler.setFormatter(redis_formatter)
            logger.addHandler(redis_handler)
            
            logger.info("Redis logging enabled", extra={"redis_channel": LogConfig.REDIS_CHANNEL})
        except Exception as e:
            logger.warning(f"Could not enable Redis logging: {e}")
    
    return logger


# ============================================================================
# CONVENIENCE FUNCTIONS
# ============================================================================

def get_logger(name: str = None) -> logging.Logger:
    """
    Get or create a logger with standard configuration
    
    Args:
        name: Logger name (usually __name__)
    
    Returns:
        Configured logger instance
    """
    if name is None:
        name = "app"
    
    # Check if logger already configured
    logger = logging.getLogger(name)
    if logger.handlers:
        return logger
    
    return setup_logging(name)


# ============================================================================
# USAGE EXAMPLES
# ============================================================================

def example_basic_logging():
    """Example 1: Basic logging"""
    logger = get_logger("example.basic")
    
    logger.debug("Debug message - detailed information")
    logger.info("Info message - general information")
    logger.warning("Warning message - something unexpected")
    logger.error("Error message - something failed")
    logger.critical("Critical message - system failure")


def example_contextual_logging():
    """Example 2: Logging with context"""
    logger = get_logger("example.contextual")
    
    # Simulate a web request
    with log_context(request_id="req-12345", user_id="user-789", session_id="sess-abc"):
        logger.info("User login attempt")
        logger.info("Validating credentials")
        logger.info("Login successful")


def example_structured_logging():
    """Example 3: Structured logging with extra fields"""
    logger = get_logger("example.structured")
    
    # Log with additional structured data
    logger.info(
        "User action performed",
        extra={
            "action": "purchase",
            "product_id": "prod-123",
            "amount": 99.99,
            "currency": "USD",
            "payment_method": "credit_card"
        }
    )


def example_exception_logging():
    """Example 4: Exception logging"""
    logger = get_logger("example.exceptions")
    
    try:
        result = 10 / 0
    except Exception as e:
        logger.error(
            "Division error occurred",
            exc_info=True,  # Includes full traceback
            extra={"operation": "division", "dividend": 10, "divisor": 0}
        )


def example_performance_logging():
    """Example 5: Performance tracking"""
    import time
    logger = get_logger("example.performance")
    
    start_time = time.time()
    
    # Simulate some work
    time.sleep(0.1)
    
    duration = time.time() - start_time
    logger.info(
        "Operation completed",
        extra={
            "operation": "data_processing",
            "duration_ms": round(duration * 1000, 2),
            "records_processed": 1000
        }
    )


def example_api_request_logging():
    """Example 6: API request logging pattern"""
    logger = get_logger("example.api")
    
    # Simulate API request
    request_data = {
        "method": "POST",
        "endpoint": "/api/users",
        "user_agent": "Mozilla/5.0",
        "ip_address": "192.168.1.100"
    }
    
    with log_context(request_id="req-67890"):
        logger.info("API request received", extra=request_data)
        
        try:
            # Simulate processing
            logger.debug("Validating request payload")
            logger.debug("Querying database")
            
            response_data = {
                "status_code": 201,
                "response_time_ms": 45,
                "user_id": "user-new-123"
            }
            
            logger.info("API request completed", extra=response_data)
            
        except Exception as e:
            logger.error(
                "API request failed",
                exc_info=True,
                extra={"status_code": 500}
            )


def example_redis_subscriber():
    """Example 7: Redis log subscriber (run in separate process)"""
    if not REDIS_AVAILABLE:
        print("Redis not available")
        return
    
    try:
        r = redis.Redis(
            host=LogConfig.REDIS_HOST,
            port=LogConfig.REDIS_PORT,
            db=LogConfig.REDIS_DB,
            decode_responses=True
        )
        
        pubsub = r.pubsub()
        pubsub.subscribe(LogConfig.REDIS_CHANNEL)
        
        print(f"Listening for logs on Redis channel: {LogConfig.REDIS_CHANNEL}")
        print("Press Ctrl+C to stop\n")
        
        for message in pubsub.listen():
            if message['type'] == 'message':
                log_data = message['data']
                print(f"[REDIS LOG] {log_data}")
                
    except KeyboardInterrupt:
        print("\nStopped listening")
    except Exception as e:
        print(f"Error: {e}")


# ============================================================================
# ADVANCED PATTERNS
# ============================================================================

class LoggerAdapter(logging.LoggerAdapter):
    """Custom adapter for adding default context to all logs"""
    
    def process(self, msg, kwargs):
        # Add default extra fields
        extra = kwargs.get('extra', {})
        
        # Add context variables
        if _request_id.get():
            extra['request_id'] = _request_id.get()
        if _user_id.get():
            extra['user_id'] = _user_id.get()
        if _session_id.get():
            extra['session_id'] = _session_id.get()
        
        # Merge with adapter's extra
        extra.update(self.extra)
        kwargs['extra'] = extra
        
        return msg, kwargs


def get_adapter(name: str, **default_extra) -> LoggerAdapter:
    """Get logger adapter with default extra fields"""
    logger = get_logger(name)
    return LoggerAdapter(logger, default_extra)


# ============================================================================
# DECORATORS
# ============================================================================

def log_function_call(logger: logging.Logger = None):
    """Decorator to log function calls with arguments and timing"""
    import functools
    import time
    
    def decorator(func):
        nonlocal logger
        if logger is None:
            logger = get_logger(func.__module__)
        
        @functools.wraps(func)
        def wrapper(*args, **kwargs):
            func_name = func.__name__
            
            logger.debug(
                f"Calling {func_name}",
                extra={
                    "function": func_name,
                    "args_count": len(args),
                    "kwargs_keys": list(kwargs.keys())
                }
            )
            
            start_time = time.time()
            
            try:
                result = func(*args, **kwargs)
                duration = time.time() - start_time
                
                logger.debug(
                    f"{func_name} completed",
                    extra={
                        "function": func_name,
                        "duration_ms": round(duration * 1000, 2),
                        "success": True
                    }
                )
                
                return result
                
            except Exception as e:
                duration = time.time() - start_time
                
                logger.error(
                    f"{func_name} failed",
                    exc_info=True,
                    extra={
                        "function": func_name,
                        "duration_ms": round(duration * 1000, 2),
                        "success": False,
                        "error_type": type(e).__name__
                    }
                )
                raise
        
        return wrapper
    return decorator


# ============================================================================
# UTILITY FUNCTIONS
# ============================================================================

def log_dict(logger: logging.Logger, level: int, message: str, data: Dict[str, Any]):
    """Log a dictionary with pretty formatting"""
    logger.log(level, f"{message}\n{json.dumps(data, indent=2)}")


def log_list(logger: logging.Logger, level: int, message: str, items: list):
    """Log a list with formatting"""
    logger.log(level, f"{message} ({len(items)} items)")
    for i, item in enumerate(items, 1):
        logger.log(level, f"  {i}. {item}")


# ============================================================================
# MAIN EXAMPLE
# ============================================================================

if __name__ == "__main__":
    print("=" * 80)
    print("Python Logger Examples")
    print("=" * 80)
    print()
    
    # Create logs directory
    LogConfig.LOG_DIR.mkdir(parents=True, exist_ok=True)
    
    print(f"Logs will be saved to: {LogConfig.LOG_DIR}")
    print()
    
    # Run examples
    print("1. Basic Logging")
    print("-" * 80)
    example_basic_logging()
    print()
    
    print("2. Contextual Logging")
    print("-" * 80)
    example_contextual_logging()
    print()
    
    print("3. Structured Logging")
    print("-" * 80)
    example_structured_logging()
    print()
    
    print("4. Exception Logging")
    print("-" * 80)
    example_exception_logging()
    print()
    
    print("5. Performance Logging")
    print("-" * 80)
    example_performance_logging()
    print()
    
    print("6. API Request Logging")
    print("-" * 80)
    example_api_request_logging()
    print()
    
    # Decorator example
    print("7. Function Call Logging (Decorator)")
    print("-" * 80)
    
    @log_function_call()
    def calculate_total(items, tax_rate=0.1):
        """Example function with logging decorator"""
        subtotal = sum(items)
        tax = subtotal * tax_rate
        return subtotal + tax
    
    result = calculate_total([10, 20, 30], tax_rate=0.15)
    print(f"Result: {result}")
    print()
    
    print("=" * 80)
    print(f"Check logs at: {LogConfig.LOG_DIR}")
    print("=" * 80)
    
    # To run Redis subscriber, uncomment:
    # example_redis_subscriber()
