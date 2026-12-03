import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import {
  DEVICE_BLUEPRINTS,
  buildDiscoveredDevices,
  createPoller,
  findBlueprintByDevice,
} from '../src/devices/index.js';
import { FEATURE, ventilation } from '../src/devices/ventilation.js';
import { normalizeConfig } from '../src/config.js';
import { fakeUnit } from './helpers.js';

const config = normalizeConfig({ host: '192.168.1.50' });
const id = (gladys, key) => gladys.externalIds('maico-ws', 'unit').feature(key);

test('Gladys accepts the discovery payload', async () => {
  const gladys = createFakeGladys();
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
  assert.equal(gladys.fake.discoveredDevices.length, DEVICE_BLUEPRINTS.length);
});

test('every feature carries the columns Gladys needs to create it', () => {
  const gladys = createFakeGladys();
  for (const device of buildDiscoveredDevices(gladys, config)) {
    for (const feature of device.features) {
      const where = `${device.name} / ${feature.name}`;
      assert.ok(feature.name, `${where}: name`);
      assert.ok(Number.isFinite(feature.min) && Number.isFinite(feature.max), `${where}: range`);
      assert.ok(feature.min <= feature.max, `${where}: min <= max`);
      assert.equal(typeof feature.read_only, 'boolean', `${where}: read_only`);
      assert.equal(typeof feature.has_feedback, 'boolean', `${where}: has_feedback`);
    }
  }
});

test('the device is polled every minute, and routed back to its blueprint', () => {
  const gladys = createFakeGladys();
  const device = ventilation.buildDevice(gladys, config);
  assert.equal(device.poll_frequency, DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
  assert.equal(device.should_poll, true);
  assert.equal(findBlueprintByDevice(gladys, device), ventilation);
  assert.equal(findBlueprintByDevice(gladys, { external_id: 'nope' }), undefined);
});

test('onPoll decodes the registers and publishes the states', async () => {
  const unit = fakeUnit();
  try {
    const gladys = createFakeGladys();
    await ventilation.onPoll(gladys, config);
    const last = (key) => gladys.fake.lastState(id(gladys, key));
    assert.equal(last(FEATURE.ROOM_TEMPERATURE), 21.5);
    assert.equal(last(FEATURE.EXHAUST_TEMPERATURE), -1, 'negative temperatures are signed');
    assert.equal(last(FEATURE.HUMIDITY), 45.5);
    assert.equal(last(FEATURE.LEVEL), 3);
    assert.equal(last(FEATURE.SUPPLY_FLOW), 150);
    assert.equal(last(FEATURE.FILTER_DAYS), 90, 'the closest filter change');
    assert.equal(last(FEATURE.FAULT), 0);
    assert.equal(unit.state.connection.unitId, 10);
    assert.equal(gladys.fake.connectionStatus.connected, true);
  } finally {
    unit.restore();
  }
});

test('a unit without humidity sensor still polls', async () => {
  const unit = fakeUnit();
  unit.registers.delete(750);
  try {
    const gladys = createFakeGladys();
    await ventilation.onPoll(gladys, config);
    assert.equal(gladys.fake.lastState(id(gladys, FEATURE.HUMIDITY)), undefined);
  } finally {
    unit.restore();
  }
});

test('an unreachable unit flags the connection and rejects the poll', async () => {
  const unit = fakeUnit();
  unit.state.offline = true;
  try {
    const gladys = createFakeGladys();
    await assert.rejects(ventilation.onPoll(gladys, config), /ECONNREFUSED/);
    assert.equal(gladys.fake.connectionStatus.connected, false);
  } finally {
    unit.restore();
  }
});

test('polling without an address explains what is missing', async () => {
  const unit = fakeUnit();
  try {
    await assert.rejects(ventilation.onPoll(createFakeGladys(), normalizeConfig()), /unit address/);
  } finally {
    unit.restore();
  }
});

test('onSetValue writes the register and publishes the feedback', async () => {
  const unit = fakeUnit();
  try {
    const gladys = createFakeGladys();
    const set = (key, value) =>
      ventilation.onSetValue(gladys, {
        feature: { external_id: id(gladys, key) },
        value,
        config,
      });
    await set(FEATURE.LEVEL_SETPOINT, 4);
    await set(FEATURE.MODE, 3);
    await set(FEATURE.BOOST, 1);
    await set(FEATURE.TARGET_TEMPERATURE, 21.3);
    assert.deepEqual(unit.writes, [
      [554, 4],
      [550, 3],
      [551, 1],
      [553, 215],
    ]);
    assert.equal(gladys.fake.lastState(id(gladys, FEATURE.LEVEL_SETPOINT)), 4);
    assert.equal(gladys.fake.lastState(id(gladys, FEATURE.TARGET_TEMPERATURE)), 21.5);
  } finally {
    unit.restore();
  }
});

test('onSetValue refuses a read-only feature and an out-of-range value', async () => {
  const unit = fakeUnit();
  try {
    const gladys = createFakeGladys();
    const set = (key, value) =>
      ventilation.onSetValue(gladys, { feature: { external_id: id(gladys, key) }, value, config });
    await assert.rejects(set(FEATURE.ROOM_TEMPERATURE, 20), /read-only/);
    await assert.rejects(set(FEATURE.LEVEL_SETPOINT, 9), /out of range/);
    assert.deepEqual(unit.writes, []);
  } finally {
    unit.restore();
  }
});

test('the test_connection action confirms in four languages, and fails offline', async () => {
  const unit = fakeUnit();
  try {
    const message = await ventilation.actions.test_connection(createFakeGladys(), { config });
    for (const lang of ['en', 'fr', 'de', 'es']) {
      assert.ok(message[lang]);
    }
    unit.state.offline = true;
    await assert.rejects(ventilation.actions.test_connection(createFakeGladys(), { config }));
  } finally {
    unit.restore();
  }
});

test('the poller reads at the refresh interval of the config', async (t) => {
  t.mock.timers.enable({ apis: ['Date'] });
  const unit = fakeUnit();
  try {
    const gladys = createFakeGladys();
    const pollDevice = createPoller();
    const device = { external_id: ventilation.deviceExternalId(gladys) };
    const every2min = normalizeConfig({ host: 'x', poll_frequency: 120 });
    assert.equal(await pollDevice(gladys, device, every2min), true);
    t.mock.timers.tick(DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
    assert.equal(await pollDevice(gladys, device, every2min), false);
    t.mock.timers.tick(DEVICE_POLL_FREQUENCIES.EVERY_MINUTES - 50);
    assert.equal(await pollDevice(gladys, device, every2min), true);
    assert.equal(await pollDevice(gladys, { external_id: 'nope' }, every2min), false);
  } finally {
    unit.restore();
  }
});

test('a failed read is retried at the next poll', async () => {
  const unit = fakeUnit();
  unit.state.offline = true;
  try {
    const gladys = createFakeGladys();
    const pollDevice = createPoller();
    const device = { external_id: ventilation.deviceExternalId(gladys) };
    await assert.rejects(pollDevice(gladys, device, config));
    unit.state.offline = false;
    assert.equal(await pollDevice(gladys, device, config), true);
  } finally {
    unit.restore();
  }
});
