import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { buildDiscoveredDevices } from '../src/devices/index.js';
import { ventilation } from '../src/devices/ventilation.js';
import { VENTILATION_STATUS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { normalizeConfig } from '../src/config.js';
import { fakeUnit } from './helpers.js';

const config = normalizeConfig({ host: '192.168.1.50' });
const widget = WIDGETS[VENTILATION_STATUS_WIDGET];
const getContent = (gladys) => widget.get(gladys, { settings: {}, language: 'en', config });

test('the content is valid before any read, and after one', async () => {
  const unit = fakeUnit();
  try {
    const gladys = createFakeGladys();
    assert.deepEqual(validateWidgetContent(await getContent(gladys)), []);
    await ventilation.onPoll(gladys, config);
    const content = await getContent(gladys);
    assert.deepEqual(validateWidgetContent(content), []);
    const status = content.components.find((c) => c.type === 'status');
    assert.ok(status.items.length >= 4);
  } finally {
    unit.restore();
  }
});

test('a fault and an old filter show as danger and warning', async () => {
  const unit = fakeUnit();
  unit.registers.set(402, 7);
  unit.registers.set(655, 5);
  try {
    const gladys = createFakeGladys();
    await ventilation.onPoll(gladys, config);
    const status = (await getContent(gladys)).components.find((c) => c.type === 'status');
    const colors = status.items.map((item) => item.color);
    assert.ok(colors.includes('danger') && colors.includes('warning'));
  } finally {
    unit.restore();
  }
});

test('the live tiles reference features the integration publishes', async () => {
  const gladys = createFakeGladys();
  const featureIds = new Set(
    buildDiscoveredDevices(gladys, config).flatMap((d) => d.features.map((f) => f.external_id)),
  );
  const tiles = (await getContent(gladys)).components.filter((c) => c.device_feature);
  assert.ok(tiles.length > 0);
  for (const tile of tiles) {
    assert.ok(featureIds.has(tile.device_feature), `unknown feature ${tile.device_feature}`);
  }
});

test('every button action is handled and answers a short toast', async () => {
  const unit = fakeUnit();
  try {
    const gladys = createFakeGladys();
    const buttons = (await getContent(gladys)).components.filter((c) => c.type === 'button');
    assert.ok(buttons.length >= 4);
    for (const { action } of buttons) {
      const message = await widget.action(gladys, {
        actionKey: action.key,
        params: action.params,
        settings: {},
        config,
      });
      for (const lang of ['en', 'fr', 'de', 'es']) {
        assert.ok(message[lang] && message[lang].length <= 200);
      }
    }
    assert.deepEqual(unit.writes, [
      [554, 2],
      [554, 3],
      [554, 4],
      [551, 1],
    ]);
  } finally {
    unit.restore();
  }
});

test('an unknown widget action fails, so the user sees the error', async () => {
  await assert.rejects(
    widget.action(createFakeGladys(), { actionKey: 'unknown', params: {}, settings: {}, config }),
    /Unknown widget action/,
  );
});

test('refreshWidgets nudges every widget', () => {
  const gladys = createFakeGladys();
  refreshWidgets(gladys);
  assert.deepEqual(gladys.fake.widgetRefreshes, Object.keys(WIDGETS));
});
