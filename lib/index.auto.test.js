const middlewareWrapper = require("./index");

const mockReq = (method, headers = {}) => ({
  method,
  headers,
  getHeader: jest.fn().mockReturnValue(''),
});
const mockRes = () => ({
  setHeader: jest.fn(),
  getHeader: jest.fn().mockReturnValue(''),
  end: jest.fn(),
  statusCode: 200,
  writeHead: jest.fn(),
});

const defaultOptions = {
  origin: '*',
  methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
  preflightContinue: false,
  optionsSuccessStatus: 204
};

describe('middlewareWrapper', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('should exist', () => {
    expect(middlewareWrapper).toBeDefined();
  });

  test('should return a middleware function', () => {
    const middleware = middlewareWrapper(defaultOptions);
    expect(typeof middleware).toBe('function');
  });

  test('should call next() when method is not OPTIONS', (done) => {
    const req = mockReq('GET');
    const res = mockRes();
    const middleware = middlewareWrapper(defaultOptions);
    middleware(req, res, (err) => {
      expect(err).toBeFalsy();
      // Assertions for headers set during actual response
      // For non-OPTIONS, only Access-Control-Allow-Origin is set by default
      expect(res.setHeader).toHaveBeenCalledTimes(1);
      expect(res.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Origin', '*');
      done();
    });
  });

  test('should set Access-Control-Allow-Origin header when method is OPTIONS', (done) => {
    const req = mockReq('OPTIONS', { Origin: 'http://example.com' });
    const res = mockRes();
    const nextFn = jest.fn();
    const middleware = middlewareWrapper(defaultOptions);
    middleware(req, res, nextFn);

    setTimeout(() => {
      expect(nextFn).not.toHaveBeenCalled();
      // Origin, Methods, Vary (for Access-Control-Request-Headers), Content-Length headers are set
      expect(res.setHeader).toHaveBeenCalledTimes(4);
      expect(res.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Origin', '*');
      expect(res.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Methods', 'GET,HEAD,PUT,PATCH,POST,DELETE');
      expect(res.setHeader).toHaveBeenCalledWith('Vary', 'Access-Control-Request-Headers');
      expect(res.setHeader).toHaveBeenCalledWith('Content-Length', '0');
      expect(res.statusCode).toBe(defaultOptions.optionsSuccessStatus);
      expect(res.end).toHaveBeenCalledTimes(1);
      done();
    }, 0);
  });

  test('should set Access-Control-Allow-Methods header when method is OPTIONS', (done) => {
    const req = mockReq('OPTIONS');
    const res = mockRes();
    const nextFn = jest.fn();
    const middleware = middlewareWrapper(defaultOptions);
    middleware(req, res, nextFn);

    setTimeout(() => {
      expect(nextFn).not.toHaveBeenCalled();
      // Origin, Methods, Vary (for Access-Control-Request-Headers), Content-Length headers are set
      expect(res.setHeader).toHaveBeenCalledTimes(4);
      expect(res.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Origin', '*');
      expect(res.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Methods', 'GET,HEAD,PUT,PATCH,POST,DELETE');
      expect(res.setHeader).toHaveBeenCalledWith('Vary', 'Access-Control-Request-Headers');
      expect(res.setHeader).toHaveBeenCalledWith('Content-Length', '0');
      expect(res.statusCode).toBe(defaultOptions.optionsSuccessStatus);
      expect(res.end).toHaveBeenCalledTimes(1);
      done();
    }, 0);
  });

  test('should set Access-Control-Allow-Credentials header when credentials is true', (done) => {
    const req = mockReq('OPTIONS');
    const res = mockRes();
    const nextFn = jest.fn();
    const options = { ...defaultOptions, credentials: true };
    const middleware = middlewareWrapper(options);
    middleware(req, res, nextFn);

    setTimeout(() => {
      expect(nextFn).not.toHaveBeenCalled();
      // Origin, Methods, Credentials, Vary (for Access-Control-Request-Headers), Content-Length headers are set
      expect(res.setHeader).toHaveBeenCalledTimes(5);
      expect(res.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Origin', '*');
      expect(res.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Methods', 'GET,HEAD,PUT,PATCH,POST,DELETE');
      expect(res.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Credentials', 'true');
      expect(res.setHeader).toHaveBeenCalledWith('Vary', 'Access-Control-Request-Headers');
      expect(res.setHeader).toHaveBeenCalledWith('Content-Length', '0');
      expect(res.statusCode).toBe(options.optionsSuccessStatus);
      expect(res.end).toHaveBeenCalledTimes(1);
      done();
    }, 0);
  });

  test('should call next() when preflightContinue is true', (done) => {
    const req = mockReq('OPTIONS');
    const res = mockRes();
    const options = { ...defaultOptions, preflightContinue: true };
    const middleware = middlewareWrapper(options);
    middleware(req, res, (err) => {
      expect(err).toBeFalsy();
      // Origin, Methods, Vary (for Access-Control-Request-Headers) headers are set. Content-Length is NOT set.
      expect(res.setHeader).toHaveBeenCalledTimes(3);
      expect(res.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Origin', '*');
      expect(res.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Methods', 'GET,HEAD,PUT,PATCH,POST,DELETE');
      expect(res.setHeader).toHaveBeenCalledWith('Vary', 'Access-Control-Request-Headers');
      expect(res.setHeader).not.toHaveBeenCalledWith('Content-Length', '0');
      // Note: statusCode is set to optionsSuccessStatus even if preflightContinue is true, but res.end() is not called.
      expect(res.statusCode).toBe(options.optionsSuccessStatus);
      expect(res.end).not.toHaveBeenCalled();
      done();
    });
  });

  test('should end response when preflightContinue is false', (done) => {
    const req = mockReq('OPTIONS');
    const res = mockRes();
    const nextFn = jest.fn();
    const middleware = middlewareWrapper(defaultOptions);
    middleware(req, res, nextFn);

    setTimeout(() => {
      expect(nextFn).not.toHaveBeenCalled();
      expect(res.end).toHaveBeenCalledTimes(1);
      expect(res.statusCode).toBe(defaultOptions.optionsSuccessStatus);
      // Origin, Methods, Vary (for Access-Control-Request-Headers), Content-Length headers are set
      expect(res.setHeader).toHaveBeenCalledTimes(4);
      expect(res.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Origin', '*');
      expect(res.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Methods', 'GET,HEAD,PUT,PATCH,POST,DELETE');
      expect(res.setHeader).toHaveBeenCalledWith('Vary', 'Access-Control-Request-Headers');
      expect(res.setHeader).toHaveBeenCalledWith('Content-Length', '0');
      done();
    }, 0);
  });
});