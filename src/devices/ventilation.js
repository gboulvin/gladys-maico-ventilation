// -----------------------------------------------------------------------------
// Device type: MAICO WS VENTILATION UNIT (heat recovery), over Modbus TCP.
//
// Register map: Maico's Modbus documentation for the WS / KWL family. All
// registers are holding registers (FC 03 read, FC 06 write), 0-based, with
// temperatures and humidity in tenths.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { toInt16, withModbus } from '../modbus.js';
import { LEVELS, MESSAGES } from '../texts.js';

const DEVICE_TYPE = 'maico-ws';
const logger = createLogger({ name: DEVICE_TYPE });

// The unit has no serial number over Modbus: one unit per integration.
const PLATFORM_DEVICE_ID = 'unit';

export const FEATURE = {
  LEVEL_SETPOINT: 'level-setpoint',
  LEVEL: 'level',
  MODE: 'mode',
  BOOST: 'boost',
  SUMMER: 'summer',
  TARGET_TEMPERATURE: 'target-temperature',
  ROOM_TEMPERATURE: 'room-temperature',
  OUTDOOR_TEMPERATURE: 'outdoor-temperature',
  SUPPLY_TEMPERATURE: 'supply-temperature',
  EXTRACT_TEMPERATURE: 'extract-temperature',
  EXHAUST_TEMPERATURE: 'exhaust-temperature',
  HUMIDITY: 'humidity',
  SUPPLY_FLOW: 'supply-flow',
  EXTRACT_FLOW: 'extract-flow',
  FILTER_DAYS: 'filter-days',
  FAULT: 'fault',
};

// Registers (decimal Modbus codes of the documentation).
const REG = {
  FAULT: 401, // 401-404: fault (2 words), notice (2 words)
  MODE: 550, // 550-554: mode, boost, season, target temperature, level
  BOOST: 551,
  SEASON: 552,
  TARGET_TEMPERATURE: 553,
  LEVEL_SETPOINT: 554,
  LEVEL: 650, // 650-657: level, 2 rpm, 2 flows, 3 filter days
  TEMPERATURES: 700, // 700-706
  HUMIDITY: 750,
};

export const FILTER_KEYS = ['device', 'outdoor', 'room'];
export const FILTER_ALERT_DAYS = 14;

// Writable features: register and conversion of the Gladys value.
const WRITES = {
  [FEATURE.LEVEL_SETPOINT]: { register: REG.LEVEL_SETPOINT, min: 0, max: 4 },
  [FEATURE.MODE]: { register: REG.MODE, min: 0, max: 5 },
  [FEATURE.BOOST]: { register: REG.BOOST, min: 0, max: 1 },
  [FEATURE.SUMMER]: { register: REG.SEASON, min: 0, max: 1 },
  // 0.5 °C steps, sent in tenths.
  [FEATURE.TARGET_TEMPERATURE]: {
    register: REG.TARGET_TEMPERATURE,
    min: 18,
    max: 25,
    toRaw: (value) => Math.round(value * 2) * 5,
  },
};

let runModbus = withModbus;
/** Replace the transport (tests). Returns a function restoring the previous one. */
export function setModbusRunner(runner) {
  const previous = runModbus;
  runModbus = runner;
  return () => {
    runModbus = previous;
  };
}

function connectionOf(config) {
  if (!config.host) {
    throw new Error(MESSAGES.notConfigured.en);
  }
  return { host: config.host, port: config.port, unitId: config.unit_id };
}

/** Run a task on the unit's Modbus session. */
export function withUnit(config, task) {
  return runModbus(connectionOf(config), task);
}

// Humidity and bypass need an optional sensor: a refusal is not a failure.
async function readOptional(session, address, count) {
  try {
    return await session.read(address, count);
  } catch (error) {
    logger.debug(`Optional registers ${address} not available: ${error.message}`);
    return undefined;
  }
}

/** Read every value of the unit. */
export async function readSnapshot(config) {
  return withUnit(config, async (session) => {
    const faults = await session.read(REG.FAULT, 4);
    const settings = await session.read(REG.MODE, 5);
    const state = await session.read(REG.LEVEL, 8);
    const temperatures = await session.read(REG.TEMPERATURES, 7);
    const humidity = await readOptional(session, REG.HUMIDITY, 1);
    return {
      faultCode: faults[0] * 65536 + faults[1],
      noticeCode: faults[2] * 65536 + faults[3],
      mode: settings[0],
      boost: settings[1],
      summer: settings[2],
      targetTemperature: toInt16(settings[3]) / 10,
      levelSetpoint: settings[4],
      level: state[0],
      supplyFlow: state[3],
      extractFlow: state[4],
      filterDays: { device: state[5], outdoor: state[6], room: state[7] },
      temperatures: {
        room: toInt16(temperatures[0]) / 10,
        outdoor: toInt16(temperatures[3]) / 10,
        supply: toInt16(temperatures[4]) / 10,
        extract: toInt16(temperatures[5]) / 10,
        exhaust: toInt16(temperatures[6]) / 10,
      },
      humidity: humidity ? humidity[0] / 10 : undefined,
    };
  });
}

