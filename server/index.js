import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { getDbEngine, initDb } from './db.js';
import authRoutes from './routes/auth.js';
import providerRoutes from './routes/providers.js';
import nearbyRoutes from './routes/nearby.js';
import loanRoutes from './routes/loans.js';
import safeSpaceRoutes from './routes/safeSpace.js';

const app = express();
const PORT = Number(process.env.PORT || 3001);
const isProd = process.env.NODE_ENV === 'production';

if (process.env.TRUST_PROXY === '1' || isProd) {
  app.set('trust proxy', 1);
}

// Enforce HTTPS in production behind proxy (Render)
app.use((req, res, next) => {
  if (isProd && req.headers['x-forwarded-proto'] && req.headers['x-forwarded-proto'] !== 'https') {
    return res.redirect(301, `https://${req.headers.host}${req.originalUrl}`);
  }
  return next();
});

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:', 'blob:', 'https://*.tile.openstreetmap.org'],
        connectSrc: [
          "'self'",
          'https://api.open-meteo.com',
          'https://geocoding-api.open-meteo.com',
        ],
        fontSrc: ["'self'", 'data:'],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
      },
    },
  })
);

if (process.env.CLIENT_ORIGIN) {
  const allowed = process.env.CLIENT_ORIGIN.split(',').map((s) => s.trim());
  app.use(cors({ origin: allowed, credentials: true }));
}

app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (req, res) => {
  res.json({ ok: true, app: 'Enat', db: getDbEngine() });
});

app.use('/api/auth', authRoutes);
app.use('/api', providerRoutes);
app.use('/api', nearbyRoutes);
app.use('/api', loanRoutes);
app.use('/api/safe', safeSpaceRoutes);

// Serve built Vite PWA static files when present
const distDir = path.resolve(process.cwd(), 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get(/^\/(?!api\/).*/, (req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

initDb()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Enat server running on port ${PORT} (${getDbEngine()})`);
    });
  })
  .catch((err) => {
    console.error('Failed to initialize Enat database:', err);
    process.exit(1);
  });
