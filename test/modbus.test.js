import { test } from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import { toInt16, withModbus } from '../src/modbus.js';

// A loopback Modbus TCP server: no network, only this machine.
function startServer(handler) {
  return new Promise((resolve) => {
    const server = net.createServer((socket) => {
      socket.on('data', (frame) => socket.write(handler(frame)));
    });
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

const reply = (frame, pdu) => {
  const header = Buffer.from(frame.subarray(0, 7));
  header.writeUInt16BE(pdu.length + 1, 4);
  return Buffer.concat([header, pdu]);
};

test('reads holding registers and writes a single register', async () => {
  const seen = [];
  const server = await startServer((frame) => {
    const fc = frame.readUInt8(7);
    seen.push({ unit: frame.readUInt8(6), fc, address: frame.readUInt16BE(8) });
    if (fc === 3) {
      return reply(frame, Buffer.from([3, 4, 0x00, 0xd7, 0xff, 0xf6]));
    }
    return reply(frame, frame.subarray(7));
  });
  try {
    const { port } = server.address();
    const result = await withModbus({ host: '127.0.0.1', port, unitId: 10 }, async (session) => {
      const values = await session.read(700, 2);
      await session.write(554, 4);
      return values;
    });
    assert.deepEqual(result, [215, 0xfff6]);
    assert.equal(toInt16(0xfff6), -10);
    assert.deepEqual(seen, [
      { unit: 10, fc: 3, address: 700 },
      { unit: 10, fc: 6, address: 554 },
    ]);
  } finally {
    server.close();
  }
});

test('a Modbus exception becomes an error', async () => {
  const server = await startServer((frame) => reply(frame, Buffer.from([0x83, 2])));
  try {
    const { port } = server.address();
    await assert.rejects(
      withModbus({ host: '127.0.0.1', port, unitId: 10 }, (session) => session.read(1, 1)),
      /exception 2/,
    );
  } finally {
    server.close();
  }
});

test('an unreachable unit rejects', async () => {
  const server = await startServer(() => Buffer.alloc(0));
  const { port } = server.address();
  await new Promise((resolve) => server.close(resolve));
  await assert.rejects(withModbus({ host: '127.0.0.1', port, unitId: 10 }, async () => {}));
});
