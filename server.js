import express from 'express';
import crypto from 'crypto';
import dns from 'dns/promises';
import fs from 'fs';
import net from 'net';
import path from 'path';
import { Readable } from 'stream';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import NodeCache from 'node-cache';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.set('trust proxy', 1);

const JWT_SECRET =
  String(process.env.JWT_SECRET || '').trim() ||
  crypto.randomBytes(32).toString('hex');
const JWT_ISSUER = 'soniccrate';
const USERS_FILE = path.join(__dirname, 'Song', 'server', 'users.json');

const usersByEmail = new Map();
const streamCache = new NodeCache({ stdTTL: 1800, maxKeys: 500, checkperiod: 300 });
const ytCache = new NodeCache({ stdTTL: 3600, maxKeys: 500, checkperiod: 600 });

const allowedUpstreamHosts = new Set([
  'itunes.apple.com',
  'is1-ssl.mzstatic.com',
  'is2-ssl.mzstatic.com',
  'is3-ssl.mzstatic.com',
  'is4-ssl.mzstatic.com',
  'is5-ssl.mzstatic.com',
  'audio-ssl.itunes.apple.com',
  'audius.co',
  'api.audius.co',
  'www.youtube.com',
  'i.ytimg.com',
  'm.youtube.com',
]);

app.use(
  helmet({
    contentSecurityPolicy: false,
    frameguard: false,
    crossOriginResourcePolicy: false,
    crossOriginOpenerPolicy: false,
  })
);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      const allowedRaw = String(process.env.ALLOWED_ORIGINS || '').trim();
      if (!allowedRaw) return callback(null, true);
      const allowed = allowedRaw.split(',').map((s) => s.trim());
      return callback(null, allowed.includes(origin));
    },
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Range'],
  })
);

app.use(express.json({ limit: '1mb' }));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: 'Too many auth attempts. Please slow down.',
});

const streamLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
});

function loadUsersFromDisk() {
  try {
    if (fs.existsSync(USERS_FILE)) {
      try {
        const stats = fs.statSync(USERS_FILE);
        if ((stats.mode & 0o077) !== 0) {
          fs.chmodSync(USERS_FILE, 0o600);
        }
      } catch (_) {}

      const list = JSON.parse(fs.readFileSync(USERS_FILE, 'utf-8'));
      if (Array.isArray(list)) {
        list.forEach((u) => {
          if (u && typeof u.email === 'string') {
            usersByEmail.set(u.email.toLowerCase(), u);
          }
        });
      }
    }
  } catch (_) {
    // Ignore read failures on startup
  }
}

function saveUsersToDisk() {
  try {
    fs.mkdirSync(path.dirname(USERS_FILE), { recursive: true });
    const list = Array.from(usersByEmail.values());
    fs.writeFileSync(USERS_FILE, JSON.stringify(list, null, 2), {
      encoding: 'utf-8',
      mode: 0o600,
    });
    fs.chmodSync(USERS_FILE, 0o600);
  } catch (_) {
    // Ignore write failures
  }
}

loadUsersFromDisk();

function issueToken(user) {
  return jwt.sign(
    {
      sub: user.email,
      name: user.name,
      verified: Boolean(user.emailVerified),
    },
    JWT_SECRET,
    { expiresIn: '7d', issuer: JWT_ISSUER }
  );
}

function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET, { issuer: JWT_ISSUER });
  } catch {
    return null;
  }
}

function authenticateRequest(req) {
  const authHeader = String(req.headers.authorization || '').trim();
  let token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) token = String(req.query.token || '').trim();
  if (!token) return null;

  const claims = verifyToken(token);
  if (!claims || !claims.sub) return null;

  const email = String(claims.sub || '').toLowerCase();
  return usersByEmail.get(email) || null;
}

