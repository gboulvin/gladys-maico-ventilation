// -----------------------------------------------------------------------------
// Dashboard widget: the ventilation unit at a glance. Declared in the manifest
// `widgets` (same key), registered by index.js with onWidgetGet/onWidgetAction.
// Live tiles follow the published states; the computed rows come from the last
// poll, and the poll nudges the widget (requestWidgetRefresh).
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import {
  FEATURE,
  FILTER_ALERT_DAYS,
  featureExternalId,
  getLastSnapshot,
  writeFeature,
} from './devices/ventilation.js';
import { LEVELS, LEVEL_LABELS, MESSAGES, MODE_LABELS } from './texts.js';

const logger = createLogger({ name: 'widgets' });

export const VENTILATION_STATUS_WIDGET = 'ventilation_status';

const ACTIONS = { SET_LEVEL: 'set_level', BOOST: 'boost' };

const LEVEL_BUTTONS = ['reduced', 'nominal', 'intensive'];

const BUTTON_LABELS = {
  boost: { en: 'Boost', fr: 'Intensif', de: 'Stoßlüften', es: 'Refuerzo' },
};

function statusItems(snapshot) {
  const unknown = { en: 'Unknown', fr: 'Inconnu', de: 'Unbekannt', es: 'Desconocido' };
  if (!snapshot) {
    return [
      {
        label: { en: 'Connection', fr: 'Connexion', de: 'Verbindung', es: 'Conexión' },
        icon: 'wifi',
        value: unknown,
        color: WIDGET_COLORS.NEUTRAL,
      },
    ];
  }
  const minFilter = Math.min(...Object.values(snapshot.filterDays));
  return [
    {
      label: { en: 'Level', fr: 'Niveau', de: 'Stufe', es: 'Nivel' },
      icon: 'wind',
      value: LEVEL_LABELS[LEVELS[snapshot.level]] ?? unknown,
      color: snapshot.level === 0 ? WIDGET_COLORS.NEUTRAL : WIDGET_COLORS.PRIMARY,
    },
    {
      label: { en: 'Mode', fr: 'Mode', de: 'Modus', es: 'Modo' },
      icon: 'settings',
      value: MODE_LABELS[snapshot.mode] ?? unknown,
      color: WIDGET_COLORS.NEUTRAL,
    },
    {
      label: { en: 'Filters', fr: 'Filtres', de: 'Filter', es: 'Filtros' },
      icon: 'filter',
      value: {
        en: `${minFilter} days left`,
        fr: `${minFilter} jours restants`,
        de: `noch ${minFilter} Tage`,
        es: `${minFilter} días restantes`,
      },
      color: minFilter <= FILTER_ALERT_DAYS ? WIDGET_COLORS.WARNING : WIDGET_COLORS.SUCCESS,
    },
    {
      label: { en: 'Fault', fr: 'Défaut', de: 'Störung', es: 'Avería' },
      icon: 'alert-triangle',
      value:
        snapshot.faultCode === 0
          ? { en: 'None', fr: 'Aucun', de: 'Keine', es: 'Ninguna' }
          : {
              en: `Code ${snapshot.faultCode}`,
              fr: `Code ${snapshot.faultCode}`,
              de: `Code ${snapshot.faultCode}`,
              es: `Código ${snapshot.faultCode}`,
            },
      color: snapshot.faultCode === 0 ? WIDGET_COLORS.SUCCESS : WIDGET_COLORS.DANGER,
    },
  ];
}

export const WIDGETS = {
  [VENTILATION_STATUS_WIDGET]: {
    async get(gladys) {
      logger.debug(`onWidgetGet <- ${VENTILATION_STATUS_WIDGET}`);
      return {
        ttl_seconds: 300,
        components: [
          {
            type: 'value',
            label: { en: 'Room', fr: 'Pièce', de: 'Raum', es: 'Habitación' },
            icon: 'thermometer',
            device_feature: featureExternalId(gladys, FEATURE.ROOM_TEMPERATURE),
          },
          {
            type: 'value',
            label: { en: 'Outdoor', fr: 'Extérieur', de: 'Außen', es: 'Exterior' },
            icon: 'cloud',
            device_feature: featureExternalId(gladys, FEATURE.OUTDOOR_TEMPERATURE),
          },
          { type: 'status', items: statusItems(getLastSnapshot()) },
          ...LEVEL_BUTTONS.map((level) => ({
            type: 'button',
            label: LEVEL_LABELS[level],
            icon: 'wind',
            style: 'secondary',
            // One key per button: the core refuses two buttons sharing a key.
            action: { key: `${ACTIONS.SET_LEVEL}_${level}`, params: { level } },
          })),
          {
            type: 'button',
            label: BUTTON_LABELS.boost,
            icon: 'zap',
            style: 'secondary',
            action: { key: ACTIONS.BOOST, params: { enabled: true } },
          },
        ],
      };
    },

    // Params are declared by `get` above and sent back as-is.
    async action(gladys, { actionKey, params, config }) {
      logger.info(`onWidgetAction <- ${VENTILATION_STATUS_WIDGET}.${actionKey}`);
      if (actionKey.startsWith(`${ACTIONS.SET_LEVEL}_`)) {
        await writeFeature(gladys, config, FEATURE.LEVEL_SETPOINT, LEVELS.indexOf(params.level));
        return MESSAGES.levelSet;
      }
      if (actionKey === ACTIONS.BOOST) {
        await writeFeature(gladys, config, FEATURE.BOOST, params.enabled ? 1 : 0);
        return MESSAGES.boostSet;
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull every widget now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
