// -----------------------------------------------------------------------------
// Scene actions: operations a scene author places in a scene. Declared in the
// manifest `scene_actions` (same keys), registered by index.js with
// `gladys.onSceneAction`. Each resolves the declared `outputs` (scalars). A
// throw fails this action only. Triggers are fired by the device itself (see
// src/devices/ventilation.js).
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { FEATURE, ventilation, writeFeature } from './devices/ventilation.js';
import { LEVELS } from './texts.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  async set_ventilation_level(gladys, { fields, config }) {
    const level = LEVELS.indexOf(fields.level);
    if (level < 0) {
      throw new Error(`Unknown ventilation level: ${fields.level}`);
    }
    logger.info(`Scene action set_ventilation_level <- ${fields.level}`);
    await writeFeature(gladys, config, FEATURE.LEVEL_SETPOINT, level);
    return { level: fields.level };
  },

  async set_boost(gladys, { fields, config }) {
    const enabled = fields.enabled !== false;
    logger.info(`Scene action set_boost <- ${enabled}`);
    await writeFeature(gladys, config, FEATURE.BOOST, enabled ? 1 : 0);
    return { boost: enabled };
  },

  // Read the unit now and publish what it says: a scene can then branch on the
  // outputs without waiting for the next poll.
  async refresh_data(gladys, { config }) {
    logger.info('Scene action refresh_data');
    const snapshot = await ventilation.onPoll(gladys, config);
    return {
      level: LEVELS[snapshot.level] ?? 'off',
      room_temperature: snapshot.temperatures.room,
      fault: snapshot.faultCode !== 0,
    };
  },
};
