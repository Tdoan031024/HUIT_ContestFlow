import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkRange, haversineMeters } from '../src/lib/attendance-range.ts';

const fence = { latitude: 0, longitude: 0, geofenceRadiusMeters: 150 };
const now = Date.now();
const fix = (meters, accuracy = 13) => ({
  latitude: meters / 6371000 * 180 / Math.PI, longitude: 0, accuracy, capturedAt: new Date(now),
});

test('Sai số GPS không bị cộng vào khoảng cách tới ghim', () => {
  for (const d of [0, 140, 149, 150]) assert.equal(checkRange(fence, fix(d), now).code, 'OK');
  for (const d of [150.01, 151, 160]) assert.equal(checkRange(fence, fix(d), now).code, 'LOCATION_OUT_OF_RANGE');
  assert.match(checkRange(fence, fix(140), now).message, /140 m.*150 m/);
  assert.equal(Math.round(haversineMeters(0, 0, 0, 1)), 111195);
});

test('Kiểm tra độ mới, sai số GPS và ghim', () => {
  assert.equal(checkRange(fence, fix(0, 100), now + 120000).code, 'OK');
  assert.equal(checkRange(fence, fix(0, 101), now).code, 'LOCATION_INACCURATE');
  for (const time of [now + 120001, now - 120001]) assert.equal(checkRange(fence, fix(0), time).code, 'LOCATION_STALE');
  assert.equal(checkRange({ ...fence, latitude: null }, fix(0), now).code, 'LOCATION_UNCONFIGURED');
});
