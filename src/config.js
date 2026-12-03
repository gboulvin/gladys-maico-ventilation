// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema`. This module provides the defaults and normalizes the
// received object, so the rest of the code never deals with `undefined`.
// -----------------------------------------------------------------------------

// MUST stay consistent with the `default` values of the manifest `config_schema`.
export const DEFAULT_CONFIG = {
  host: '',
  port: 502, // standard Modbus TCP port
  unit_id: 10, // Maico factory Modbus address
  // Seconds between two reads. Gladys polls at most once a minute: slower
  // intervals are applied by skipping polls (see createPoller).
  poll_frequency: 60,
};

const toNumber = (value, fallback) => {
  const number = Number(value ?? fallback);
  return Number.isFinite(number) ? number : fallback;
};

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    host: String(raw.host ?? DEFAULT_CONFIG.host).trim(),
    // Numbers may arrive as strings from a form.
    port: toNumber(raw.port, DEFAULT_CONFIG.port),
    unit_id: toNumber(raw.unit_id, DEFAULT_CONFIG.unit_id),
    poll_frequency: toNumber(raw.poll_frequency, DEFAULT_CONFIG.poll_frequency),
  };
}
