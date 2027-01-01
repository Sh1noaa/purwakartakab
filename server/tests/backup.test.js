import test from 'node:test';
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import { buildSqlBackupPayload, isValidGzipBuffer } from '../src/controllers/adminBackupController.js';

test('isValidGzipBuffer rejects non-buffer, short, and tiny compressed payloads', () => {
  assert.equal(isValidGzipBuffer(null), false);
  assert.equal(isValidGzipBuffer('string'), false);
  assert.equal(isValidGzipBuffer(Buffer.from([0x1f, 0x8b, 0x08])), false);
  assert.equal(isValidGzipBuffer(zlib.gzipSync(Buffer.from('SELECT 1;'))), false);
});

test('buildSqlBackupPayload throws 500 when database has no exportable tables', async () => {
  const emptyPool = {
    async query() {
      return [[{ Tables_in_db: 'admin_sessions', Table_type: 'BASE TABLE' }]];
    },
  };

  await assert.rejects(
    () => buildSqlBackupPayload(emptyPool, 'empty_db'),
    (err) => err.status === 500 && /Tidak ditemukan tabel/i.test(err.message)
  );
});