function timingSafeMatch(a, b) {
  if (!a || !b) return false;
  const bufA = Buffer.from(String(a), 'utf8');
  const bufB = Buffer.from(String(b), 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function sanitizeTerm(val, maxLen = 200) {
  return String(val || '').trim().slice(0, maxLen);
}

function isPrivateOrLocalIP(ip) {
  if (!ip) return true;
  const lower = String(ip).toLowerCase();
  if (lower === '::1' || lower === '::' || lower.startsWith('fc') || lower.startsWith('fd') || lower.startsWith('fe80:')) {
    return true;
  }
  if (lower.startsWith('::ffff:')) {
    return isPrivateOrLocalIP(lower.slice(7));
  }
  const parts = lower.split('.').map(Number);
  if (parts.length === 4 && parts.every((n) => Number.isInteger(n) && n >= 0 && n <= 255)) {
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
  }
  return false;
}

function isPrivateOrLocalHost(hostname) {
  if (!hostname) return true;
  const host = hostname.toLowerCase();
  if (host === 'localhost' || host.endsWith('.localhost')) return true;
  if (net.isIP(host)) return isPrivateOrLocalIP(host);
  return false;
}

async function assertAllowedUpstream(rawUrl) {
  if (!rawUrl) throw new Error('missing url');
  const parsed = new URL(rawUrl);

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('invalid scheme');
  }

  const host = parsed.hostname.toLowerCase();
  if (!allowedUpstreamHosts.has(host) || isPrivateOrLocalHost(host)) {
    throw new Error(`disallowed host: ${host}`);
  }

  if (parsed.username || parsed.password) {
    throw new Error('credentials not allowed in upstream url');
  }

  try {
    const resolved = await dns.lookup(host, { all: true });
    if (resolved.some((entry) => isPrivateOrLocalIP(entry.address))) {
      throw new Error(`blocked private host: ${host}`);
    }
  } catch (err) {
    if (String(err?.message || '').startsWith('blocked private host')) {
      throw err;
    }
  }

  return parsed;
}

function normalizeTrack(item, recReason = '') {
  const artwork100 = item.artworkUrl100 || '';
  const obj = {
    trackId: Number(item.trackId || 0),
    artistId: Number(item.artistId || 0),
    collectionId: Number(item.collectionId || 0),
    trackName: String(item.trackName || '').trim(),
    artistName: String(item.artistName || '').trim(),
    previewUrl: item.previewUrl || '',
    artworkUrl100: artwork100,
    artworkUrl600: artwork100 ? artwork100.replace('100x100bb', '600x600bb') : '',
    trackViewUrl: item.trackViewUrl || '',
    collectionName: String(item.collectionName || '').trim(),
    primaryGenreName: item.primaryGenreName || '',
    trackTimeMillis: Number(item.trackTimeMillis || 0),
    releaseDate: item.releaseDate || '',
    trackPrice: Number(item.trackPrice || 0),
    currency: item.currency || 'USD',
  };

  if (recReason || item.recReason) {
    obj.recReason = recReason || item.recReason;
  }
  return obj;
}

async function fetchTracksHelper(query, limit = 20, recReason = '') {
  const cleanQuery = sanitizeTerm(query, 200);
  if (!cleanQuery) return [];
  const searchURL = `https://itunes.apple.com/search?term=${encodeURIComponent(cleanQuery)}&media=music&entity=song&limit=${limit}`;
  const response = await fetch(searchURL);
  if (!response.ok) return [];
  const data = await response.json();
  return Array.isArray(data.results)
    ? data.results.map((item) => normalizeTrack(item, recReason))
    : [];
}

async function fetchWeeklyHitsHelper(limit = 12) {
  try {
    const rssURL = `https://itunes.apple.com/us/rss/topsongs/limit=${limit}/json`;
    const r = await fetch(rssURL);
    if (r.ok) {
      const data = await r.json();
      const entries = data?.feed?.entry || [];
      if (Array.isArray(entries) && entries.length > 0) {
        const hits = [];
        entries.forEach((entry, idx) => {
          const trackId = Number(entry?.id?.attributes?.['im:id'] || 0);
          const imgs = Array.isArray(entry?.['im:image']) ? entry['im:image'] : [];
          const art100 = imgs.length ? imgs[imgs.length - 1].label : '';
          const art600 = art100 ? art100.replace('170x170bb', '600x600bb') : '';
          const links = Array.isArray(entry?.link) ? entry.link : [];
          let previewUrl = '';
          let trackViewUrl = '';
          links.forEach((l) => {
            const attrs = l?.attributes || {};
            if ((attrs.type && attrs.type.includes('audio')) || attrs.rel === 'enclosure') {
              previewUrl = attrs.href || '';
            } else if (attrs.rel === 'alternate' && !trackViewUrl) {
              trackViewUrl = attrs.href || '';
            }
          });
          const trackName = String(entry?.['im:name']?.label || '').trim();
          const artistName = String(entry?.['im:artist']?.label || '').trim();
          if (previewUrl && trackName) {
            hits.push({
              trackId,
              artistId: 0,
              collectionId: 0,
              trackName,
              artistName,
              collectionName: String(entry?.['im:collection']?.['im:name']?.label || '').trim(),
              previewUrl,
              artworkUrl100: art100,
              artworkUrl600: art600,
              trackViewUrl,
              primaryGenreName: entry?.category?.attributes?.label || '',
              releaseDate: entry?.['im:releaseDate']?.label || '',
              trackTimeMillis: 210000,
              recReason: `Weekly Global Chart #${idx + 1}`,
            });
          }
        });
        if (hits.length > 0) return hits;
      }
    }
  } catch (_) {}

  try {
    const fallback = await fetchTracksHelper('top hits 2025', limit);
    return fallback.map((t, i) => ({
      ...t,
      recReason: `Weekly Hit #${i + 1}`,
    }));
  } catch (_) {
    return [];
  }
}

async function isYouTubeEmbeddable(videoId) {
  try {
    const oembedUrl = `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}&format=json`;
    const r = await fetch(oembedUrl);
    return r.ok;
  } catch (_) {
    return false;
  }
}

async function lookupYouTubeVideoID(trackName, artistName) {
  const cleanTrack = sanitizeTerm(trackName, 120);
  const cleanArtist = sanitizeTerm(artistName, 120);
  const cacheKey = `${cleanTrack}::${cleanArtist}`.toLowerCase();
  const cached = ytCache.get(cacheKey);
  if (cached) return cached;

  const query = `${cleanTrack} ${cleanArtist} official audio`.trim();
  const searchURL = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
  try {
    const resp = await fetch(searchURL, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/122.0.0.0 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9',
      },
    });
    if (!resp.ok) return '';
    const html = await resp.text();
    const matches = [...html.matchAll(/"videoId":"([a-zA-Z0-9_-]{11})"/g)].map((m) => m[1]);
    const candidates = [...new Set(matches)].slice(0, 5);
    if (!candidates.length) return '';

    const checks = await Promise.all(candidates.map((id) => isYouTubeEmbeddable(id)));
    const validIdx = checks.findIndex(Boolean);
    const chosen = validIdx >= 0 ? candidates[validIdx] : candidates[0];
    ytCache.set(cacheKey, chosen);
    return chosen;
  } catch (_) {
    return '';
  }
}

