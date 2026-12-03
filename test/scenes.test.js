import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { ventilation } from '../src/devices/ventilation.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { normalizeConfig } from '../src/config.js';
import { fakeUnit } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const config = normalizeConfig({ host: '192.168.1.50' });
const declaration = (list, key) => manifest[list].find((entry) => entry.key === key);
const keysOf = (list) => (list ?? []).map((entry) => entry.key);

function assertDeclaredOutputs(key, outputs) {
  const declared = keysOf(declaration('scene_actions', key).outputs);
  for (const output of Object.keys(outputs)) {
    assert.ok(declared.includes(output), `output "${output}" is not declared`);
  }
}

// Poll twice around a change of the unit, return the scene events.
async function eventsAfter(change) {
  const unit = fakeUnit();
  try {
    const gladys = createFakeGladys();
    await ventilation.onPoll(gladys, config);
    assert.equal(gladys.fake.sceneEvents.length, 0, 'the first read announces nothing');
    change(unit.registers);
    await ventilation.onPoll(gladys, config);
    return gladys.fake.sceneEvents;
  } finally {
    unit.restore();
  }
}

test('a level change fires ventilation_level_changed', async () => {
  const [event, ...others] = await eventsAfter((r) => r.set(650, 4));
  assert.equal(others.length, 0);
  assert.equal(event.key, 'ventilation_level_changed');
  assert.equal(event.data.level, 'intensive');
  assert.equal(event.data.previous_level, 'nominal');
});

test('a new fault fires fault_detected once', async () => {
  const [event, ...others] = await eventsAfter((r) => r.set(402, 5));
  assert.equal(others.length, 0);
  assert.equal(event.key, 'fault_detected');
  assert.equal(event.data.fault_code, 5);
});

test('a filter crossing 14 days fires filter_due', async () => {
  const [event, ...others] = await eventsAfter((r) => r.set(656, 14));
  assert.equal(others.length, 0);
  assert.equal(event.key, 'filter_due');
  assert.deepEqual([event.data.filter, event.data.days_left], ['outdoor', 14]);
});

test('trigger data only carries keys the trigger declares', async () => {
  const events = [
    ...(await eventsAfter((r) => r.set(650, 4))),
    ...(await eventsAfter((r) => r.set(402, 5))),
    ...(await eventsAfter((r) => r.set(655, 3))),
  ];
  assert.equal(events.length, 3);
  for (const { key, data } of events) {
    const trigger = declaration('scene_triggers', key);
    const declared = [...keysOf(trigger.fields), ...keysOf(trigger.variables)];
    for (const [name, value] of Object.entries(data)) {
      assert.ok(declared.includes(name), `${key}: data.${name} would be dropped`);
      assert.notEqual(typeof value, 'object');
    }
  }
});

test('set_ventilation_level writes the level and returns the declared outputs', async () => {
  const unit = fakeUnit();
  try {
    const outputs = await SCENE_ACTIONS.set_ventilation_level(createFakeGladys(), {
      fields: { level: 'intensive' },
      config,
    });
    assert.deepEqual(outputs, { level: 'intensive' });
    assert.deepEqual(unit.writes, [[554, 4]]);
    assertDeclaredOutputs('set_ventilation_level', outputs);
    await assert.rejects(
      SCENE_ACTIONS.set_ventilation_level(createFakeGladys(), { fields: { level: 'x' }, config }),
      /Unknown ventilation level/,
    );
  } finally {
    unit.restore();
  }
});

test('set_boost switches the boost on, and off when asked', async () => {
  const unit = fakeUnit();
  try {
    const gladys = createFakeGladys();
    const on = await SCENE_ACTIONS.set_boost(gladys, { fields: {}, config });
    const off = await SCENE_ACTIONS.set_boost(gladys, { fields: { enabled: false }, config });
    assert.deepEqual([on, off], [{ boost: true }, { boost: false }]);
    assert.deepEqual(unit.writes, [
      [551, 1],
      [551, 0],
    ]);
    assertDeclaredOutputs('set_boost', on);
  } finally {
    unit.restore();
  }
});

test('refresh_data reads the unit and returns the declared outputs', async () => {
  const unit = fakeUnit();
  try {
    const gladys = createFakeGladys();
    const outputs = await SCENE_ACTIONS.refresh_data(gladys, { fields: {}, config });
    assert.deepEqual(outputs, { level: 'nominal', room_temperature: 21.5, fault: false });
    assertDeclaredOutputs('refresh_data', outputs);
  } finally {
    unit.restore();
  }
});

test('refresh_data fails when the unit does not answer', async () => {
  const unit = fakeUnit();
  unit.state.offline = true;
  try {
    await assert.rejects(SCENE_ACTIONS.refresh_data(createFakeGladys(), { config }));
  } finally {
    unit.restore();
  }
});
