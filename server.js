// A hardened, zero-dependency local web server for TrendNest
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PORT) || 5500;
const HOST = '127.0.0.1';
const ROOT_DIR = path.resolve(__dirname);

// Strictly allowlist public files that may be served
const ALLOWED_FILES = new Set([
  '/index.html',
  '/products.html',
  '/checkout.html',
  '/style.css',
  '/app.js',
  '/script.js',
  '/products.js',
  '/checkout.js',
  '/firebase-config.js',
  '/favicon.ico'
]);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.ico': 'image/x-icon'
};

// Strict Content Security Policy (no unsafe-inline scripts)
const CSP_HEADER = [
  "default-src 'self'",
  "script-src 'self' https://www.gstatic.com https://apis.google.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' https://images.unsplash.com data:",
  "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com https://*.firebaseapp.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firestore.googleapis.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'"
].join('; ');

const SECURITY_HEADERS = {
  'Content-Security-Policy': CSP_HEADER,
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'X-Download-Options': 'noopen',
  'X-Permitted-Cross-Domain-Policies': 'none',
  'Cache-Control': 'no-store, no-cache, must-revalidate, private'
};

// Lightweight in-memory sliding-window rate limiter (120 req / min per IP, capped map size)
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 120;
const RATE_LIMIT_MAX_KEYS = 1000;
const requestLog = new Map();

function isRateLimited(ip) {
  const now = Date.now();
  if (!requestLog.has(ip) && requestLog.size >= RATE_LIMIT_MAX_KEYS) {
    // Evict oldest tracked key to prevent unbounded memory growth
    const oldestKey = requestLog.keys().next().value;
    if (oldestKey !== undefined) requestLog.delete(oldestKey);
  }
  const timestamps = requestLog.get(ip) || [];
  const recent = timestamps.filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
    requestLog.set(ip, recent);
    return true;
  }
  recent.push(now);
  requestLog.set(ip, recent);
  return false;
}

// Periodically prune stale IP entries
setInterval(() => {
  const now = Date.now();
  for (const [ip, timestamps] of requestLog.entries()) {
    const recent = timestamps.filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
    if (recent.length === 0) {
      requestLog.delete(ip);
    } else {
      requestLog.set(ip, recent);
    }
  }
}, RATE_LIMIT_WINDOW_MS).unref();

function sendError(res, statusCode, message) {
  res.writeHead(statusCode, {
    ...SECURITY_HEADERS,
    'Content-Type': 'text/plain; charset=utf-8'
  });
  res.end(message);
}

const server = http.createServer((req, res) => {
  const clientIp = req.socket.remoteAddress || 'unknown';

  // 1. Rate limiting
  if (isRateLimited(clientIp)) {
    res.setHeader('Retry-After', '60');
    return sendError(res, 429, '429 Too Many Requests');
  }

  // 2. Allow only safe read-only HTTP methods
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return sendError(res, 405, '405 Method Not Allowed');
  }

  // 3. Reject missing or overly long URLs
  if (!req.url || req.url.length > 2048) {
    return sendError(res, 400, '400 Bad Request');
  }

  // 4. Parse pathname safely and decode URI components
  let decodedPath;
  try {
    const rawPathname = req.url.split('?')[0];
    decodedPath = decodeURIComponent(rawPathname);
  } catch {
    return sendError(res, 400, '400 Bad Request');
  }

  // 5. Block null bytes, backslashes, and dot-dot traversal sequences
  if (
    decodedPath.includes('\0') ||
    decodedPath.includes('\\') ||
    decodedPath.includes('..') ||
    decodedPath.startsWith('/.')
  ) {
    return sendError(res, 403, '403 Forbidden');
  }

  const reqPath = decodedPath === '/' ? '/index.html' : decodedPath;

  // 6. Enforce explicit public file allowlist
  if (!ALLOWED_FILES.has(reqPath)) {
    return sendError(res, 404, '404 Not Found');
  }

  // 7. Canonicalize and verify resolved path stays strictly inside ROOT_DIR
  const safeRelative = reqPath.slice(1);
  const filePath = path.resolve(ROOT_DIR, safeRelative);
  if (!filePath.startsWith(ROOT_DIR + path.sep)) {
    return sendError(res, 403, '403 Forbidden');
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext];
  if (!contentType) {
    return sendError(res, 403, '403 Forbidden');
  }

  fs.stat(filePath, (statErr, stats) => {
    if (statErr || !stats.isFile()) {
      return sendError(res, 404, '404 Not Found');
    }

    fs.readFile(filePath, (readErr, content) => {
      if (readErr) {
        // Never leak internal error codes or stack traces to clients
        return sendError(res, 500, '500 Internal Server Error');
      }

      const headers = {
        ...SECURITY_HEADERS,
        'Content-Type': contentType,
        'Content-Length': content.length
      };

      res.writeHead(200, headers);
      if (req.method === 'HEAD') {
        res.end();
      } else {
        res.end(content);
      }
    });
  });
});

server.listen(PORT, HOST, () => {
  console.log(`TrendNest hardened local server running at http://localhost:${PORT}/`);
});
