// -----------------------------------------------------------------------------
// Minimal Modbus TCP client (function codes 03, 06), on node:net: the
// integration's only runtime dependency stays the Gladys SDK.
//
// The Maico unit accepts ONE Modbus TCP connection at a time: a connection is
// opened per batch of operations and closed right after, so another client
// (the unit's own app, a proxy) is never locked out between two polls.
// -----------------------------------------------------------------------------

import net from 'node:net';

const READ_HOLDING_REGISTERS = 0x03;
const WRITE_SINGLE_REGISTER = 0x06;
const MAX_REGISTERS_PER_READ = 125;

/**
 * Open a connection, run `task(session)`, close it. The task receives
 * `{ read(address, count), write(address, value) }`.
 */
export async function withModbus({ host, port, unitId, timeoutMs = 5000 }, task) {
  const socket = await connect(host, port, timeoutMs);
  let transactionId = 0;
  let buffer = Buffer.alloc(0);
  let pending = null;

  socket.on('data', (chunk) => {
    buffer = Buffer.concat([buffer, chunk]);
    // MBAP header: 6 bytes, the length field (bytes 4-5) counts what follows.
    while (buffer.length >= 6 && buffer.length >= 6 + buffer.readUInt16BE(4)) {
      const frame = buffer.subarray(0, 6 + buffer.readUInt16BE(4));
      buffer = buffer.subarray(frame.length);
      pending?.resolve(frame);
    }
  });
  const fail = (error) => pending?.reject(error);
  socket.on('error', fail);
  socket.on('close', () => fail(new Error('Modbus connection closed')));

  async function request(pdu) {
    transactionId = (transactionId + 1) & 0xffff;
    const header = Buffer.alloc(7);
    header.writeUInt16BE(transactionId, 0);
    header.writeUInt16BE(pdu.length + 1, 4);
    header.writeUInt8(unitId, 6);
    const frame = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Modbus request timed out')), timeoutMs);
      pending = {
        resolve: (value) => (clearTimeout(timer), resolve(value)),
        reject: (error) => (clearTimeout(timer), reject(error)),
      };
      socket.write(Buffer.concat([header, pdu]));
    });
    pending = null;
    if (frame.readUInt16BE(0) !== transactionId) {
      throw new Error('Modbus response out of sequence');
    }
    const functionCode = frame.readUInt8(7);
    if (functionCode & 0x80) {
      throw new Error(`Modbus exception ${frame.readUInt8(8)} (function ${functionCode & 0x7f})`);
    }
    return frame.subarray(8);
  }

  const session = {
    async read(address, count) {
      if (count < 1 || count > MAX_REGISTERS_PER_READ) {
        throw new RangeError(`Cannot read ${count} registers at once`);
      }
      const pdu = Buffer.alloc(5);
      pdu.writeUInt8(READ_HOLDING_REGISTERS, 0);
      pdu.writeUInt16BE(address, 1);
      pdu.writeUInt16BE(count, 3);
      const body = await request(pdu);
      if (body.readUInt8(0) !== count * 2) {
        throw new Error('Modbus response has an unexpected length');
      }
      return Array.from({ length: count }, (_, i) => body.readUInt16BE(1 + i * 2));
    },
    async write(address, value) {
      const pdu = Buffer.alloc(5);
      pdu.writeUInt8(WRITE_SINGLE_REGISTER, 0);
      pdu.writeUInt16BE(address, 1);
      pdu.writeUInt16BE(value & 0xffff, 3);
      await request(pdu);
    },
  };

  try {
    return await task(session);
  } finally {
    socket.destroy();
  }
}

function connect(host, port, timeoutMs) {
  return new Promise((resolve, reject) => {
    const socket = net.createConnection({ host, port });
    socket.setNoDelay(true);
    const timer = setTimeout(() => {
      socket.destroy();
      reject(new Error(`Cannot reach ${host}:${port} (timeout)`));
    }, timeoutMs);
    socket.once('connect', () => {
      clearTimeout(timer);
      socket.removeAllListeners('error');
      resolve(socket);
    });
    socket.once('error', (error) => {
      clearTimeout(timer);
      reject(error);
    });
  });
}

/** Signed 16-bit value of a raw register. */
export const toInt16 = (raw) => (raw > 0x7fff ? raw - 0x10000 : raw);
