export function haversineMeters(lat1: number, lon1: number, lat2: number, lon2: number) {
  const radians = (degrees: number) => degrees * (Math.PI / 180);
  const dLat = radians(lat2 - lat1);
  const dLon = radians(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(radians(lat1)) * Math.cos(radians(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6_371_000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
}


export const locationLifetimeMs = 120_000;

type Fence = { latitude: unknown; longitude: unknown; geofenceRadiusMeters: number };
type Fix = { latitude: number; longitude: number; accuracy: number; capturedAt: Date };

export function checkRange(event: Fence, fix: Fix, now: number) {
  const radius = event.geofenceRadiusMeters;
  const lat = Number(event.latitude), lon = Number(event.longitude);
  if (event.latitude == null || event.longitude == null || !Number.isFinite(lat) || !Number.isFinite(lon)
    || Math.abs(lat) > 90 || Math.abs(lon) > 180 || !(radius > 0)) {
    return { code: 'LOCATION_UNCONFIGURED', message: 'Ghim sự kiện chưa hợp lệ. Hãy liên hệ ban tổ chức.' };
  }
  const age = Math.abs(now - fix.capturedAt.getTime());
  if (!Number.isFinite(age) || age > locationLifetimeMs) {
    return { code: 'LOCATION_STALE', message: 'Vị trí đã quá 2 phút. Hãy cập nhật vị trí.' };
  }
  if (!Number.isFinite(fix.accuracy) || fix.accuracy < 0 || fix.accuracy > 100) {
    return { code: 'LOCATION_INACCURATE', message: 'Sai số GPS phải từ 100 m trở xuống. Hãy thử lại ở nơi thoáng.' };
  }
  const distance = haversineMeters(lat, lon, fix.latitude, fix.longitude);
  if (!Number.isFinite(distance)) return { code: 'LOCATION_INVALID', message: 'Hãy cập nhật vị trí.' };
  // Allow one micrometre for floating-point noise at the boundary.
  const outside = distance - radius > 1e-6;
  const meters = outside ? Math.ceil(distance) : Math.round(distance);
  return {
    code: outside ? 'LOCATION_OUT_OF_RANGE' : 'OK',
    message: (outside ? 'Bạn ở ngoài phạm vi.' : 'Bạn ở trong phạm vi.')
      + ' Cách ghim khoảng ' + meters + ' m. Bán kính cho phép ' + radius + ' m.',
  };
}