/** Last snapshot read, for the widget and the scenes (null before the first). */
let lastSnapshot = null;
export const getLastSnapshot = () => lastSnapshot;
export function resetState() {
  lastSnapshot = null;
}

const sensor = (key, ids, name, category, extra) => ({
  name,
  external_id: ids.feature(key),
  category,
  type: DEVICE_FEATURE_TYPES.SENSOR.DECIMAL,
  read_only: true,
  has_feedback: false,
  keep_history: true,
  ...extra,
});

const temperature = (key, ids, name) =>
  sensor(key, ids, name, DEVICE_FEATURE_CATEGORIES.TEMPERATURE_SENSOR, {
    unit: DEVICE_FEATURE_UNITS.CELSIUS,
    min: -30,
    max: 120,
  });

const flow = (key, ids, name) =>
  sensor(key, ids, name, DEVICE_FEATURE_CATEGORIES.FAN, {
    type: DEVICE_FEATURE_TYPES.SENSOR.INTEGER,
    unit: DEVICE_FEATURE_UNITS.CUBIC_METER_PER_HOUR,
    min: 0,
    max: 300,
  });

const control = (key, ids, name, category, type, extra) => ({
  name,
  external_id: ids.feature(key),
  category,
  type,
  read_only: false,
  has_feedback: true,
  keep_history: true,
  ...extra,
});

export const ventilation = {
  key: DEVICE_TYPE,

  // Scene triggers this device fires (checked against the manifest by the tests).
  sceneTriggers: ['ventilation_level_changed', 'fault_detected', 'filter_due'],

  deviceExternalId(gladys) {
    return gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID).device;
  },

  buildDevice(gladys) {
    const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
    const { FAN, SWITCH, AIR_CONDITIONING } = DEVICE_FEATURE_TYPES;
    return {
      name: 'Maico WS',
      external_id: ids.device,
      should_poll: true,
      // The user's own interval is applied by the poller (createPoller).
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: [
        control(
          FEATURE.LEVEL_SETPOINT,
          ids,
          'Ventilation level',
          DEVICE_FEATURE_CATEGORIES.FAN,
          FAN.SPEED,
          { min: 0, max: 4 },
        ),
        sensor(FEATURE.LEVEL, ids, 'Current ventilation level', DEVICE_FEATURE_CATEGORIES.FAN, {
          type: FAN.SPEED,
          min: 0,
          max: 4,
        }),
        control(FEATURE.MODE, ids, 'Operating mode', DEVICE_FEATURE_CATEGORIES.FAN, FAN.MODE, {
          min: 0,
          max: 5,
        }),
        control(
          FEATURE.BOOST,
          ids,
          'Boost ventilation',
          DEVICE_FEATURE_CATEGORIES.SWITCH,
          SWITCH.BINARY,
          { min: 0, max: 1 },
        ),
        control(
          FEATURE.SUMMER,
          ids,
          'Summer mode',
          DEVICE_FEATURE_CATEGORIES.SWITCH,
          SWITCH.BINARY,
          { min: 0, max: 1 },
        ),
        control(
          FEATURE.TARGET_TEMPERATURE,
          ids,
          'Room target temperature',
          DEVICE_FEATURE_CATEGORIES.AIR_CONDITIONING,
          AIR_CONDITIONING.TARGET_TEMPERATURE,
          { unit: DEVICE_FEATURE_UNITS.CELSIUS, min: 18, max: 25 },
        ),
        temperature(FEATURE.ROOM_TEMPERATURE, ids, 'Room temperature'),
        temperature(FEATURE.OUTDOOR_TEMPERATURE, ids, 'Outdoor air temperature'),
        temperature(FEATURE.SUPPLY_TEMPERATURE, ids, 'Supply air temperature'),
        temperature(FEATURE.EXTRACT_TEMPERATURE, ids, 'Extract air temperature'),
        temperature(FEATURE.EXHAUST_TEMPERATURE, ids, 'Exhaust air temperature'),
        sensor(
          FEATURE.HUMIDITY,
          ids,
          'Extract air humidity',
          DEVICE_FEATURE_CATEGORIES.HUMIDITY_SENSOR,
          {
            unit: DEVICE_FEATURE_UNITS.PERCENT,
            min: 0,
            max: 100,
          },
        ),
        flow(FEATURE.SUPPLY_FLOW, ids, 'Supply airflow'),
        flow(FEATURE.EXTRACT_FLOW, ids, 'Extract airflow'),
        sensor(
          FEATURE.FILTER_DAYS,
          ids,
          'Days before filter change',
          DEVICE_FEATURE_CATEGORIES.MAINTENANCE,
          {
            type: DEVICE_FEATURE_TYPES.MAINTENANCE.LIFE_REMAINING,
            unit: DEVICE_FEATURE_UNITS.DAYS,
            min: 0,
            max: 549,
          },
        ),
        sensor(FEATURE.FAULT, ids, 'Fault', DEVICE_FEATURE_CATEGORIES.SWITCH, {
          type: DEVICE_FEATURE_TYPES.SENSOR.BINARY,
          min: 0,
          max: 1,
        }),
      ],
    };
  },

  // Manifest action: "Test the connection" button of the Configuration screen.
  actions: {
    async test_connection(gladys, { config }) {
      await readSnapshot(config);
      return MESSAGES.connectionOk;
    },
  },

  async onSetValue(gladys, { feature, value, config }) {
    const key = feature.external_id.split(':').pop();
    const write = WRITES[key];
    if (!write) {
      throw new Error(`Feature ${feature.external_id} is read-only`);
    }
    await writeFeature(gladys, config, key, Number(value));
  },

  async onPoll(gladys, config) {
    try {
      const snapshot = await readSnapshot(config);
      await publishSnapshot(gladys, snapshot);
      await announceChanges(gladys, lastSnapshot, snapshot);
      lastSnapshot = snapshot;
      await gladys.setConnectionStatus(true);
      gladys.requestWidgetRefresh('ventilation_status');
      return snapshot;
    } catch (error) {
      logger.error(`Poll failed: ${error.message}`);
      await gladys.setConnectionStatus(false, MESSAGES.unreachable).catch(() => {});
      throw error;
    }
  },
};