async function resolveDirectFullSongURL(trackName, artistName) {
  const cleanTrack = sanitizeTerm(trackName, 120);
  const cleanArtist = sanitizeTerm(artistName, 120);
  const cacheKey = `${cleanTrack}::${cleanArtist}`.toLowerCase();
  const cached = streamCache.get(cacheKey);
  if (cached) return cached;

  const query = `${cleanTrack} ${cleanArtist}`.trim();
  if (!query) return '';

  try {
    const r = await fetch(
      `https://api.audius.co/v1/tracks/search?query=${encodeURIComponent(query)}&app_name=soniccrate`,
      { signal: AbortSignal.timeout(1200) }
    );
    if (r.ok) {
      const data = await r.json();
      const first = data?.data?.[0];
      if (first && first.id) {
        const audiusStream = `https://api.audius.co/v1/tracks/${encodeURIComponent(first.id)}/stream?app_name=soniccrate`;
        streamCache.set(cacheKey, audiusStream);
        return audiusStream;
      }
    }
  } catch (_) {}

  return '';
}

function resolveFirebaseRuntimeConfig() {
  if (process.env.FIREBASE_API_KEY && process.env.FIREBASE_PROJECT_ID) {
    return {
      configured: true,
      apiKey: process.env.FIREBASE_API_KEY,
      authDomain:
        process.env.FIREBASE_AUTH_DOMAIN ||
        `${process.env.FIREBASE_PROJECT_ID}.firebaseapp.com`,
      projectId: process.env.FIREBASE_PROJECT_ID,
      storageBucket:
        process.env.FIREBASE_STORAGE_BUCKET ||
        `${process.env.FIREBASE_PROJECT_ID}.firebasestorage.app`,
      messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID || '',
      appId: process.env.FIREBASE_APP_ID || '',
      firestoreDatabaseId: process.env.FIREBASE_FIRESTORE_DATABASE_ID || '(default)',
    };
  }

  const rootConfig = path.join(__dirname, 'firebase-applet-config.json');
  if (fs.existsSync(rootConfig)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(rootConfig, 'utf8'));
      if (
        parsed &&
        parsed.apiKey &&
        !String(parsed.apiKey).includes('your_firebase_api_key')
      ) {
        return { configured: true, ...parsed };
      }
    } catch (_) {}
  }

  return { configured: false };
}

