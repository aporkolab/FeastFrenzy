// Run without npm dependencies: node --test backend/test/domain-origins.check.cjs
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const backend = path.join(__dirname, '..');
const noop = () => {};
const middleware = () => noop;

// Exercise the real configuration modules with isolated env and inert services.
// This avoids database connections, network listeners and npm/native dependencies.
function load(relativePath, env = {}, dependencies = {}) {
  const context = {
    process: { env },
    module: { exports: {} },
    __dirname: path.dirname(path.join(backend, relativePath)),
    require(name) {
      if (Object.hasOwn(dependencies, name)) return dependencies[name];
      if (name === 'path') return path;
      if (['helmet', 'express-rate-limit', 'express-slow-down', 'compression',
        'express-mongo-sanitize', 'hpp', 'cors'].includes(name)) return middleware;
      throw new Error(`Unexpected dependency: ${name}`);
    },
  };
  vm.runInNewContext(fs.readFileSync(path.join(backend, relativePath), 'utf8'), context);
  return context.module.exports;
}

function serverOrigins(env) {
  let options;
  const express = Object.assign(() => ({ use: noop, get: noop }), {
    json: middleware, urlencoded: middleware, static: middleware,
  });
  const dependencies = {
    express,
    morgan: Object.assign(middleware, { token: noop }),
    cors: value => { options = value; return noop; },
    './logger/logger': { stream: {} },
    'http-errors': noop,
    './middleware/requestId': { requestIdMiddleware: noop, getRequestId: noop },
    dotenv: { config: noop },
    './config/swagger': { swaggerUi: { serve: noop, setup: middleware } },
  };
  for (const route of ['auth', 'employee', 'product', 'purchase', 'user',
    'purchase-item', 'audit', 'admin', 'test', 'health']) {
    dependencies[`./controller/${route}/router`] = noop;
  }
  load('server.js', env, dependencies);
  return Array.from(options.origin);
}

function securityAllows(env, origin) {
  let allowed;
  load('middleware/security.js', env).corsConfig.origin(origin, (error, value) => {
    assert.ifError(error);
    allowed = value;
  });
  return allowed;
}

test('production grants no implicit remote or Railway origins', () => {
  const env = { NODE_ENV: 'production' };
  assert.deepEqual(serverOrigins(env), []);
  assert.deepEqual(Array.from(load('config/production.js', env).security.cors.origin), []);
  assert.equal(load('config/production.js', env).frontend.url, undefined);
  for (const origin of ['https://feastfrenzy.dev', 'https://feastfrenzy.com',
    'https://staging.feastfrenzy.com', 'https://unrelated.up.railway.app']) {
    assert.equal(securityAllows(env, origin), false);
  }
  assert.equal(securityAllows(env, undefined), true);
});

test('all supported env options grant exact origins only, trimming empty entries', () => {
  const env = { NODE_ENV: 'production', FRONTEND_URL: 'https://demo.example.com',
    CORS_ORIGIN: ' https://one.example.com, ', CORS_ORIGINS: ' https://two.example.com ',
    ALLOWED_ORIGINS: 'https://three.example.com' };
  const expected = ['https://two.example.com', 'https://one.example.com',
    'https://three.example.com', 'https://demo.example.com'];
  assert.deepEqual(serverOrigins(env), expected);
  assert.deepEqual(Array.from(load('config/production.js', env).security.cors.origin), expected);
  assert.equal(load('config/production.js', env).frontend.url, env.FRONTEND_URL);
  for (const origin of expected) assert.equal(securityAllows(env, origin), true);
  assert.equal(securityAllows(env, 'https://demo.example.com.attacker.example'), false);
});

test('localhost development works without allowing arbitrary remote origins', () => {
  const env = { NODE_ENV: 'development' };
  for (const origin of ['http://localhost:4200', 'http://127.0.0.1:4200']) {
    assert.ok(serverOrigins(env).includes(origin));
    assert.equal(securityAllows(env, origin), true);
  }
  assert.equal(securityAllows(env, 'https://unrelated.example'), false);
});

test('Swagger API and health requests remain on the host serving the docs', () => {
  const { specs } = load('config/swagger.js', {}, {
    'openapi-jsdoc': options => ({ ...options.definition,
      paths: { '/auth/login': {}, '/health': {}, '/health/ready': {} } }),
    'swagger-ui-express': {},
  });
  assert.equal(specs.servers[0].url, '/api/v1');
  assert.equal(specs.paths['/auth/login'].servers, undefined);
  assert.equal(specs.paths['/health'].servers[0].url, '/');
  assert.equal(specs.paths['/health/ready'].servers[0].url, '/');
});