/**
 * Write a control feature to the unit, then publish the new state.
 * Used by Gladys commands, scene actions and widget buttons.
 */
export async function writeFeature(gladys, config, key, value) {
  const write = WRITES[key];
  if (!Number.isFinite(value) || value < write.min || value > write.max) {
    throw new RangeError(`Value ${value} out of range for ${key} (${write.min}-${write.max})`);
  }
  const raw = write.toRaw ? write.toRaw(value) : Math.round(value);
  logger.info(`Writing register ${write.register} = ${raw}`);
  await withUnit(config, (session) => session.write(write.register, raw));
  const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
  await gladys.publishState(ids.feature(key), write.toRaw ? raw / 10 : raw);
  if (lastSnapshot) {
    const field = {
      [FEATURE.LEVEL_SETPOINT]: 'levelSetpoint',
      [FEATURE.MODE]: 'mode',
      [FEATURE.BOOST]: 'boost',
      [FEATURE.SUMMER]: 'summer',
      [FEATURE.TARGET_TEMPERATURE]: 'targetTemperature',
    }[key];
    lastSnapshot = { ...lastSnapshot, [field]: write.toRaw ? raw / 10 : raw };
  }
}

const HEARTBEAT_MS = 30 * 60 * 1000;

async function publishSnapshot(gladys, s) {
  const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
  const state = (key, value) =>
    value === undefined ? [] : [{ device_feature_external_id: ids.feature(key), state: value }];
  const minFilterDays = Math.min(...Object.values(s.filterDays));
  await gladys.publishChangedStates(
    [
      ...state(FEATURE.LEVEL_SETPOINT, s.levelSetpoint),
      ...state(FEATURE.LEVEL, s.level),
      ...state(FEATURE.MODE, s.mode),
      ...state(FEATURE.BOOST, s.boost),
      ...state(FEATURE.SUMMER, s.summer),
      ...state(FEATURE.TARGET_TEMPERATURE, s.targetTemperature),
      ...state(FEATURE.ROOM_TEMPERATURE, s.temperatures.room),
      ...state(FEATURE.OUTDOOR_TEMPERATURE, s.temperatures.outdoor),
      ...state(FEATURE.SUPPLY_TEMPERATURE, s.temperatures.supply),
      ...state(FEATURE.EXTRACT_TEMPERATURE, s.temperatures.extract),
      ...state(FEATURE.EXHAUST_TEMPERATURE, s.temperatures.exhaust),
      ...state(FEATURE.HUMIDITY, s.humidity),
      ...state(FEATURE.SUPPLY_FLOW, s.supplyFlow),
      ...state(FEATURE.EXTRACT_FLOW, s.extractFlow),
      ...state(FEATURE.FILTER_DAYS, minFilterDays),
      ...state(FEATURE.FAULT, s.faultCode !== 0 ? 1 : 0),
    ],
    { heartbeat: HEARTBEAT_MS },
  );
}

// Scene events on TRANSITIONS only, and never on the first read after a start
// (the previous value is unknown: it would announce old news).
async function announceChanges(gladys, before, after) {
  if (!before) {
    return;
  }
  const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
  if (before.level !== after.level) {
    await gladys.publishSceneEvent('ventilation_level_changed', {
      level: LEVELS[after.level] ?? 'off',
      previous_level: LEVELS[before.level] ?? 'off',
    });
  }
  if (before.faultCode === 0 && after.faultCode !== 0) {
    await gladys.publishSceneEvent('fault_detected', {
      device: ids.device,
      fault_code: after.faultCode,
    });
  }
  for (const filter of FILTER_KEYS) {
    const was = before.filterDays[filter];
    const now = after.filterDays[filter];
    if (was > FILTER_ALERT_DAYS && now <= FILTER_ALERT_DAYS) {
      await gladys.publishSceneEvent('filter_due', {
        filter,
        days_left: now,
      });
    }
  }
}

/** External id of a feature, for the widget's live tiles. */
export function featureExternalId(gladys, key) {
  return gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID).feature(key);
}