app.post('/auth/register', authLimiter, async (req, res) => {
  const name = sanitizeTerm(req.body?.name, 80);
  const email = sanitizeTerm(req.body?.email, 254).toLowerCase();
  const password = String(req.body?.password || '');

  if (!name || !email || password.length < 4) {
    return res.status(400).send('Name, valid email, and password (min 4 chars) are required');
  }

  if (usersByEmail.has(email)) {
    return res.status(409).send('An account with that email already exists. Please sign in.');
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const verificationToken = crypto.randomBytes(24).toString('hex');

  const record = {
    name,
    email,
    passwordHash,
    emailVerified: false,
    verificationToken,
    createdAt: new Date().toISOString(),
  };

  usersByEmail.set(email, record);
  saveUsersToDisk();

  const token = issueToken(record);
  const verificationLink = `/?verifyToken=${encodeURIComponent(verificationToken)}&email=${encodeURIComponent(email)}`;

  return res.json({
    token,
    user: {
      name: record.name,
      email: record.email,
      emailVerified: false,
    },
    verificationLink,
  });
});

app.post('/auth/login', authLimiter, async (req, res) => {
  const email = sanitizeTerm(req.body?.email, 254).toLowerCase();
  const password = String(req.body?.password || '');

  if (!email || !password) {
    return res.status(400).send('Email and password are required');
  }

  const record = usersByEmail.get(email);
  if (!record || !record.passwordHash) {
    return res.status(401).send('Invalid email or password');
  }

  const matches = await bcrypt.compare(password, record.passwordHash);
  if (!matches) {
    return res.status(401).send('Invalid email or password');
  }

  if (!record.verificationToken) {
    record.verificationToken = crypto.randomBytes(24).toString('hex');
    usersByEmail.set(email, record);
    saveUsersToDisk();
  }

  const token = issueToken(record);
  const verificationLink =
    !record.emailVerified && record.verificationToken
      ? `/?verifyToken=${encodeURIComponent(record.verificationToken)}&email=${encodeURIComponent(email)}`
      : '';

  return res.json({
    token,
    user: {
      uid: record.uid || '',
      name: record.name,
      email: record.email,
      emailVerified: Boolean(record.emailVerified),
    },
    verificationLink,
  });
});

app.post('/auth/firebase-sync', authLimiter, (req, res) => {
  const uid = sanitizeTerm(req.body?.uid, 128);
  const email = sanitizeTerm(req.body?.email, 254).toLowerCase();
  let name = sanitizeTerm(req.body?.name, 80);
  const emailVerified = Boolean(req.body?.emailVerified);

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).send('valid email is required');
  }
  if (uid && !/^[a-zA-Z0-9_-]+$/.test(uid)) {
    return res.status(400).send('invalid uid');
  }
  if (!name) {
    name = email.split('@')[0].slice(0, 80);
  }

  let record = usersByEmail.get(email);
  if (!record) {
    record = {
      uid,
      name,
      email,
      passwordHash: '',
      emailVerified,
      verificationToken: crypto.randomBytes(24).toString('hex'),
      createdAt: new Date().toISOString(),
    };
  } else {
    if (uid) record.uid = uid;
    if (name) record.name = name;
    if (emailVerified) record.emailVerified = true;
    if (!record.verificationToken) {
      record.verificationToken = crypto.randomBytes(24).toString('hex');
    }
  }
  usersByEmail.set(email, record);
  saveUsersToDisk();

  const token = issueToken(record);
  const verificationLink =
    !record.emailVerified && record.verificationToken
      ? `/?verifyToken=${encodeURIComponent(record.verificationToken)}&email=${encodeURIComponent(email)}`
      : '';

  return res.json({
    token,
    user: {
      uid: record.uid || '',
      name: record.name,
      email: record.email,
      emailVerified: Boolean(record.emailVerified),
    },
    verificationLink,
  });
});

