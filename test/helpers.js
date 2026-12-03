import { setModbusRunner } from '../src/devices/ventilation.js';
import { resetState } from '../src/devices/ventilation.js';

// Registers of a healthy unit (raw values, as the unit sends them).
export function healthyRegisters() {
  return new Map([
    [401, 0],
    [402, 0],
    [403, 0],
    [404, 0],
    [550, 1],
    [551, 0],
    [552, 0],
    [553, 215],
    [554, 3],
    [650, 3],
    [651, 1800],
    [652, 1750],
    [653, 150],
    [654, 148],
    [655, 120],
    [656, 300],
    [657, 90],
    [700, 215],
    [701, 0],
    [702, 0],
    [703, 65],
    [704, 192],
    [705, 218],
    [706, 0xfff6],
    [750, 455],
  ]);
}

/**
 * Plug an in-memory unit in place of Modbus TCP. Returns the registers (edit
 * them to simulate the unit), the write log, and a restore function.
 */
export function fakeUnit(registers = healthyRegisters()) {
  const writes = [];
  const state = { registers, writes, offline: false };
  const restore = setModbusRunner(async (connection, task) => {
    if (state.offline) {
      throw new Error('connect ECONNREFUSED');
    }
    state.connection = connection;
    return task({
      async read(address, count) {
        return Array.from({ length: count }, (_, i) => {
          if (!registers.has(address + i)) {
            throw new Error(`Modbus exception 2 at ${address + i}`);
          }
          return registers.get(address + i);
        });
      },
      async write(address, value) {
        writes.push([address, value]);
        registers.set(address, value);
      },
    });
  });
  resetState();
  return { ...state, state, restore };
}
