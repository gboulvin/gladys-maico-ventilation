import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig keeps and trims the user values', () => {
  const config = normalizeConfig({ host: ' 192.168.1.50 ', port: 1502 });
  assert.equal(config.host, '192.168.1.50');
  assert.equal(config.port, 1502);
});

test('normalizeConfig coerces numeric strings coming from a form', () => {
  const config = normalizeConfig({ port: '503', unit_id: '11', poll_frequency: '600' });
  assert.deepEqual([config.port, config.unit_id, config.poll_frequency], [503, 11, 600]);
});

test('normalizeConfig falls back to the default for an invalid number', () => {
  assert.equal(normalizeConfig({ port: 'abc' }).port, DEFAULT_CONFIG.port);
});