app.get('/auth/verify', authLimiter, (req, res) => {
  const verifyTok = sanitizeTerm(req.query.verifyToken, 128);
  const email = sanitizeTerm(req.query.email, 254).toLowerCase();

  const record = usersByEmail.get(email);
  if (!record || !verifyTok || !record.verificationToken) {
    return res.status(400).send('Invalid or expired verification link');
  }
  if (!timingSafeMatch(verifyTok, record.verificationToken)) {
    return res.status(400).send('Invalid or expired verification link');
  }

  record.emailVerified = true;
  usersByEmail.set(email, record);
  saveUsersToDisk();

  const token = issueToken(record);

  return res.json({
    token,
    user: {
      uid: record.uid || '',
      name: record.name,
      email: record.email,
      emailVerified: true,
    },
  });
});

app.post('/auth/logout', (_req, res) => {
  return res.json({ ok: true });
});

app.get('/auth/me', (req, res) => {
  const user = authenticateRequest(req);
  if (!user) return res.status(401).send('unauthorized');

  return res.json({
    uid: user.uid || '',
    name: user.name,
    email: user.email,
    emailVerified: Boolean(user.emailVerified),
  });
});

app.get('/stream', streamLimiter, async (req, res) => {
  const track = sanitizeTerm(req.query.track, 120);
  const artist = sanitizeTerm(req.query.artist, 120);
  const previewUrl = sanitizeTerm(req.query.preview, 500);

  const user = authenticateRequest(req);
  let targetUrl = '';

  if (user && track) {
    targetUrl = await resolveDirectFullSongURL(track, artist);
  }
  if (!targetUrl) {
    targetUrl = previewUrl;
  }
  if (!targetUrl) {
    return res.status(404).send('no audio stream available');
  }

  try {
    const validatedUrl = await assertAllowedUpstream(targetUrl);
    const headers = { 'User-Agent': 'Mozilla/5.0' };
    if (req.headers.range) headers.Range = req.headers.range;

    let upstream = await fetch(validatedUrl, { headers });
    if ((!upstream.ok || !upstream.body) && previewUrl && targetUrl !== previewUrl) {
      const fallbackUrl = await assertAllowedUpstream(previewUrl);
      upstream = await fetch(fallbackUrl, { headers });
    }
    if (!upstream.ok || !upstream.body) {
      return res.status(502).send('failed to fetch upstream audio');
    }

    res.status(upstream.status);
    res.setHeader('Content-Type', upstream.headers.get('content-type') || 'audio/mpeg');
    const cl = upstream.headers.get('content-length');
    if (cl) res.setHeader('Content-Length', cl);
    const cr = upstream.headers.get('content-range');
    if (cr) res.setHeader('Content-Range', cr);
    res.setHeader('Accept-Ranges', 'bytes');

    Readable.fromWeb(upstream.body).pipe(res);
  } catch (_) {
    if (!res.headersSent) {
      return res.status(400).send('invalid upstream audio source');
    }
  }
});

