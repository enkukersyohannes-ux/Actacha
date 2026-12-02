import express from 'express';
import { dbQuery } from '../db.js';

const router = express.Router();

function toRad(deg) {
  return (deg * Math.PI) / 180;
}

function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function compassDirection(lat1, lng1, lat2, lng2) {
  const y = Math.sin(toRad(lng2 - lng1)) * Math.cos(toRad(lat2));
  const x =
    Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
    Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(toRad(lng2 - lng1));
  const bearing = ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
  const dirs = ['North', 'Northeast', 'East', 'Southeast', 'South', 'Southwest', 'West', 'Northwest'];
  return dirs[Math.round(bearing / 45) % 8];
}

router.get('/nearby', async (req, res) => {
  try {
    const kind = String(req.query.kind || 'all');
    const lat = req.query.lat !== undefined ? Number(req.query.lat) : null;
    const lng = req.query.lng !== undefined ? Number(req.query.lng) : null;

    const rows =
      kind && kind !== 'all'
        ? await dbQuery('SELECT * FROM nearby_places WHERE kind = ?', [kind])
        : await dbQuery('SELECT * FROM nearby_places');

    const hasCoords = Number.isFinite(lat) && Number.isFinite(lng);
    const places = rows.map((p) => {
      if (!hasCoords) return { ...p, distanceKm: null, direction: null };
      const dist = haversineKm(lat, lng, p.lat, p.lng);
      return {
        ...p,
        distanceKm: Math.round(dist * 100) / 100,
        direction: compassDirection(lat, lng, p.lat, p.lng),
      };
    });

    if (hasCoords) {
      places.sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
    }

    return res.json({ places });
  } catch {
    return res.status(500).json({ error: 'Unable to load nearby locations.' });
  }
});

export default router;
