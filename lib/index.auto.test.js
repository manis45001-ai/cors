const cors = require('./index');

jest.mock('object-assign');
jest.mock('vary');

const assign = require('object-assign');
const vary = require('vary');

describe('cors middleware', () => {
  let mockReq, mockRes, mockNext;

  beforeEach(() => {
    mockReq = {
      method: 'GET',
      headers: { origin: 'http://example.com' }
    };
    mockRes = {
      setHeader: jest.fn(),
      getHeader: jest.fn().mockReturnValue(''),
      end: jest.fn(),
      statusCode: 200
    };
    mockNext = jest.fn();
    assign.mockImplementation((...args) => Object.assign(...args));
    vary.mockImplementation((res, header) => {
      mockRes.setHeader('Vary', header);
    });
  });

  test('should be a function', () => {
    expect(typeof cors).toBe('function');
  });

  test('should return middleware function', () => {
    const middleware = cors();
    expect(typeof middleware).toBe('function');
  });

  describe('default options', () => {
    test('should set default headers for GET request', (done) => {
      const middleware = cors();
      middleware(mockReq, mockRes, (err) => {
        expect(err).toBeUndefined();
        expect(mockRes.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Origin', '*');
        done();
      });
    });

    test('should handle OPTIONS request', (done) => {
      mockReq.method = 'OPTIONS';
      const middleware = cors();
      middleware(mockReq, mockRes, (err) => {
        expect(err).toBeUndefined();
        expect(mockRes.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Origin', '*');
        expect(mockRes.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Methods', 'GET,HEAD,PUT,PATCH,POST,DELETE');
        expect(mockRes.setHeader).toHaveBeenCalledWith('Content-Length', '0');
        expect(mockRes.end).toHaveBeenCalled();
        expect(mockRes.statusCode).toBe(204);
        done();
      });
    });
  });

  describe('custom origin', () => {
    test('should set fixed origin', (done) => {
      const middleware = cors({ origin: 'http://custom.com' });
      middleware(mockReq, mockRes, (err) => {
        expect(err).toBeUndefined();
        expect(mockRes.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Origin', 'http://custom.com');
        expect(mockRes.setHeader).toHaveBeenCalledWith('Vary', 'Origin');
        done();
      });
    });

    test('should reject invalid origin', (done) => {
      const middleware = cors({ origin: 'http://invalid.com' });
      mockReq.headers.origin = 'http://wrong.com';
      middleware(mockReq, mockRes, (err) => {
        expect(err).toBeUndefined();
        expect(mockRes.setHeader).not.toHaveBeenCalledWith('Access-Control-Allow-Origin', 'http://wrong.com');
        done();
      });
    });

    test('should allow array of origins', (done) => {
      const middleware = cors({ origin: ['http://example.com', 'http://allowed.com'] });
      middleware(mockReq, mockRes, (err) => {
        expect(err).toBeUndefined();
        expect(mockRes.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Origin', 'http://example.com');
        expect(mockRes.setHeader).toHaveBeenCalledWith('Vary', 'Origin');
        done();
      });
    });

    test('should allow regex origin', (done) => {
      const middleware = cors({ origin: /http:\/\/example\.com/ });
      middleware(mockReq, mockRes, (err) => {
        expect(err).toBeUndefined();
        expect(mockRes.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Origin', 'http://example.com');
        expect(mockRes.setHeader).toHaveBeenCalledWith('Vary', 'Origin');
        done();
      });
    });

    test('should handle origin function callback', (done) => {
      const originCallback = jest.fn().mockImplementation((origin, cb) => {
        cb(null, origin === 'http://example.com' ? 'http://allowed.com' : false);
      });
      
      const middleware = cors({ origin: originCallback });
      middleware(mockReq, mockRes, (err) => {
        expect(err).toBeUndefined();
        expect(originCallback).toHaveBeenCalledWith('http://example.com', expect.any(Function));
        expect(mockRes.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Origin', 'http://allowed.com');
        expect(mockRes.setHeader).toHaveBeenCalledWith('Vary', 'Origin');
        done();
      });
    });

    test('should handle origin function callback error', (done) => {
      const originCallback = jest.fn().mockImplementation((origin, cb) => {
        cb(new Error('Origin denied'));
      });
      
      const middleware = cors({ origin: originCallback });
      middleware(mockReq, mockRes, (err) => {
        expect(err).toBeDefined();
        expect(err.message).toContain('Origin denied');
        done();
      });
    });
  });

  describe('custom methods', () => {
    test('should set custom methods as string', (done) => {
      const middleware = cors({ methods: 'GET,POST' });
      mockReq.method = 'OPTIONS';
      middleware(mockReq, mockRes, (err) => {
        expect(err).toBeUndefined();
        expect(mockRes.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Methods', 'GET,POST');
        done();
      });
    });

    test('should set custom methods as array', (done) => {
      const middleware = cors({ methods: ['GET', 'POST'] });
      mockReq.method = 'OPTIONS';
      middleware(mockReq, mockRes, (err) => {
        expect(err).toBeUndefined();
        expect(mockRes.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Methods', 'GET,POST');
        done();
      });
    });
  });

  describe('credentials', () => {
    test('should set credentials header when enabled', (done) => {
      const middleware = cors({ credentials: true });
      middleware(mockReq, mockRes, (err) => {
        expect(err).toBeUndefined();
        expect(mockRes.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Credentials', 'true');
        done();
      });
    });

    test('should not set credentials header when disabled', (done) => {
      const middleware = cors({ credentials: false });
      middleware(mockReq, mockRes, (err) => {
        expect(err).toBeUndefined();
        expect(mockRes.setHeader).not.toHaveBeenCalledWith('Access-Control-Allow-Credentials', 'true');
        done();
      });
    });
  });

  describe('preflight handling', () => {
    test('should continue with preflight when enabled', (done) => {
      const middleware = cors({ preflightContinue: true });
      mockReq.method = 'OPTIONS';
      middleware(mockReq, mockRes, (err) => {
        expect(err).toBeUndefined();
        expect(mockRes.end).not.toHaveBeenCalled();
        expect(mockNext).toHaveBeenCalled();
        done();
      });
    });

    test('should use custom success status', (done) => {
      const middleware = cors({ optionsSuccessStatus: 200 });
      mockReq.method = 'OPTIONS';
      middleware(mockReq, mockRes, (err) => {
        expect(err).toBeUndefined();
        expect(mockRes.statusCode).toBe(200);
        done();
      });
    });
  });

  describe('allowed headers', () => {
    test('should reflect request headers when not specified', (done) => {
      mockReq.headers['access-control-request-headers'] = 'X-Custom-Header';
      const middleware = cors();
      mockReq.method = 'OPTIONS';
      middleware(mockReq, mockRes, (err) => {
        expect(err).toBeUndefined();
        expect(mockRes.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Headers', 'X-Custom-Header');
        expect(mockRes.setHeader).toHaveBeenCalledWith('Vary', 'Access-Control-Request-Headers');
        done();
      });
    });

    test('should set custom allowed headers', (done) => {
      const middleware = cors({ allowedHeaders: ['X-Custom', 'Content-Type'] });
      mockReq.method = 'OPTIONS';
      middleware(mockReq, mockRes, (err) => {
        expect(err).toBeUndefined();
        expect(mockRes.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Headers', 'X-Custom,Content-Type');
        done();
      });
    });
  });

  describe('exposed headers', () => {
    test('should set exposed headers', (done) => {
      const middleware = cors({ exposedHeaders: ['X-Response-Header'] });
      middleware(mockReq, mockRes, (err) => {
        expect(err).toBeUndefined();
        expect(mockRes.setHeader).toHaveBeenCalledWith('Access-Control-Expose-Headers', 'X-Response-Header');
        done();
      });
    });

    test('should not set exposed headers when not specified', (done) => {
      const middleware = cors();
      middleware(mockReq, mockRes, (err) => {
        expect(err).toBeUndefined();
        expect(mockRes.setHeader).not.toHaveBeenCalledWith('Access-Control-Expose-Headers', expect.any(String));
        done();
      });
    });
  });

  describe('max age', () => {
    test('should set max age', (done) => {
      const middleware = cors({ maxAge: 86400 });
      mockReq.method = 'OPTIONS';
      middleware(mockReq, mockRes, (err) => {
        expect(err).toBeUndefined();
        expect(mockRes.setHeader).toHaveBeenCalledWith('Access-Control-Max-Age', '86400');
        done();
      });
    });

    test('should not set max age when not specified', (done) => {
      const middleware = cors();
      mockReq.method = 'OPTIONS';
      middleware(mockReq, mockRes, (err) => {
        expect(err).toBeUndefined();
        expect(mockRes.setHeader).not.toHaveBeenCalledWith('Access-Control-Max-Age', expect.any(String));
        done();
      });
    });
  });

  describe('options callback', () => {
    test('should handle async options callback', (done) => {
      const optionsCallback = jest.fn().mockImplementation((req, cb) => {
        setTimeout(() => cb(null, { origin: 'http://async.com' }), 10);
      });
      
      const middleware = cors(optionsCallback);
      middleware(mockReq, mockRes, (err) => {
        expect(err).toBeUndefined();
        expect(mockRes.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Origin', 'http://async.com');
        done();
      });
    });

    test('should handle options callback error', (done) => {
      const optionsCallback = jest.fn().mockImplementation((req, cb) => {
        cb(new Error('Options error'));
      });
      
      const middleware = cors(optionsCallback);
      middleware(mockReq, mockRes, (err) => {
        expect(err).toBeDefined();
        expect(err.message).toContain('Options error');
        done();
      });
    });
  });

  describe('edge cases', () => {
    test('should handle missing origin header', (done) => {
      delete mockReq.headers.origin;
      const middleware = cors({ origin: 'http://fixed.com' });
      middleware(mockReq, mockRes, (err) => {
        expect(err).toBeUndefined();
        expect(mockRes.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Origin', 'http://fixed.com');
        done();
      });
    });

    test('should handle empty origin string', (done) => {
      mockReq.headers.origin = '';
      const middleware = cors({ origin: 'http://fixed.com' });
      middleware(mockReq, mockRes, (err) => {
        expect(err).toBeUndefined();
        expect(mockRes.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Origin', 'http://fixed.com');
        done();
      });
    });

    test('should handle null origin', (done) => {
      const middleware = cors({ origin: null });
      middleware(mockReq, mockRes, (err) => {
        expect(err).toBeUndefined();
        expect(mockRes.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Origin', '*');
        done();
      });
    });

    test('should handle undefined origin', (done) => {
      const middleware = cors({ origin: undefined });
      middleware(mockReq, mockRes, (err) => {
        expect(err).toBeUndefined();
        expect(mockRes.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Origin', '*');
        done();
      });
    });
  });
});