app.get('/fulltrack', async (req, res) => {
  const user = authenticateRequest(req);
  if (!user) return res.status(401).send('Sign in required to unlock full-length songs');

  const track = sanitizeTerm(req.query.track, 120);
  const artist = sanitizeTerm(req.query.artist, 120);
  const preview = sanitizeTerm(req.query.preview, 500);

  if (!track) return res.status(400).send("missing 'track' query param");

  const youtubeId = await lookupYouTubeVideoID(track, artist);
  const token = issueToken(user);
  const fullAudioUrl = `/stream?track=${encodeURIComponent(track)}&artist=${encodeURIComponent(artist)}&preview=${encodeURIComponent(preview)}&token=${encodeURIComponent(token)}`;

  return res.json({
    trackName: track,
    artistName: artist,
    fullAudioUrl,
    youtubeId,
    source: 'Full-Length Member Stream',
    authenticated: true,
  });
});

app.get('/recommendations', async (req, res) => {
  const rawArtists = sanitizeTerm(req.query.artists, 400);
  const rawGenres = sanitizeTerm(req.query.genres, 400);
  const rawExclude = sanitizeTerm(req.query.exclude, 800);

  const excludeSet = new Set(
    rawExclude
      ? rawExclude
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : []
  );

  const seeds = [];
  const basis = [];

  if (rawArtists) {
    rawArtists
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 3)
      .forEach((artist) => {
        seeds.push({
          term: artist,
          reason: `Based on your activity with ${artist}`,
        });
        basis.push(artist);
      });
  }

  if (rawGenres) {
    rawGenres
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .forEach((genre) => {
        if (seeds.length < 4) {
          seeds.push({
            term: `${genre} hits`,
            reason: `Matched to your ${genre} listening sessions`,
          });
          basis.push(genre);
        }
      });
  }

  if (seeds.length === 0) {
    seeds.push(
      { term: 'Daft Punk', reason: 'Studio Discovery · Electronic Essentials' },
      { term: 'The Weeknd', reason: 'Studio Discovery · Synthwave & Pop' },
      { term: 'Tame Impala', reason: 'Studio Discovery · Modern Psychedelia' }
    );
    basis.push('Electronic Essentials', 'Synthwave & Pop', 'Modern Psychedelia');
  }

  try {
    const [weeklyHits, ...forYouPools] = await Promise.all([
      fetchWeeklyHitsHelper(12),
      ...seeds.map((s) => fetchTracksHelper(s.term, 8, s.reason).catch(() => [])),
    ]);

    const seen = new Set();
    const forYou = [];

    for (let round = 0; round < 8 && forYou.length < 12; round++) {
      for (let sIdx = 0; sIdx < forYouPools.length; sIdx++) {
        const pool = forYouPools[sIdx] || [];
        if (round < pool.length) {
          const t = pool[round];
          const idStr = String(t.trackId || '');
          if (t.trackId && !seen.has(t.trackId) && !excludeSet.has(idStr) && t.previewUrl) {
            seen.add(t.trackId);
            forYou.push(t);
            if (forYou.length >= 12) break;
          }
        }
      }
    }

    const now = new Date();
    const startOfYear = new Date(now.getFullYear(), 0, 1);
    const weekNum = Math.ceil(((now - startOfYear) / 86400000 + startOfYear.getDay() + 1) / 7);
    const dateStr = now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

    return res.json({
      weekLabel: `Week ${weekNum} · ${dateStr}`,
      activityBasis: basis,
      forYou,
      weeklyHits,
    });
  } catch (_) {
    return res.status(500).send('failed to load recommendations');
  }
});

app.get('/search', async (req, res) => {
  const query = sanitizeTerm(req.query.q, 200);
  if (!query) {
    return res.status(400).send("missing query param 'q'");
  }

  try {
    const results = await fetchTracksHelper(query, 20);
    return res.json(results);
  } catch (_) {
    return res.status(500).send('failed to reach iTunes API');
  }
});

app.get('/artist', async (req, res) => {
  const artistName = sanitizeTerm(req.query.name, 150);
  if (!artistName) {
    return res.status(400).send("missing query param 'name'");
  }

  const encoded = encodeURIComponent(artistName);
  const songsURL = `https://itunes.apple.com/search?term=${encoded}&media=music&entity=song&limit=10`;
  const albumsURL = `https://itunes.apple.com/search?term=${encoded}&media=music&entity=album&limit=8`;

  try {
    const [songsResp, albumsResp] = await Promise.all([
      fetch(songsURL).catch(() => null),
      fetch(albumsURL).catch(() => null),
    ]);

    let topTracks = [];
    let albums = [];

    if (songsResp && songsResp.ok) {
      const songsData = await songsResp.json();
      topTracks = Array.isArray(songsData.results) ? songsData.results.map((i) => normalizeTrack(i)) : [];
    }

    if (albumsResp && albumsResp.ok) {
      const albumsData = await albumsResp.json();
      albums = Array.isArray(albumsData.results)
        ? albumsData.results.map((a) => ({
            collectionId: a.collectionId || 0,
            collectionName: a.collectionName || '',
            artistName: a.artistName || '',
            artworkUrl100: a.artworkUrl100 || '',
            releaseDate: a.releaseDate || '',
            trackCount: a.trackCount || 0,
            primaryGenreName: a.primaryGenreName || '',
            collectionViewUrl: a.collectionViewUrl || '',
          }))
        : [];
    }

    return res.json({
      artistName,
      topTracks,
      albums,
    });
  } catch (_) {
    return res.status(500).send('failed to fetch artist profile');
  }
});

app.get('/lyrics', async (req, res) => {
  const track = sanitizeTerm(req.query.track, 150);
  const artist = sanitizeTerm(req.query.artist, 150);
  if (!track || !artist) {
    return res.status(400).send("missing 'track' or 'artist' query param");
  }

  const searchURL = `https://lrclib.net/api/search?track_name=${encodeURIComponent(track)}&artist_name=${encodeURIComponent(artist)}`;

  try {
    const response = await fetch(searchURL, {
      headers: { 'User-Agent': 'SonicCrate/1.0' },
    });
    if (response.ok) {
      const items = await response.json();
      if (Array.isArray(items) && items.length > 0) {
        const match = items.find((i) => i.plainLyrics || i.syncedLyrics);
        if (match) {
          return res.json({
            trackName: match.trackName || track,
            artistName: match.artistName || artist,
            plainLyrics: match.plainLyrics || '',
            syncedLyrics: match.syncedLyrics || '',
            found: true,
          });
        }
      }
    }
  } catch (_) {}

  return res.json({
    trackName: track,
    artistName: artist,
    plainLyrics: '',
    syncedLyrics: '',
    found: false,
  });
});

app.get(['/api/firebase-config', '/firebase-applet-config.json'], (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  return res.json(resolveFirebaseRuntimeConfig());
});

const clientDir = path.join(__dirname, 'Song', 'client');
app.use(express.static(clientDir));
app.get('*', (_req, res) => {
  res.sendFile(path.join(clientDir, 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running at http://0.0.0.0:${PORT}`);
});
