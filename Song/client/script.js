let activeAudio = null;
let activeButton = null;
let activeTrackIndex = -1;
let activeTrackObject = null;
let currentRenderedList = [];
let activePlaybackQueue = [];
let allTracks = [];
let currentPlaybackRate = 1.0;
let currentLyricsText = '';
let lastLyricsResponse = null;
let trackDensityMode = 'grid'; // 'grid' | 'compact'
let discoverFilterChip = 'all'; // 'all' | 'in-crate' | 'playable'
let splitLyricsActive = false;
let lyricsColumnMode = 'two-col'; // 'two-col' | 'one-col'

// Fresh Initial Catalog Shuffle State
const CATALOG_DISCOVERY_SEEDS = [
  'Khruangbin',
  'Sade',
  'Kaytranada',
  'Parcels',
  'Frank Ocean',
  'Tame Impala',
  'Nujabes',
  'Daft Punk',
  'Men I Trust',
  'The Weeknd',
  'Anderson Paak',
  'Fleetwood Mac',
  'BadBadNotGood',
  'Disclosure',
  'Thundercat',
  'L Imperatrice',
  'Jungle',
  'Blood Orange',
  'Tom Misch',
  'Kendrick Lamar',
];
const LAST_CATALOG_SEEDS_KEY = 'sonic_crate_last_catalog_seeds_v1';
const LAST_CATALOG_TRACKS_KEY = 'sonic_crate_last_catalog_tracks_v1';
let initialCatalogPromise = null;

// Weekly Recommendations State
let weeklyForYouTracks = [];
let weeklyHitsTracks = [];
let weeklyFilterMode = 'all'; // 'all' | 'activity' | 'hits'
const ACTIVITY_STORAGE_KEY = 'sonic_crate_user_activity_v1';
let userActivity = loadUserActivity();

// Auth State (Guest = 3-Record Sampling Booth, Member = Full Catalog & Full Songs)
const AUTH_TOKEN_KEY = 'sonic_crate_auth_token_v1';
const AUTH_USER_KEY = 'sonic_crate_auth_user_v1';
const VERIFY_LINK_KEY = 'sonic_crate_verify_link_v1';
let authToken = localStorage.getItem(AUTH_TOKEN_KEY) || '';
let currentUser = loadUserFromStorage();
let pendingVerificationLink = localStorage.getItem(VERIFY_LINK_KEY) || '';
let authModalMode = 'register';
let currentFullTrackData = null;
let fullTrackSourceMode = 'studio'; // 'studio' | 'youtube'
const fullTrackClientCache = new Map();

// Firebase Auth & Firestore State
let fbApp = null;
let fbAuth = null;
let fbDb = null;
let fbModules = null;
let fbInitPromise = null;

// Needle-Drop Sound State (OFF by default) & Reduced Motion (nomo)
const NEEDLE_DROP_KEY = 'sonic_crate_needle_drop_v1';
const NOMO_STORAGE_KEY = 'sonic_crate_nomo_v1';
let needleDropEnabled = localStorage.getItem(NEEDLE_DROP_KEY) === 'true';
let nomoEnabled =
  localStorage.getItem(NOMO_STORAGE_KEY) === 'true' ||
  new URLSearchParams(window.location.search).get('nomo') === '1';

// Dynamic Deck Color State
let activeDeckColorToken = 0;
let currentDeckAccentHex = '#D96B27';

// Lyrics Card Cache for 3D Flip Liner Notes
const lyricsCardCache = new Map();

// Saved Crate & Physical Spine Browser
const CRATE_STORAGE_KEY = 'sonic_crate_saved_tracks_v1';
let savedCrate = loadCrateFromStorage();
let selectedCrateIndex = 0;

// Recently Played / Collapsible Session Log
const RECENT_SESSION_KEY = 'sonic_crate_recent_session_v1';
const MAX_RECENT_SONGS = 10;
let recentlyPlayed = loadRecentlyPlayedFromSession();
let sessionLogExpanded = false;
let standaloneRecentAudio = null;

// Guest 3-Record Sampling Booth & Pocket Crate (Max 3)
const GUEST_MOOD_SLOTS = [
  {
    id: 'groove',
    mood: 'Warm Analog Groove',
    queries: [
      'Khruangbin',
      'L Imperatrice',
      'Daft Punk Discovery',
      'Air Moon Safari',
      'Jamiroquai',
      'Tame Impala',
      'Jungle',
    ],
  },
  {
    id: 'latenight',
    mood: 'Late-Night Synth / Soul',
    queries: [
      'Sade',
      'Frank Ocean',
      'Blood Orange',
      'Sampha',
      'Portishead',
      'FKA twigs',
      'The Internet',
    ],
  },
  {
    id: 'upbeat',
    mood: 'Upbeat Rhythm',
    queries: [
      'Parcels',
      'Kaytranada',
      'Disclosure',
      'Anderson Paak',
      'Chromeo',
      'Roosevelt',
      'Purple Disco Machine',
    ],
  },
  {
    id: 'jazzhop',
    mood: 'Velvet Jazz-Hop',
    queries: [
      'Nujabes',
      'BadBadNotGood',
      'FKJ',
      'Tom Misch',
      'Robert Glasper',
      'Masego',
      'Thundercat',
    ],
  },
  {
    id: 'disco',
    mood: 'Midnight Disco & Funk',
    queries: [
      'Chic',
      'Earth Wind Fire',
      'Jamiroquai Virtual Insanity',
      'Daft Punk Random Access Memories',
      'Kool The Gang',
      'Breakbot',
      'Tuxedo',
    ],
  },
  {
    id: 'indie',
    mood: 'Sun-Faded Indie',
    queries: [
      'Men I Trust',
      'Mac DeMarco',
      'Unknown Mortal Orchestra',
      'Toro y Moi',
      'Beach House',
      'Crumb',
      'Phoebe Bridgers',
    ],
  },
];
const GUEST_BOOTH_CARD_COUNT = 3;
const POCKET_CRATE_KEY = 'sonic_crate_pocket_v1';
const LAST_BOOTH_TRACKS_KEY = 'sonic_crate_last_booth_keys_v1';
const MAX_POCKET_CRATE = 3;
const BOOTH_HOOK_LIMIT = 15;
let pocketCrate = loadPocketCrateFromStorage();
let boothMoodTracks = [];
let boothLoadPromise = null;
let boothActiveSlotId = '';
let boothLiftedSlots = new Set();
let boothAudio = null;
let boothFadeOutStarted = false;
let studioToastTimer = null;

// Blind Quiz State
const QUIZ_BEST_KEY = 'sonic_crate_quiz_best_v1';
let quizState = {
  score: 0,
  total: 0,
  streak: 0,
  bestStreak: Number(localStorage.getItem(QUIZ_BEST_KEY) || 0) || 0,
  currentTrack: null,
  options: [],
  answered: false,
  audio: null,
  timerId: null,
  roundStartMs: 0,
};

// YouTube IFrame Full-Song Engine State
let ytPlayer = null;
let ytPlayerReady = false;
let ytUsingFullEngine = false;
let ytIsPlaying = false;
let ytProgressTimer = null;
let pendingYtVideoId = '';

// Visualizer & Studio Fade Envelope State
let visualizerAnimId = null;
let audioCtx = null;
let analyser = null;
let masterGainNode = null;
const connectedAudios = new WeakSet();
let fadeAnimFrameId = null;
let isFadingIn = false;
let isDraggingTonearm = false;

const OperationType = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write',
};

function prefersReducedMotion() {
  return (
    nomoEnabled ||
    document.documentElement.classList.contains('nomo') ||
    (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  );
}

function applyNomoPreference() {
  document.documentElement.classList.toggle('nomo', nomoEnabled);
  ['guestNomoToggleBtn', 'deckNomoToggleBtn'].forEach(id => {
    const btn = document.getElementById(id);
    if (btn) {
      btn.textContent = nomoEnabled ? 'nomo: On' : 'nomo: Off';
      btn.classList.toggle('is-active', nomoEnabled);
      btn.setAttribute('aria-pressed', nomoEnabled ? 'true' : 'false');
    }
  });
  const popBtn = document.getElementById('popoverNomoBtn');
  if (popBtn) {
    popBtn.textContent = nomoEnabled ? 'Motion (nomo): Reduced' : 'Motion (nomo): Normal';
  }
  if (nomoEnabled) {
    resetBoothScoutPupils();
  }
}

function toggleNomoMotion() {
  nomoEnabled = !nomoEnabled;
  try {
    localStorage.setItem(NOMO_STORAGE_KEY, nomoEnabled ? 'true' : 'false');
  } catch (_) {}
  applyNomoPreference();
  showStudioToast(
    nomoEnabled
      ? 'Reduced motion (nomo) enabled — spins and animations paused.'
      : 'Reduced motion (nomo) turned off.'
  );
}

function handleFirestoreError(error, operationType, path) {
  const activeFbUser = fbAuth?.currentUser;
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: activeFbUser?.uid || null,
      email: activeFbUser?.email || null,
      emailVerified: activeFbUser?.emailVerified ?? null,
      isAnonymous: activeFbUser?.isAnonymous ?? null,
      tenantId: activeFbUser?.tenantId || null,
      providerInfo:
        activeFbUser?.providerData?.map(provider => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function initFirebaseClient() {
  if (fbInitPromise) return fbInitPromise;
  fbInitPromise = (async () => {
    try {
      const cfgResp = await fetch('/api/firebase-config');
      if (!cfgResp.ok) return null;
      const firebaseConfig = await cfgResp.json();
      if (!firebaseConfig || firebaseConfig.configured === false || !firebaseConfig.apiKey) {
        const googleBtn = document.getElementById('googleAuthBtn');
        if (googleBtn) googleBtn.classList.add('hidden');
        return null;
      }

      const [appMod, authMod, firestoreMod] = await Promise.all([
        import('https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js'),
        import('https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js'),
        import('https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js'),
      ]);

      fbModules = { ...appMod, ...authMod, ...firestoreMod };
      fbApp = appMod.initializeApp(firebaseConfig);
      fbAuth = authMod.getAuth(fbApp);
      fbDb = firestoreMod.getFirestore(fbApp, firebaseConfig.firestoreDatabaseId);

      try {
        await firestoreMod.getDocFromServer(firestoreMod.doc(fbDb, 'test', 'connection'));
      } catch (connErr) {
        if (connErr instanceof Error && connErr.message.includes('the client is offline')) {
          console.error('Please check your Firebase configuration.');
        }
      }

      authMod.onAuthStateChanged(fbAuth, async fbUser => {
        if (fbUser && fbUser.email && fbUser.emailVerified) {
          await syncVerifiedUserToFirestore(fbUser, fbUser.displayName || currentUser?.name || '');
        }
      });

      return { fbApp, fbAuth, fbDb, fbModules };
    } catch (err) {
      console.warn('Firebase client initialization skipped:', err);
      return null;
    }
  })();
  return fbInitPromise;
}

async function syncVerifiedUserToFirestore(fbUser, preferredName = '') {
  if (!fbDb || !fbModules || !fbUser || !fbUser.uid || !fbUser.emailVerified) return;
  const uid = String(fbUser.uid).trim().slice(0, 128);
  if (!/^[a-zA-Z0-9_\-]+$/.test(uid)) return;

  const email = String(fbUser.email || '').trim().toLowerCase().slice(0, 254);
  if (email.length < 3) return;

  const rawName = String(preferredName || fbUser.displayName || email.split('@')[0] || 'Member').trim();
  const displayName = rawName.slice(0, 80) || 'Member';

  const userDocRef = fbModules.doc(fbDb, 'users', uid);
  const privDocRef = fbModules.doc(fbDb, 'users', uid, 'private', 'info');

  try {
    const existingSnap = await fbModules.getDoc(userDocRef);
    const nowTs = fbModules.serverTimestamp();
    if (!existingSnap.exists()) {
      const batch = fbModules.writeBatch(fbDb);
      batch.set(userDocRef, {
        ownerId: uid,
        displayName,
        emailVerified: true,
        createdAt: nowTs,
        updatedAt: nowTs,
      });
      batch.set(privDocRef, {
        ownerId: uid,
        email,
        createdAt: nowTs,
      });
      await batch.commit();
    } else {
      await fbModules.updateDoc(userDocRef, {
        displayName,
        emailVerified: true,
        updatedAt: nowTs,
      });
    }
  } catch (err) {
    try {
      handleFirestoreError(err, OperationType.WRITE, `/users/${uid}`);
    } catch (_) {
      // Logged structured FirestoreErrorInfo
    }
  }
}

/* ---------- Vinyl Turntable Platter, Tonearm & Needle-Drop Sound ---------- */

function getEffectivePlaybackRate() {
  if (fullTrackSourceMode === 'youtube' && isLoggedIn()) {
    return 1.0;
  }
  return currentPlaybackRate;
}

function updatePitchReadoutUI() {
  const readout = document.getElementById('pitchActiveReadout');
  const plate = document.getElementById('pitchHardwarePlate');
  const note = document.getElementById('pitchVideoNote');
  const isVideoMode = fullTrackSourceMode === 'youtube' && isLoggedIn();

  document.querySelectorAll('.pitch-controls .pitch-notch-btn').forEach(btn => {
    btn.disabled = isVideoMode;
    btn.classList.toggle('active', !isVideoMode && Number(btn.dataset.rate) === currentPlaybackRate);
  });
  if (plate) plate.classList.toggle('is-disabled', isVideoMode);
  if (note) note.classList.toggle('hidden', !isVideoMode);

  if (readout) {
    readout.textContent = isVideoMode ? '1.00x (Locked)' : `${currentPlaybackRate.toFixed(2)}x`;
  }
}

function setTurntableSpinning(spinning) {
  const effectiveRate = getEffectivePlaybackRate();
  const platter = document.getElementById('turntablePlatter');
  const stage = document.getElementById('turntableStage');
  const tonearm = document.getElementById('turntableTonearm');
  if (platter) {
    platter.classList.toggle('is-spinning', Boolean(spinning));
    platter.dataset.speed = String(effectiveRate);
  }
  if (stage) {
    stage.dataset.speed = String(effectiveRate);
  }
  if (tonearm) {
    tonearm.classList.toggle('is-paused', !spinning && Boolean(activeTrackObject));
  }
  updatePitchReadoutUI();
}

function updateTonearmProgress(fraction, trackLoaded = Boolean(activeTrackObject)) {
  const tonearm = document.getElementById('turntableTonearm');
  if (!tonearm) return;
  if (!trackLoaded) {
    tonearm.style.setProperty('--arm-angle', '-28deg');
    tonearm.setAttribute('aria-valuenow', '0');
    return;
  }
  const clamped = Math.max(0, Math.min(1, Number(fraction) || 0));
  const angleDeg = 2 + clamped * 24;
  tonearm.style.setProperty('--arm-angle', `${angleDeg.toFixed(2)}deg`);
  tonearm.setAttribute('aria-valuenow', String(Math.round(clamped * 100)));
}

function seekToFraction(fraction) {
  const clamped = Math.max(0, Math.min(1, Number(fraction) || 0));
  if (ytUsingFullEngine && ytPlayer && ytPlayerReady && typeof ytPlayer.getDuration === 'function') {
    const dur = ytPlayer.getDuration() || (activeTrackObject?.trackTimeMillis ? activeTrackObject.trackTimeMillis / 1000 : 210);
    ytPlayer.seekTo(clamped * dur, true);
    updateTonearmProgress(clamped, true);
    return;
  }
  if (activeAudio && activeAudio.duration) {
    activeAudio.currentTime = clamped * activeAudio.duration;
    updateTonearmProgress(clamped, true);
  }
}

function initTonearmInteractions() {
  const tonearm = document.getElementById('turntableTonearm');
  const pivot = tonearm ? tonearm.querySelector('.tonearm-pivot') : null;
  if (!tonearm || !pivot) return;

  function applyPointerAngle(clientX, clientY) {
    const rect = pivot.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    // Rod points straight down at 0deg; rotating left (toward platter) increases positive angle
    const deg = (Math.atan2(-dx, Math.max(12, dy)) * 180) / Math.PI;
    const clampedDeg = Math.max(2, Math.min(26, deg));
    const fraction = (clampedDeg - 2) / 24;

    tonearm.style.setProperty('--arm-angle', `${clampedDeg.toFixed(2)}deg`);
    tonearm.setAttribute('aria-valuenow', String(Math.round(fraction * 100)));
    const slider = document.getElementById('seekSlider');
    if (slider) slider.value = String(fraction * 100);
    seekToFraction(fraction);
  }

  tonearm.addEventListener('pointerdown', e => {
    if (!activeTrackObject) return;
    isDraggingTonearm = true;
    tonearm.classList.add('is-dragging');
    tonearm.setPointerCapture(e.pointerId);
    applyPointerAngle(e.clientX, e.clientY);
  });

  tonearm.addEventListener('pointermove', e => {
    if (!isDraggingTonearm) return;
    applyPointerAngle(e.clientX, e.clientY);
  });

  const endDrag = e => {
    if (!isDraggingTonearm) return;
    isDraggingTonearm = false;
    tonearm.classList.remove('is-dragging');
    try {
      tonearm.releasePointerCapture(e.pointerId);
    } catch (_) {}
  };

  tonearm.addEventListener('pointerup', endDrag);
  tonearm.addEventListener('pointercancel', endDrag);

  tonearm.addEventListener('keydown', e => {
    if (!activeTrackObject) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      const cur = Number(tonearm.getAttribute('aria-valuenow') || 0) / 100;
      seekToFraction(Math.max(0, cur - 0.05));
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      const cur = Number(tonearm.getAttribute('aria-valuenow') || 0) / 100;
      seekToFraction(Math.min(1, cur + 0.05));
    }
  });
}

function updateNeedleDropButtonUI() {
  const btn = document.getElementById('needleDropToggleBtn');
  if (!btn) return;
  btn.textContent = needleDropEnabled ? 'Needle Drop: On' : 'Needle Drop: Off';
  btn.classList.toggle('is-on', needleDropEnabled);
  btn.setAttribute('aria-pressed', needleDropEnabled ? 'true' : 'false');
}

function toggleNeedleDropSound() {
  needleDropEnabled = !needleDropEnabled;
  try {
    localStorage.setItem(NEEDLE_DROP_KEY, needleDropEnabled ? 'true' : 'false');
  } catch (_) {}
  updateNeedleDropButtonUI();
  if (needleDropEnabled) {
    playNeedleDropEffect();
  }
}

function playNeedleDropEffect() {
  if (!needleDropEnabled) return;
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = audioCtx || new AudioContextClass();
    if (!audioCtx) audioCtx = ctx;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    // Subtle warm stylus thud
    const osc = ctx.createOscillator();
    const thumpGain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.09);
    thumpGain.gain.setValueAtTime(0.12, now);
    thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(thumpGain);
    thumpGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);

    // Subtle vinyl crackle burst
    const sampleCount = Math.floor(ctx.sampleRate * 0.16);
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      const spike = Math.random() > 0.94 ? (Math.random() * 2 - 1) * 0.45 : (Math.random() * 2 - 1) * 0.05;
      data[i] = spike * (1 - i / sampleCount);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 2400;
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.14, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.005, now + 0.16);
    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now);
  } catch (_) {}
}

/* ---------- Dynamic Album-Art Color Cross-Fade ---------- */

function hslToRgb(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r1 = 0, g1 = 0, b1 = 0;
  if (h < 60) { r1 = c; g1 = x; }
  else if (h < 120) { r1 = x; g1 = c; }
  else if (h < 180) { g1 = c; b1 = x; }
  else if (h < 240) { g1 = x; b1 = c; }
  else if (h < 300) { r1 = x; b1 = c; }
  else { r1 = c; b1 = x; }
  return [Math.round((r1 + m) * 255), Math.round((g1 + m) * 255), Math.round((b1 + m) * 255)];
}

function hashColorFromText(text) {
  let hash = 0;
  for (let i = 0; i < text.length; i++) {
    hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
  }
  const hue = hash % 360;
  return hslToRgb(hue, 0.62, 0.54);
}

function setDeckColorTheme(rgb) {
  const root = document.documentElement;
  if (!rgb || !Array.isArray(rgb)) {
    root.style.setProperty('--deck-tint', 'rgba(217, 107, 39, 0.14)');
    root.style.setProperty('--deck-glow', 'rgba(217, 107, 39, 0.30)');
    root.style.setProperty('--deck-accent', '#D96B27');
    currentDeckAccentHex = '#D96B27';
    return;
  }
  // Ensure lively readable brightness on dark slate
  const r = Math.min(255, Math.max(48, rgb[0]));
  const g = Math.min(255, Math.max(48, rgb[1]));
  const b = Math.min(255, Math.max(48, rgb[2]));
  root.style.setProperty('--deck-tint', `rgba(${r}, ${g}, ${b}, 0.18)`);
  root.style.setProperty('--deck-glow', `rgba(${r}, ${g}, ${b}, 0.38)`);
  const accentStr = `rgb(${r}, ${g}, ${b})`;
  root.style.setProperty('--deck-accent', accentStr);
  currentDeckAccentHex = accentStr;
}

function applyDeckColorFromTrack(trackObj) {
  const token = ++activeDeckColorToken;
  if (!trackObj) {
    setDeckColorTheme(null);
    return;
  }

  const seed = `${trackObj.trackName || ''}-${trackObj.artistName || ''}`;
  const fallbackRgb = hashColorFromText(seed);
  setDeckColorTheme(fallbackRgb);

  const artUrl = trackObj.artworkUrl100 || trackObj.artworkUrl600;
  if (!artUrl) return;

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    if (token !== activeDeckColorToken) return;
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 16;
      canvas.height = 16;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, 16, 16);
      const data = ctx.getImageData(0, 0, 16, 16).data;
      let bestWeight = -1;
      let sumR = 0, sumG = 0, sumB = 0, weightTotal = 0;

      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const maxC = Math.max(r, g, b);
        const minC = Math.min(r, g, b);
        const sat = maxC - minC;
        const lum = (r + g + b) / 3;
        if (lum < 25 || lum > 235) continue;
        const weight = 1 + sat * 2;
        sumR += r * weight;
        sumG += g * weight;
        sumB += b * weight;
        weightTotal += weight;
        if (sat > bestWeight) bestWeight = sat;
      }

      if (weightTotal > 0) {
        setDeckColorTheme([
          Math.round(sumR / weightTotal),
          Math.round(sumG / weightTotal),
          Math.round(sumB / weightTotal),
        ]);
      }
    } catch (_) {
      // Keep deterministic vibrant fallback when CORS blocks pixel reads
    }
  };
  img.src = artUrl;
}

/* ---------- Studio Fade Envelopes ---------- */

function cancelStudioFade() {
  if (fadeAnimFrameId) {
    cancelAnimationFrame(fadeAnimFrameId);
    fadeAnimFrameId = null;
  }
  isFadingIn = false;
}

function setAudioGainValue(audio, level) {
  const clamped = Math.max(0.001, Math.min(1, level));
  if (audio) {
    try {
      audio.volume = clamped;
    } catch (_) {}
  }
  if (masterGainNode && audioCtx) {
    try {
      masterGainNode.gain.setValueAtTime(clamped, audioCtx.currentTime);
    } catch (_) {}
  }
}

function startGracefulFadeIn(audio, durationMs = 2000, startLevel = 0.01) {
  if (!audio) return;
  cancelStudioFade();
  isFadingIn = true;
  setAudioGainValue(audio, startLevel);

  const startTime = performance.now();
  function step(now) {
    if (!audio || audio.paused) {
      isFadingIn = false;
      fadeAnimFrameId = null;
      return;
    }
    const elapsed = now - startTime;
    const progress = Math.min(1, elapsed / durationMs);
    const eased = startLevel + (1 - startLevel) * (0.5 - 0.5 * Math.cos(progress * Math.PI));
    setAudioGainValue(audio, eased);

    if (progress < 1) {
      fadeAnimFrameId = requestAnimationFrame(step);
    } else {
      isFadingIn = false;
      fadeAnimFrameId = null;
      setAudioGainValue(audio, 1);
    }
  }

  fadeAnimFrameId = requestAnimationFrame(step);
}

function applyPreviewEndFadeOut(audio) {
  if (!audio || audio.paused || isFadingIn) return;
  const dur = audio.duration || 30;
  const remaining = dur - audio.currentTime;
  const fadeOutWindow = 2.4;
  if (dur > 5 && remaining > 0 && remaining <= fadeOutWindow) {
    const ratio = Math.max(0.03, remaining / fadeOutWindow);
    const easedOut = 0.5 - 0.5 * Math.cos(ratio * Math.PI);
    setAudioGainValue(audio, Math.max(0.03, easedOut));
  } else if (!isFadingIn) {
    setAudioGainValue(audio, 1);
  }
}

function gracefulPauseAudio(audio) {
  if (!audio || audio.paused) return;
  cancelStudioFade();
  const startVol = audio.volume || 1;
  const durationMs = 220;
  const startTime = performance.now();

  function step(now) {
    const elapsed = now - startTime;
    const progress = Math.min(1, elapsed / durationMs);
    const level = startVol * (1 - progress);
    setAudioGainValue(audio, Math.max(0.01, level));
    if (progress < 1) {
      fadeAnimFrameId = requestAnimationFrame(step);
    } else {
      fadeAnimFrameId = null;
      audio.pause();
      setAudioGainValue(audio, 1);
    }
  }
  fadeAnimFrameId = requestAnimationFrame(step);
}

/* ---------- Activity Signals & Auth State ---------- */

function loadUserActivity() {
  try {
    const raw = localStorage.getItem(ACTIVITY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        artists: Array.isArray(parsed.artists) ? parsed.artists : [],
        genres: Array.isArray(parsed.genres) ? parsed.genres : [],
        searches: Array.isArray(parsed.searches) ? parsed.searches : [],
      };
    }
  } catch (_) {}
  return { artists: [], genres: [], searches: [] };
}

function saveUserActivity() {
  try {
    localStorage.setItem(ACTIVITY_STORAGE_KEY, JSON.stringify(userActivity));
  } catch (_) {}
}

function recordActivitySignal({ artist = '', genre = '', searchQuery = '' } = {}) {
  const cleanArtist = String(artist || '').trim();
  const cleanGenre = String(genre || '').trim();
  const cleanSearch = String(searchQuery || '').trim();

  if (cleanArtist) {
    userActivity.artists = [
      cleanArtist,
      ...userActivity.artists.filter(a => a.toLowerCase() !== cleanArtist.toLowerCase()),
    ].slice(0, 8);
  }
  if (cleanGenre && cleanGenre.toLowerCase() !== 'music') {
    userActivity.genres = [
      cleanGenre,
      ...userActivity.genres.filter(g => g.toLowerCase() !== cleanGenre.toLowerCase()),
    ].slice(0, 6);
  }
  if (cleanSearch) {
    userActivity.searches = [
      cleanSearch,
      ...userActivity.searches.filter(s => s.toLowerCase() !== cleanSearch.toLowerCase()),
    ].slice(0, 6);
  }
  saveUserActivity();
}

function getActivityArtistsSeed() {
  const pool = [...userActivity.artists];
  recentlyPlayed.forEach(t => {
    if (t.artistName && !pool.some(a => a.toLowerCase() === t.artistName.toLowerCase())) {
      pool.push(t.artistName);
    }
  });
  savedCrate.forEach(t => {
    if (t.artistName && !pool.some(a => a.toLowerCase() === t.artistName.toLowerCase())) {
      pool.push(t.artistName);
    }
  });
  userActivity.searches.forEach(s => {
    if (s && !pool.some(a => a.toLowerCase() === s.toLowerCase())) {
      pool.push(s);
    }
  });
  return pool.slice(0, 4);
}

function getActivityGenresSeed() {
  const pool = [...userActivity.genres];
  recentlyPlayed.forEach(t => {
    if (t.primaryGenreName && !pool.some(g => g.toLowerCase() === t.primaryGenreName.toLowerCase())) {
      pool.push(t.primaryGenreName);
    }
  });
  savedCrate.forEach(t => {
    if (t.primaryGenreName && !pool.some(g => g.toLowerCase() === t.primaryGenreName.toLowerCase())) {
      pool.push(t.primaryGenreName);
    }
  });
  return pool.slice(0, 3);
}

function loadUserFromStorage() {
  try {
    const raw = localStorage.getItem(AUTH_USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (_) {
    return null;
  }
}

function saveAuthState(token, user, verifyLink = undefined) {
  const wasGuest = !isLoggedIn();
  authToken = token || '';
  currentUser = user || null;
  if (verifyLink !== undefined) {
    pendingVerificationLink = verifyLink || '';
  }
  try {
    if (authToken && currentUser) {
      localStorage.setItem(AUTH_TOKEN_KEY, authToken);
      localStorage.setItem(AUTH_USER_KEY, JSON.stringify(currentUser));
      if (pendingVerificationLink && !currentUser.emailVerified) {
        localStorage.setItem(VERIFY_LINK_KEY, pendingVerificationLink);
      } else {
        localStorage.removeItem(VERIFY_LINK_KEY);
      }
    } else {
      localStorage.removeItem(AUTH_TOKEN_KEY);
      localStorage.removeItem(AUTH_USER_KEY);
      localStorage.removeItem(VERIFY_LINK_KEY);
    }
  } catch (_) {}

  let carriedCount = 0;
  if (isLoggedIn()) {
    carriedCount = carryPocketCrateToMemberAccount();
  }

  updateAuthUI();
  if (isLoggedIn()) {
    prefetchTopTracks(currentRenderedList.slice(0, 6));
  }
  return carriedCount;
}

function isLoggedIn() {
  return Boolean(authToken && currentUser && currentUser.email);
}

function getSleeveCueText(isPlaying = false) {
  return isPlaying ? '⏸ Pause' : '▶ Play';
}

function showStudioToast(message, isSuccess = false) {
  const toast = document.getElementById('studioToast');
  if (!toast || !message) return;
  toast.textContent = message;
  toast.classList.remove('hidden');
  toast.classList.toggle('is-success', Boolean(isSuccess));
  if (studioToastTimer) clearTimeout(studioToastTimer);
  studioToastTimer = setTimeout(() => {
    toast.classList.add('hidden');
  }, 4500);
}

function showVerificationBanner({ verified = false, message = '', verifyLink = '' } = {}) {
  const verifySection = document.getElementById('popoverVerifySection');
  const verifyStatusEl = document.getElementById('popoverVerifyStatus');
  const verifyCopyEl = document.getElementById('popoverVerifyCopy');
  const directBtn = document.getElementById('directVerifyLinkBtn');

  if (verifySection) {
    verifySection.classList.toggle('hidden', Boolean(verified) || !isLoggedIn());
  }
  if (verifyStatusEl) {
    verifyStatusEl.textContent = verified ? 'Verified ✓' : 'Verify Email';
    verifyStatusEl.classList.toggle('is-pending', !verified);
  }
  if (verifyCopyEl && !verified) {
    verifyCopyEl.textContent = `Confirm link for ${currentUser?.email || 'your account'} to complete verification.`;
  }
  const linkToUse = verifyLink || pendingVerificationLink;
  if (directBtn) {
    if (linkToUse && !verified) {
      directBtn.href = linkToUse;
      directBtn.classList.remove('hidden');
    } else {
      directBtn.classList.add('hidden');
    }
  }
  if (message) {
    showStudioToast(message, Boolean(verified));
  }
}

function dismissVerificationBanner() {
  closeAccountPopover();
}

function getTimeOfDayGreeting() {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return 'Good morning';
  if (hour >= 12 && hour < 17) return 'Good afternoon';
  if (hour >= 17 && hour < 22) return 'Good evening';
  return 'Late-night studio session';
}

function getUserInitials(name, email) {
  const clean = String(name || email || 'SC').trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}

function closeAccountPopover() {
  const popover = document.getElementById('accountPopover');
  const btn = document.getElementById('authHeaderBtn');
  if (popover) popover.classList.add('hidden');
  if (btn) btn.setAttribute('aria-expanded', 'false');
}

function toggleAccountPopover() {
  const popover = document.getElementById('accountPopover');
  const btn = document.getElementById('authHeaderBtn');
  if (!popover || !btn) return;
  const willOpen = popover.classList.contains('hidden');
  popover.classList.toggle('hidden', !willOpen);
  btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
}

function updateWelcomeBannerUI() {
  const headerBtn = document.getElementById('authHeaderBtn');
  const popName = document.getElementById('popoverMemberName');
  const popEmail = document.getElementById('popoverMemberEmail');
  const popStatus = document.getElementById('popoverVerifyStatus');
  const popVerifySec = document.getElementById('popoverVerifySection');
  const directBtn = document.getElementById('directVerifyLinkBtn');

  if (!headerBtn) return;

  if (isLoggedIn()) {
    const displayName = (currentUser?.name || currentUser?.email?.split('@')[0] || 'Member').trim();
    const isVerified = Boolean(currentUser?.emailVerified);
    const statusMarkup = isVerified
      ? '<span class="mono-num">Full Song</span>'
      : '<span class="member-verify-flag">Verify</span>';

    headerBtn.innerHTML = `${escapeHtml(displayName)} · ${statusMarkup}`;
    headerBtn.className = 'btn-secondary btn-auth';
    headerBtn.title = `Account & crate utilities for ${displayName}`;

    if (popName) popName.textContent = displayName;
    if (popEmail) popEmail.textContent = currentUser?.email || '';
    if (popStatus) {
      popStatus.textContent = isVerified ? 'Verified ✓' : 'Pending';
      popStatus.classList.toggle('is-pending', !isVerified);
    }
    if (popVerifySec) {
      popVerifySec.classList.toggle('hidden', isVerified);
    }
    if (directBtn && pendingVerificationLink && !isVerified) {
      directBtn.href = pendingVerificationLink;
      directBtn.classList.remove('hidden');
    }
  } else {
    headerBtn.textContent = 'Claim Booth Pass';
    headerBtn.className = 'btn-primary btn-auth';
    headerBtn.title = 'Claim Booth Pass to unlock the full 20-track catalog';
    closeAccountPopover();
  }
}

function updateAuthUI() {
  const guestBoothSection = document.getElementById('guestBoothSection');
  const memberWorkspace = document.getElementById('memberWorkspace');
  const tierStatus = document.getElementById('accessTierStatus');
  const deckModeLabel = document.getElementById('deckModeLabel');
  const ytWrap = document.getElementById('youtubeEmbedWrap');
  const turntableStage = document.getElementById('turntableStage');
  const deckSubMeta = document.getElementById('deckSubMeta');
  const durLabel = document.getElementById('durationTimeLabel');

  if (isLoggedIn()) {
    stopBoothAudio(false);
    if (guestBoothSection) guestBoothSection.classList.add('hidden');
    if (memberWorkspace) memberWorkspace.classList.remove('hidden');

    const verifiedTag = currentUser.emailVerified ? 'Verified Member' : 'Member · Email Pending';
    if (tierStatus) {
      tierStatus.className = 'tier-text member-active';
      tierStatus.textContent = `${verifiedTag} · Full-length booth & video access`;
    }
    if (deckModeLabel) {
      deckModeLabel.textContent = fullTrackSourceMode === 'youtube' ? 'Video Deck · Full Song' : 'Vinyl Deck · Full Song';
    }
    if (!activeTrackObject) {
      if (deckSubMeta) {
        deckSubMeta.textContent = 'Member mode ready — drop a needle for full-length playback.';
      }
      if (durLabel) {
        durLabel.textContent = '--:--';
      }
    }
    if (allTracks.length === 0) {
      const queryInput = document.getElementById('query');
      if (queryInput && queryInput.value.trim()) {
        search();
      } else {
        loadInitialCatalogMix(false);
      }
    }
    loadWeeklyRecommendations(false);
  } else {
    fullTrackSourceMode = 'studio';
    document.getElementById('srcBtnStudio')?.classList.add('active');
    document.getElementById('srcBtnYoutube')?.classList.remove('active');
    if (memberWorkspace) memberWorkspace.classList.add('hidden');
    if (guestBoothSection) guestBoothSection.classList.remove('hidden');

    if (ytWrap) {
      ytWrap.classList.add('studio-audio-hidden');
    }
    if (turntableStage) {
      turntableStage.classList.remove('hidden');
    }
    loadGuestBoothCuts();
    renderPocketCrate();
  }

  document.querySelectorAll('.track').forEach(card => {
    const isCardPlaying = card.classList.contains('is-playing') && isAnyAudioPlaying();
    const overlay = card.querySelector('.sleeve-play-overlay');
    const cue = card.querySelector('.sleeve-play-pill');
    if (overlay) overlay.textContent = isCardPlaying ? '⏸' : '▶';
    if (cue) cue.textContent = getSleeveCueText(isCardPlaying);
  });

  updateCrateCountUI();
  updateWelcomeBannerUI();
  updatePitchReadoutUI();
}

function isAnyAudioPlaying() {
  if (ytUsingFullEngine && ytIsPlaying) return true;
  if (activeAudio && !activeAudio.paused) return true;
  return false;
}

/* ---------- YouTube Full-Track Player ---------- */

function ensureYtPlayer() {
  if (ytPlayer) return;
  if (!window.YT || !window.YT.Player) return;
  try {
    ytPlayer = new window.YT.Player('ytPlayerMount', {
      width: '200',
      height: '200',
      playerVars: {
        autoplay: 1,
        controls: 1,
        rel: 0,
        modestbranding: 1,
        playsinline: 1,
      },
      events: {
        onReady: () => {
          ytPlayerReady = true;
          if (pendingYtVideoId) {
            const vid = pendingYtVideoId;
            pendingYtVideoId = '';
            ytPlayer.loadVideoById(vid);
            applySpeedToYtPlayer();
          }
        },
        onStateChange: handleYtStateChange,
        onError: handleYtError,
      },
    });
  } catch (_) {
    ytPlayerReady = false;
  }
}

window.onYouTubeIframeAPIReady = function () {
  ensureYtPlayer();
};

function handleYtStateChange(event) {
  if (!ytUsingFullEngine) return;
  const YTState = window.YT ? window.YT.PlayerState : {};

  if (event.data === YTState.PLAYING) {
    ytIsPlaying = true;
    applySpeedToYtPlayer();
    setTurntableSpinning(true);
    syncAllTrackCardsPlayingState(getTrackKey(activeTrackObject), true);

    const masterPlayBtn = document.getElementById('masterPlayBtn');
    if (masterPlayBtn) masterPlayBtn.textContent = '⏸ Pause';

    startYtProgressLoop();
    startVisualizer(null);
  } else if (event.data === YTState.PAUSED) {
    ytIsPlaying = false;
    setTurntableSpinning(false);
    syncAllTrackCardsPlayingState(getTrackKey(activeTrackObject), false);

    const masterPlayBtn = document.getElementById('masterPlayBtn');
    if (masterPlayBtn) masterPlayBtn.textContent = '▶ Play';
  } else if (event.data === YTState.ENDED) {
    ytIsPlaying = false;
    setTurntableSpinning(false);
    stopYtProgressLoop();
    syncAllTrackCardsPlayingState('', false);

    const autoPlay = document.getElementById('autoPlayToggle');
    const queueLen = activePlaybackQueue.length || currentRenderedList.length;
    if (autoPlay && autoPlay.checked && activeTrackIndex >= 0 && activeTrackIndex + 1 < queueLen) {
      playAdjacentTrack(1);
    } else {
      updateNowPlaying('', '');
    }
  }
}

function handleYtError() {
  if (!ytUsingFullEngine) return;
  ytUsingFullEngine = false;
  ytIsPlaying = false;
  setTurntableSpinning(false);
  stopYtProgressLoop();
  if (activeAudio && activeTrackObject) {
    const previewSrc = activeAudio.dataset.previewSrc || activeTrackObject.previewUrl || '';
    if (previewSrc) {
      activeAudio.src = previewSrc;
      activeAudio.play().catch(() => {});
    }
  }
}

function startYtProgressLoop() {
  stopYtProgressLoop();
  ytProgressTimer = setInterval(() => {
    if (!ytUsingFullEngine || !ytPlayer || typeof ytPlayer.getCurrentTime !== 'function') return;
    const cur = ytPlayer.getCurrentTime() || 0;
    const rawDur = typeof ytPlayer.getDuration === 'function' ? ytPlayer.getDuration() : 0;
    const dur =
      rawDur && rawDur > 0
        ? rawDur
        : activeTrackObject?.trackTimeMillis
          ? activeTrackObject.trackTimeMillis / 1000
          : 210;
    const curLabel = document.getElementById('currentTimeLabel');
    const durLabel = document.getElementById('durationTimeLabel');
    const slider = document.getElementById('seekSlider');

    if (curLabel) curLabel.textContent = formatSec(cur);
    if (durLabel) durLabel.textContent = formatSec(dur);
    if (!isDraggingTonearm && dur > 0) {
      const ratio = cur / dur;
      if (slider) slider.value = String(ratio * 100);
      updateTonearmProgress(ratio, true);
    }
    highlightSyncedLyricAtTime(cur);
  }, 250);
}

function stopYtProgressLoop() {
  if (ytProgressTimer) {
    clearInterval(ytProgressTimer);
    ytProgressTimer = null;
  }
}

function applySpeedToYtPlayer() {
  if (ytPlayer && ytPlayerReady && typeof ytPlayer.setPlaybackRate === 'function') {
    try {
      ytPlayer.setPlaybackRate(1.0);
    } catch (_) {}
  }
  updatePitchReadoutUI();
}

function stopYtEngine() {
  ytUsingFullEngine = false;
  ytIsPlaying = false;
  pendingYtVideoId = '';
  stopYtProgressLoop();
  setTurntableSpinning(false);
  if (ytPlayer && ytPlayerReady && typeof ytPlayer.pauseVideo === 'function') {
    try {
      ytPlayer.pauseVideo();
    } catch (_) {}
  }
}

/* ---------- Auth, Top Nav Gate, 3-Record Booth, Pocket Crate & Booth Scout ---------- */

async function verifyExistingSession() {
  if (!authToken) {
    updateAuthUI();
    return;
  }
  try {
    const user = await apiFetch('/auth/me', {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (user && user.email) {
      saveAuthState(authToken, user);
    } else {
      saveAuthState('', null);
    }
  } catch (_) {
    saveAuthState('', null);
  }
}

function signOutMember() {
  closeAccountPopover();
  if (fbAuth && fbModules && typeof fbModules.signOut === 'function') {
    fbModules.signOut(fbAuth).catch(() => {});
  }
  apiFetch('/auth/logout', {
    method: 'POST',
    headers: { Authorization: `Bearer ${authToken}` },
  }).catch(() => {});
  stopOtherAudio(null);
  stopYtEngine();
  saveAuthState('', null, '');
  updateNowPlaying('', '');
  showStudioToast('Signed out — returned to the Guest Sampling Booth.');
}

function handleBrandClick(event) {
  if (event) event.preventDefault();
  if (isLoggedIn()) {
    switchTab('discover');
  } else {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }
}

function handleNavClick(tabName, event) {
  if (event) event.preventDefault();
  if (isLoggedIn()) {
    switchTab(tabName);
    return;
  }

  if (tabName === 'crate') {
    const pocketEl = document.getElementById('pocketCrateBox');
    if (pocketEl) {
      pocketEl.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'center' });
    }
    showStudioToast(`Pocket Crate holds ${pocketCrate.length} of ${MAX_POCKET_CRATE} sampled picks.`);
    return;
  }

  const labelMap = {
    discover: 'the 20-track Catalog',
    weekly: 'Weekly Picks',
    lyrics: 'Lyrics Studio',
    quiz: 'Blind Quiz',
  };
  claimBoothPassFocus();
  showStudioToast(`Claim your Booth Pass to unlock ${labelMap[tabName] || 'this view'}.`);
}

function handleAuthHeaderClick() {
  if (isLoggedIn()) {
    toggleAccountPopover();
  } else {
    claimBoothPassFocus();
  }
}

function openAuthModal(mode = 'register') {
  switchAuthMode(mode);
  claimBoothPassFocus();
}

function closeAuthModal() {
  const card = document.getElementById('authStageCard');
  if (card) card.classList.remove('is-highlighted');
}

function claimBoothPassFocus() {
  const card = document.getElementById('authStageCard');
  const col = document.getElementById('guestAuthColumn');
  if (col) {
    col.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'nearest' });
  }
  if (card) {
    card.classList.add('is-highlighted');
    setTimeout(() => card.classList.remove('is-highlighted'), 1600);
  }
  const targetInput =
    authModalMode === 'register'
      ? document.getElementById('authName')
      : document.getElementById('authEmail');
  if (targetInput) {
    targetInput.focus({ preventScroll: true });
  }
}

function updateBoothPassPreview() {
  const nameVal = (document.getElementById('authName')?.value || '').trim();
  const emailVal = (document.getElementById('authEmail')?.value || '').trim();
  const emailLocal = emailVal.includes('@') ? emailVal.split('@')[0].trim() : emailVal;
  const displayHandle = nameVal || emailLocal || 'Guest Listener';

  const nameEl = document.getElementById('boothPassPreviewName');
  const tierEl = document.getElementById('boothPassPreviewTier');

  if (nameEl) {
    nameEl.textContent = displayHandle;
  }
  if (tierEl) {
    const pocketSuffix = pocketCrate.length > 0 ? ` · +${pocketCrate.length} Pocket` : '';
    tierEl.textContent =
      authModalMode === 'register'
        ? `Full-Song Pass${pocketSuffix}`
        : `Member Sign In${pocketSuffix}`;
  }
}

/* ---------- Expressive Booth Scout Mascot (Tracks Pointer + Covers Eyes on Password) ---------- */

function resetBoothScoutPupils() {
  const left = document.getElementById('scoutPupilLeft');
  const right = document.getElementById('scoutPupilRight');
  if (left) left.style.transform = 'translate(0px, 0px)';
  if (right) right.style.transform = 'translate(0px, 0px)';
}

function initBoothScoutReactions() {
  const scout = document.getElementById('boothScout');
  const passwordInput = document.getElementById('authPassword');
  if (!scout) return;

  if (passwordInput) {
    passwordInput.addEventListener('focus', () => {
      scout.classList.add('is-covering-eyes');
      resetBoothScoutPupils();
    });
    passwordInput.addEventListener('blur', () => {
      scout.classList.remove('is-covering-eyes');
    });
  }

  document.addEventListener('pointermove', e => {
    if (
      prefersReducedMotion() ||
      isLoggedIn() ||
      scout.classList.contains('is-covering-eyes')
    ) {
      return;
    }
    const rect = scout.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const nx = Math.max(-1, Math.min(1, (e.clientX - cx) / 260));
    const ny = Math.max(-1, Math.min(1, (e.clientY - cy) / 220));
    const px = (nx * 3.6).toFixed(2);
    const py = (ny * 2.5).toFixed(2);

    const left = document.getElementById('scoutPupilLeft');
    const right = document.getElementById('scoutPupilRight');
    if (left) left.style.transform = `translate(${px}px, ${py}px)`;
    if (right) right.style.transform = `translate(${px}px, ${py}px)`;
  });
}

/* ---------- Pocket Crate (Temporary 3-Pick Guest Carryover) ---------- */

function loadPocketCrateFromStorage() {
  try {
    const raw = localStorage.getItem(POCKET_CRATE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.slice(0, MAX_POCKET_CRATE) : [];
  } catch (_) {
    return [];
  }
}

function savePocketCrateToStorage() {
  try {
    localStorage.setItem(POCKET_CRATE_KEY, JSON.stringify(pocketCrate.slice(0, MAX_POCKET_CRATE)));
  } catch (_) {}
  updateCrateCountUI();
  updateBoothPassPreview();
}

function isTrackInPocketCrate(track) {
  if (!track) return false;
  const key = getTrackKey(track);
  return pocketCrate.some(item => getTrackKey(item) === key);
}

function togglePocketCrate(slotId) {
  const entry = boothMoodTracks.find(item => item.slot.id === slotId);
  const track = entry ? entry.track : null;
  if (!track) return;

  const key = getTrackKey(track);
  const existingIdx = pocketCrate.findIndex(item => getTrackKey(item) === key);

  if (existingIdx >= 0) {
    pocketCrate.splice(existingIdx, 1);
  } else {
    if (pocketCrate.length >= MAX_POCKET_CRATE) {
      showStudioToast('Pocket Crate holds 3 sampled cuts max — remove one or Claim Booth Pass.');
      return;
    }
    pocketCrate.push(track);
  }

  savePocketCrateToStorage();
  renderBoothMoodSleeves();
  renderPocketCrate();
}

function removePocketCrateItem(idx) {
  if (idx < 0 || idx >= pocketCrate.length) return;
  pocketCrate.splice(idx, 1);
  savePocketCrateToStorage();
  renderBoothMoodSleeves();
  renderPocketCrate();
}

function clearPocketCrate() {
  pocketCrate = [];
  savePocketCrateToStorage();
  renderBoothMoodSleeves();
  renderPocketCrate();
}

function carryPocketCrateToMemberAccount() {
  if (!pocketCrate.length) return 0;
  let carried = 0;
  const existingKeys = new Set(savedCrate.map(item => getTrackKey(item)));
  const toPrepend = [];
  pocketCrate.forEach(track => {
    const key = getTrackKey(track);
    if (key && !existingKeys.has(key)) {
      existingKeys.add(key);
      toPrepend.push(track);
      carried += 1;
    }
  });
  if (toPrepend.length > 0) {
    savedCrate = [...toPrepend, ...savedCrate];
    saveCrateToStorage();
  }
  pocketCrate = [];
  savePocketCrateToStorage();
  return carried;
}

function renderPocketCrate() {
  const countEl = document.getElementById('pocketCrateCount');
  const listEl = document.getElementById('pocketCrateList');
  const clearBtn = document.getElementById('clearPocketCrateBtn');
  if (!listEl) return;

  if (countEl) {
    countEl.textContent = `(${pocketCrate.length} / ${MAX_POCKET_CRATE})`;
  }
  if (clearBtn) {
    clearBtn.classList.toggle('hidden', pocketCrate.length === 0);
  }

  if (!pocketCrate.length) {
    listEl.innerHTML =
      '<div class="pocket-empty">No cuts pinned yet. Tap "+ Pocket Crate" on any mood sleeve above.</div>';
    return;
  }

  listEl.innerHTML = pocketCrate
    .map(
      (track, idx) => `
      <div class="pocket-item">
        ${
          track.artworkUrl100
            ? `<img src="${escapeHtml(track.artworkUrl100)}" alt="" referrerpolicy="no-referrer">`
            : '<div class="pocket-item-art"></div>'
        }
        <div class="pocket-item-info">
          <strong>${escapeHtml(track.trackName)}</strong>
          <span>${escapeHtml(track.artistName)}</span>
        </div>
        <button type="button" class="btn-ghost btn-sm" onclick="removePocketCrateItem(${idx})" aria-label="Remove ${escapeHtml(track.trackName)}">✕</button>
      </div>
    `
    )
    .join('');
}

/* ---------- 3-Record Guest Sampling Booth with 15s Needle-Lift Hook ---------- */

function updateBoothTurntableVisuals({ spinning = false, lifted = false, progressSec = 0, track = null, statusText = '' }) {
  const platter = document.getElementById('boothPlatter');
  const arm = document.getElementById('boothTonearm');
  const artBox = document.getElementById('boothCenterArt');
  const statusEl = document.getElementById('boothStatusLabel');
  const timerEl = document.getElementById('boothHookTimer');
  const titleEl = document.getElementById('boothNowSpinning');
  const metaEl = document.getElementById('boothNowMeta');
  const progressEl = document.getElementById('boothHookProgress');
  const scout = document.getElementById('boothScout');

  if (platter) platter.classList.toggle('is-spinning', Boolean(spinning));
  if (arm) {
    arm.classList.toggle('is-lifted', Boolean(lifted));
    if (lifted || !track) {
      arm.style.setProperty('--booth-arm-angle', '-28deg');
    } else {
      const ratio = Math.max(0, Math.min(1, progressSec / BOOTH_HOOK_LIMIT));
      const deg = 2 + ratio * 18;
      arm.style.setProperty('--booth-arm-angle', `${deg.toFixed(2)}deg`);
    }
  }
  if (scout) {
    scout.dataset.state = spinning ? 'playing' : 'idle';
  }
  if (artBox) {
    if (track?.artworkUrl100) {
      artBox.innerHTML = `<img src="${escapeHtml(track.artworkUrl100)}" alt="" referrerpolicy="no-referrer">`;
    } else {
      artBox.innerHTML = '<span class="mono-num">15s</span>';
    }
  }
  if (statusEl && statusText) {
    statusEl.textContent = statusText;
  }
  if (timerEl) {
    const clamped = Math.max(0, Math.min(BOOTH_HOOK_LIMIT, progressSec));
    timerEl.textContent = `${formatSec(clamped)} / 0:${BOOTH_HOOK_LIMIT}`;
  }
  if (progressEl) {
    const pct = Math.max(0, Math.min(100, (progressSec / BOOTH_HOOK_LIMIT) * 100));
    progressEl.style.width = `${pct.toFixed(1)}%`;
  }
  if (track) {
    if (titleEl) titleEl.textContent = `${track.trackName} — ${track.artistName}`;
    if (metaEl) {
      metaEl.textContent = lifted
        ? 'Needle lifted at 0:15 — Claim Booth Pass to hear the full song & unlock the catalog.'
        : `${track.collectionName || 'Single'} · 15-second vinyl sampling cut`;
    }
  }
}

function stopBoothAudio(keepLiftedState = false) {
  if (boothAudio && !boothAudio.paused) {
    boothAudio.pause();
  }
  if (!keepLiftedState) {
    boothActiveSlotId = '';
  }
  const activeEntry = boothMoodTracks.find(item => item.slot.id === boothActiveSlotId);
  updateBoothTurntableVisuals({
    spinning: false,
    lifted: keepLiftedState,
    progressSec: keepLiftedState ? BOOTH_HOOK_LIMIT : 0,
    track: activeEntry?.track || null,
    statusText: keepLiftedState ? 'Needle Lifted at 0:15 · Claim Pass' : 'Booth Idle · Select a Sleeve',
  });
}

function triggerBoothNeedleLift(slotId) {
  if (boothAudio && !boothAudio.paused) {
    boothAudio.pause();
  }
  boothLiftedSlots.add(slotId);
  const entry = boothMoodTracks.find(item => item.slot.id === slotId);
  updateBoothTurntableVisuals({
    spinning: false,
    lifted: true,
    progressSec: BOOTH_HOOK_LIMIT,
    track: entry?.track || null,
    statusText: 'Needle Lifted at 0:15 · Claim Booth Pass',
  });
  renderBoothMoodSleeves();
}

function shuffleBoothArray(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function loadPreviousBoothKeys() {
  try {
    const raw = localStorage.getItem(LAST_BOOTH_TRACKS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch (_) {
    return new Set();
  }
}

function savePreviousBoothKeys(keys) {
  try {
    localStorage.setItem(LAST_BOOTH_TRACKS_KEY, JSON.stringify([...keys]));
  } catch (_) {}
}

async function loadGuestBoothCuts(forceReshuffle = false) {
  const container = document.getElementById('boothMoodSleeves');
  if (!container) return;

  if (!forceReshuffle) {
    if (boothMoodTracks.length === GUEST_BOOTH_CARD_COUNT) {
      renderBoothMoodSleeves();
      return;
    }
    if (boothLoadPromise) {
      return boothLoadPromise;
    }
  } else {
    stopBoothAudio(false);
    boothLiftedSlots.clear();
    boothMoodTracks = [];
  }

  const shuffleBtn = document.getElementById('shuffleBoothBtn');
  if (shuffleBtn) shuffleBtn.disabled = true;
  container.innerHTML = '<div class="sampler-loading">Shuffling three fresh mood cuts...</div>';

  const runLoad = (async () => {
    try {
      const previousKeys = loadPreviousBoothKeys();
      const chosenSlots = shuffleBoothArray(GUEST_MOOD_SLOTS).slice(0, GUEST_BOOTH_CARD_COUNT);

      const candidatesPerSlot = await Promise.all(
        chosenSlots.map(async slot => {
          const queryOrder = shuffleBoothArray(slot.queries);
          for (const q of queryOrder.slice(0, 3)) {
            const list = await apiFetch(`/search?q=${encodeURIComponent(q)}`).catch(() => []);
            const playable = (Array.isArray(list) ? list : []).filter(t => t && t.previewUrl && t.trackName);
            if (playable.length) {
              return { slot, playable };
            }
          }
          return { slot, playable: [] };
        })
      );

      const usedKeys = new Set();
      const pickedEntries = [];
      for (const { slot, playable } of candidatesPerSlot) {
        if (!playable.length) continue;
        const freshPool = playable.filter(t => {
          const k = getTrackKey(t);
          return !usedKeys.has(k) && !previousKeys.has(k);
        });
        const fallbackPool = playable.filter(t => !usedKeys.has(getTrackKey(t)));
        const sourcePool = freshPool.length ? freshPool : fallbackPool.length ? fallbackPool : playable;
        const topSlice = sourcePool.slice(0, Math.min(8, sourcePool.length));
        const picked = topSlice[Math.floor(Math.random() * topSlice.length)];
        if (picked) {
          usedKeys.add(getTrackKey(picked));
          pickedEntries.push({ slot, track: picked });
        }
      }

      boothMoodTracks = pickedEntries;
      if (usedKeys.size) {
        savePreviousBoothKeys(usedKeys);
      }
      renderBoothMoodSleeves();
    } catch (_) {
      container.innerHTML = '<div class="sampler-loading">Unable to load booth cuts right now.</div>';
    } finally {
      boothLoadPromise = null;
      if (shuffleBtn) shuffleBtn.disabled = false;
    }
  })();

  boothLoadPromise = runLoad;
  return runLoad;
}

function renderBoothMoodSleeves() {
  const container = document.getElementById('boothMoodSleeves');
  if (!container) return;

  if (!boothMoodTracks.length) {
    container.innerHTML = '<div class="sampler-loading">No booth cuts loaded.</div>';
    return;
  }

  container.innerHTML = boothMoodTracks
    .map(({ slot, track }) => {
      const isPlaying =
        boothActiveSlotId === slot.id && boothAudio && !boothAudio.paused;
      const isLifted = boothLiftedSlots.has(slot.id) && !isPlaying;
      const inPocket = isTrackInPocketCrate(track);
      const art = track.artworkUrl600 || track.artworkUrl100 || '';
      const year = track.releaseDate ? track.releaseDate.slice(0, 4) : '';

      return `
        <article class="booth-sleeve-card ${isPlaying ? 'is-playing' : ''} ${isLifted ? 'is-lifted' : ''}">
          <div class="booth-mood-kicker">${escapeHtml(slot.mood)}</div>

          <div class="booth-sleeve-art-stage">
            <div class="booth-sleeve-vinyl" aria-hidden="true"></div>
            <button
              type="button"
              class="booth-sleeve-cover-btn"
              onclick="toggleBoothHook('${escapeHtml(slot.id)}')"
              aria-label="${isPlaying ? 'Pause' : 'Spin 15-second hook for'} ${escapeHtml(track.trackName)}"
            >
              ${
                art
                  ? `<img src="${escapeHtml(art)}" alt="${escapeHtml(track.trackName)} cover" referrerpolicy="no-referrer">`
                  : '<div class="sleeve-art-fallback"></div>'
              }
              <span class="booth-cover-overlay">
                <span>${isPlaying ? '⏸ Pause Hook' : '▶ Spin 15s Hook'}</span>
              </span>
            </button>

            ${
              isLifted
                ? `
                  <div class="booth-lifted-overlay">
                    <strong>Needle Lifted</strong>
                    <span>Sample ended at 0:15. Claim your Booth Pass to spin the full track.</span>
                    <div class="booth-lifted-actions">
                      <button type="button" class="btn-primary btn-sm" onclick="claimBoothPassFocus()">Claim Booth Pass</button>
                      <button type="button" class="btn-ghost btn-sm" onclick="toggleBoothHook('${escapeHtml(slot.id)}', true)">Replay 15s</button>
                    </div>
                  </div>
                `
                : ''
            }
          </div>

          <div class="booth-sleeve-meta">
            <h3>${escapeHtml(track.trackName)}</h3>
            <p>${escapeHtml([track.artistName, year].filter(Boolean).join(' · '))}</p>
          </div>

          <div class="booth-sleeve-actions">
            <button type="button" class="btn-secondary btn-sm" onclick="toggleBoothHook('${escapeHtml(slot.id)}', ${isLifted ? 'true' : 'false'})">
              ${isPlaying ? '⏸ Pause' : isLifted ? '↻ Replay 15s' : '▶ Spin 15s'}
            </button>
            <button
              type="button"
              class="btn-ghost btn-sm sampler-pin-btn ${inPocket ? 'is-pinned' : ''}"
              onclick="togglePocketCrate('${escapeHtml(slot.id)}')"
            >
              ${inPocket ? 'In Pocket Crate ✓' : '+ Pocket Crate'}
            </button>
          </div>
        </article>
      `;
    })
    .join('');
}

function toggleBoothHook(slotId, forceReplay = false) {
  const entry = boothMoodTracks.find(item => item.slot.id === slotId);
  if (!entry || !entry.track?.previewUrl) return;

  if (!boothAudio) {
    boothAudio = new Audio();
    boothAudio.crossOrigin = 'anonymous';
    boothAudio.addEventListener('timeupdate', () => {
      if (!boothAudio || !boothActiveSlotId) return;
      const t = boothAudio.currentTime || 0;
      const activeEntry = boothMoodTracks.find(item => item.slot.id === boothActiveSlotId);
      updateBoothTurntableVisuals({
        spinning: !boothAudio.paused,
        lifted: false,
        progressSec: t,
        track: activeEntry?.track || null,
        statusText: `Spinning 15s Hook · ${activeEntry?.slot.mood || ''}`,
      });

      if (t >= BOOTH_HOOK_LIMIT - 0.55 && !boothFadeOutStarted) {
        boothFadeOutStarted = true;
      }
      if (boothFadeOutStarted && t < BOOTH_HOOK_LIMIT) {
        const rem = Math.max(0.02, (BOOTH_HOOK_LIMIT - t) / 0.55);
        boothAudio.volume = Math.max(0.02, Math.min(0.9, rem * 0.9));
      }
      if (t >= BOOTH_HOOK_LIMIT) {
        triggerBoothNeedleLift(boothActiveSlotId);
      }
    });
    boothAudio.addEventListener('ended', () => {
      if (boothActiveSlotId) {
        triggerBoothNeedleLift(boothActiveSlotId);
      }
    });
  }

  if (boothActiveSlotId === slotId && !boothAudio.paused && !forceReplay) {
    boothAudio.pause();
    updateBoothTurntableVisuals({
      spinning: false,
      lifted: false,
      progressSec: boothAudio.currentTime || 0,
      track: entry.track,
      statusText: 'Hook Paused · Resume or Claim Pass',
    });
    renderBoothMoodSleeves();
    return;
  }

  boothLiftedSlots.delete(slotId);
  boothFadeOutStarted = false;
  boothActiveSlotId = slotId;
  boothAudio.src = entry.track.previewUrl;
  boothAudio.currentTime = 0;
  boothAudio.volume = 0.88;
  boothAudio.play().catch(() => {});

  updateBoothTurntableVisuals({
    spinning: true,
    lifted: false,
    progressSec: 0,
    track: entry.track,
    statusText: `Spinning 15s Hook · ${entry.slot.mood}`,
  });
  renderBoothMoodSleeves();
}

function stopSamplerAudio() {
  stopBoothAudio(false);
}

function switchAuthMode(mode) {
  authModalMode = mode;
  const title = document.getElementById('authModalTitle');
  const sub = document.getElementById('authModalSub');
  const nameGroup = document.getElementById('nameFieldGroup');
  const nameInput = document.getElementById('authName');
  const submitBtn = document.getElementById('authSubmitBtn');
  const regTab = document.getElementById('tabRegisterBtn');
  const loginTab = document.getElementById('tabLoginBtn');
  const errBox = document.getElementById('authErrorMsg');
  const okBox = document.getElementById('authSuccessMsg');

  if (errBox) errBox.classList.add('hidden');
  if (okBox) okBox.classList.add('hidden');
  if (regTab) regTab.classList.toggle('active', mode === 'register');
  if (loginTab) loginTab.classList.toggle('active', mode === 'login');

  if (mode === 'register') {
    if (title) title.textContent = 'Claim Booth Pass';
    if (sub) {
      sub.textContent =
        'Unlock all 20-track searches, full songs, official video, Weekly Picks, and Lyrics Studio.';
    }
    if (nameGroup) nameGroup.classList.remove('hidden');
    if (nameInput) nameInput.required = true;
    if (submitBtn) submitBtn.textContent = 'Claim Booth Pass & Unlock Catalog';
  } else {
    if (title) title.textContent = 'Sign In';
    if (sub) {
      sub.textContent =
        'Sign in with Firebase Authentication or your registered email to unlock your crate.';
    }
    if (nameGroup) nameGroup.classList.add('hidden');
    if (nameInput) nameInput.required = false;
    if (submitBtn) submitBtn.textContent = 'Sign In & Unlock Catalog';
  }
  updateBoothPassPreview();
}

async function signInWithGoogleFirebase() {
  const errBox = document.getElementById('authErrorMsg');
  const okBox = document.getElementById('authSuccessMsg');
  const googleBtn = document.getElementById('googleAuthBtn');
  if (errBox) errBox.classList.add('hidden');
  if (okBox) okBox.classList.add('hidden');
  if (googleBtn) googleBtn.disabled = true;

  try {
    const fb = await initFirebaseClient();
    if (!fb || !fb.fbAuth || !fb.fbModules) {
      throw new Error('Firebase Authentication is still initializing. Please try again.');
    }

    const provider = new fb.fbModules.GoogleAuthProvider();
    const cred = await fb.fbModules.signInWithPopup(fb.fbAuth, provider);
    const fbUser = cred.user;
    const email = (fbUser.email || '').trim().toLowerCase();
    const name = (fbUser.displayName || email.split('@')[0] || 'Member').trim().slice(0, 80);

    await syncVerifiedUserToFirestore(fbUser, name);

    const syncRes = await apiFetch('/auth/firebase-sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        uid: fbUser.uid,
        name,
        email,
        emailVerified: Boolean(fbUser.emailVerified),
      }),
    });

    if (syncRes && syncRes.token && syncRes.user) {
      const carriedCount = saveAuthState(syncRes.token, syncRes.user, syncRes.verificationLink || '');
      closeAuthModal();
      const carriedNote =
        carriedCount > 0
          ? ` Loaded ${carriedCount} Pocket Crate pick${carriedCount === 1 ? '' : 's'} into your Saved Crate.`
          : '';
      showVerificationBanner({
        verified: true,
        message: `Signed in with Google (${email})! Full-length songs are unlocked.${carriedNote}`,
      });
      if (activeAudio && activeTrackObject) {
        const card = activeAudio.closest('.track');
        playSpecificAudio(activeAudio, activeButton, card, activeTrackObject, activeTrackIndex);
      }
    }
  } catch (err) {
    if (errBox) {
      errBox.textContent = err.message || 'Google Sign-In was cancelled or failed.';
      errBox.classList.remove('hidden');
    }
  } finally {
    if (googleBtn) googleBtn.disabled = false;
  }
}

async function submitAuthForm(event) {
  event.preventDefault();
  const rawName = (document.getElementById('authName')?.value || '').trim();
  const email = (document.getElementById('authEmail')?.value || '').trim().toLowerCase();
  const password = document.getElementById('authPassword')?.value || '';
  const errBox = document.getElementById('authErrorMsg');
  const okBox = document.getElementById('authSuccessMsg');
  const submitBtn = document.getElementById('authSubmitBtn');

  if (errBox) errBox.classList.add('hidden');
  if (okBox) okBox.classList.add('hidden');

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email) || email.length > 254) {
    if (errBox) {
      errBox.textContent = 'Please enter a valid real email address.';
      errBox.classList.remove('hidden');
    }
    return;
  }

  const name = (rawName || email.split('@')[0] || 'Member').slice(0, 80);
  if (submitBtn) submitBtn.disabled = true;

  try {
    const fb = await initFirebaseClient();
    let firebaseEmailSent = false;
    let fbUid = '';
    let fbVerified = false;

    if (fb && fb.fbAuth && fb.fbModules) {
      try {
        if (authModalMode === 'register') {
          const userCred = await fb.fbModules.createUserWithEmailAndPassword(fb.fbAuth, email, password);
          fbUid = userCred.user.uid;
          if (name && typeof fb.fbModules.updateProfile === 'function') {
            await fb.fbModules.updateProfile(userCred.user, { displayName: name });
          }
          const actionCodeSettings = {
            url: `${window.location.origin}/?firebaseVerified=1&email=${encodeURIComponent(email)}`,
            handleCodeInApp: false,
          };
          await fb.fbModules.sendEmailVerification(userCred.user, actionCodeSettings);
          firebaseEmailSent = true;
          fbVerified = Boolean(userCred.user.emailVerified);
        } else {
          const userCred = await fb.fbModules.signInWithEmailAndPassword(fb.fbAuth, email, password);
          fbUid = userCred.user.uid;
          fbVerified = Boolean(userCred.user.emailVerified);
          if (fbVerified) {
            await syncVerifiedUserToFirestore(userCred.user, name);
          }
        }
      } catch (fbErr) {
        const code = String(fbErr?.code || '');
        if (
          code === 'auth/email-already-in-use' ||
          code === 'auth/wrong-password' ||
          code === 'auth/invalid-credential' ||
          code === 'auth/invalid-email' ||
          code === 'auth/weak-password'
        ) {
          throw new Error(fbErr.message || 'Firebase Authentication rejected those credentials.');
        }
      }
    }

    let res = null;
    if (fbUid) {
      res = await apiFetch('/auth/firebase-sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          uid: fbUid,
          name,
          email,
          emailVerified: fbVerified,
        }),
      });
    } else {
      const endpoint = authModalMode === 'register' ? '/auth/register' : '/auth/login';
      const payload = authModalMode === 'register' ? { name, email, password } : { email, password };
      res = await apiFetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
    }

    if (res && res.token && res.user) {
      const verifyLink = res.verificationLink || '';
      const carriedCount = saveAuthState(res.token, res.user, verifyLink);
      closeAuthModal();
      document.getElementById('authForm')?.reset();

      const carriedNote =
        carriedCount > 0
          ? ` Loaded ${carriedCount} Pocket Crate pick${carriedCount === 1 ? '' : 's'} into your Saved Crate.`
          : '';

      if (res.user.emailVerified) {
        showVerificationBanner({
          verified: true,
          message: `Welcome back, ${res.user.name}! Your email (${res.user.email}) is verified.${carriedNote}`,
        });
      } else {
        const linkNote = firebaseEmailSent
          ? `Account created for ${res.user.email}! Firebase sent an acknowledgment link to your email — or click "Acknowledge & Verify Account Link ✓" inside your account menu.${carriedNote}`
          : `Account created for ${res.user.email}! Click "Acknowledge & Verify Account Link ✓" inside your account menu to verify.${carriedNote}`;
        showVerificationBanner({
          verified: false,
          message: linkNote,
          verifyLink,
        });
      }

      if (activeAudio && activeTrackObject) {
        const card = activeAudio.closest('.track');
        playSpecificAudio(activeAudio, activeButton, card, activeTrackObject, activeTrackIndex);
      }
    }
  } catch (err) {
    if (errBox) {
      errBox.textContent = err.message || 'Authentication failed. Please check your details.';
      errBox.classList.remove('hidden');
    }
  } finally {
    if (submitBtn) submitBtn.disabled = false;
  }
}

async function acknowledgeVerificationLink(event) {
  if (event) event.preventDefault();
  const link = pendingVerificationLink || '';
  let verifyToken = '';
  let email = currentUser?.email || '';

  if (link.includes('?')) {
    const params = new URLSearchParams(link.split('?')[1]);
    verifyToken = params.get('verifyToken') || '';
    email = params.get('email') || email;
  }

  if (!email) return;

  try {
    const res = await apiFetch(
      `/auth/verify?verifyToken=${encodeURIComponent(verifyToken)}&email=${encodeURIComponent(email)}`
    );
    if (res && res.token && res.user) {
      saveAuthState(res.token, res.user, '');
      showVerificationBanner({
        verified: true,
        message: `Account successfully acknowledged! ${res.user.email} is now verified and active.`,
      });
    }
  } catch (err) {
    showVerificationBanner({
      verified: false,
      message: `Could not verify link: ${err.message}`,
      verifyLink: pendingVerificationLink,
    });
  }
}

async function resendFirebaseVerificationEmail() {
  const resendBtn = document.getElementById('resendVerifyEmailBtn');
  if (resendBtn) resendBtn.disabled = true;
  try {
    await initFirebaseClient();
    if (fbAuth?.currentUser && fbModules?.sendEmailVerification) {
      await fbModules.sendEmailVerification(fbAuth.currentUser, {
        url: `${window.location.origin}/?firebaseVerified=1&email=${encodeURIComponent(fbAuth.currentUser.email || '')}`,
        handleCodeInApp: false,
      });
      showVerificationBanner({
        verified: false,
        message: `Verification link resent to ${fbAuth.currentUser.email}! Check your inbox or click "Acknowledge & Verify Account Link ✓".`,
        verifyLink: pendingVerificationLink,
      });
    } else {
      showVerificationBanner({
        verified: false,
        message: `Your instant verification link is ready — click "Acknowledge & Verify Account Link ✓" to confirm ${currentUser?.email || 'your account'}.`,
        verifyLink: pendingVerificationLink,
      });
    }
  } catch (_) {
    showVerificationBanner({
      verified: false,
      message: `Click "Acknowledge & Verify Account Link ✓" to confirm ${currentUser?.email || 'your account'} right away.`,
      verifyLink: pendingVerificationLink,
    });
  } finally {
    if (resendBtn) resendBtn.disabled = false;
  }
}

async function refreshEmailVerificationStatus() {
  try {
    await initFirebaseClient();
    if (fbAuth?.currentUser && typeof fbAuth.currentUser.reload === 'function') {
      await fbAuth.currentUser.reload();
      if (fbAuth.currentUser.emailVerified) {
        await syncVerifiedUserToFirestore(fbAuth.currentUser, currentUser?.name || '');
        const syncRes = await apiFetch('/auth/firebase-sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            uid: fbAuth.currentUser.uid,
            name: currentUser?.name || fbAuth.currentUser.displayName || '',
            email: fbAuth.currentUser.email,
            emailVerified: true,
          }),
        });
        if (syncRes && syncRes.token && syncRes.user) {
          saveAuthState(syncRes.token, syncRes.user, '');
        }
        showVerificationBanner({
          verified: true,
          message: `Firebase confirmed your email verification link for ${fbAuth.currentUser.email}!`,
        });
        return;
      }
    }
    await acknowledgeVerificationLink();
  } catch (_) {
    await acknowledgeVerificationLink();
  }
}

async function checkUrlVerificationLink() {
  const params = new URLSearchParams(window.location.search);
  const verifyToken = params.get('verifyToken') || '';
  const email = params.get('email') || currentUser?.email || '';
  const firebaseVerified = params.get('firebaseVerified') || '';

  if ((verifyToken || firebaseVerified) && email) {
    try {
      const res = await apiFetch(
        `/auth/verify?verifyToken=${encodeURIComponent(verifyToken)}&email=${encodeURIComponent(email)}`
      );
      if (res && res.token && res.user) {
        saveAuthState(res.token, res.user, '');
        showVerificationBanner({
          verified: true,
          message: `Email link acknowledged! Your account (${res.user.email}) is verified and full-length songs are unlocked.`,
        });
      }
      const cleanUrl = window.location.pathname + window.location.hash;
      window.history.replaceState({}, document.title, cleanUrl);
    } catch (_) {}
  }
}

/* ---------- Crate & Recently Played Storage ---------- */

function loadCrateFromStorage() {
  try {
    const raw = localStorage.getItem(CRATE_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (_) {
    return [];
  }
}

function saveCrateToStorage() {
  try {
    localStorage.setItem(CRATE_STORAGE_KEY, JSON.stringify(savedCrate));
  } catch (_) {}
  updateCrateCountUI();
}

function updateCrateCountUI() {
  const badge = document.getElementById('crateNavCount');
  if (badge) {
    badge.textContent = String(isLoggedIn() ? savedCrate.length : pocketCrate.length);
  }
  updateWelcomeBannerUI();
}

function loadRecentlyPlayedFromSession() {
  try {
    const raw = sessionStorage.getItem(RECENT_SESSION_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.slice(0, MAX_RECENT_SONGS) : [];
  } catch (_) {
    return [];
  }
}

function saveRecentlyPlayedToSession() {
  try {
    sessionStorage.setItem(RECENT_SESSION_KEY, JSON.stringify(recentlyPlayed));
  } catch (_) {}
}

function getTrackKey(track) {
  if (!track) return '';
  return String(track.trackId || `${track.trackName || ''}::${track.artistName || ''}`);
}

function recordRecentlyPlayed(track) {
  if (!track || !track.trackName) return;
  const key = getTrackKey(track);

  recordActivitySignal({
    artist: track.artistName,
    genre: track.primaryGenreName,
  });

  recentlyPlayed = recentlyPlayed.filter(item => getTrackKey(item) !== key);
  recentlyPlayed.unshift({
    ...track,
    playedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  });

  if (recentlyPlayed.length > MAX_RECENT_SONGS) {
    recentlyPlayed = recentlyPlayed.slice(0, MAX_RECENT_SONGS);
  }

  saveRecentlyPlayedToSession();
  renderRecentlyPlayed();
  updateWelcomeBannerUI();
}

function clearRecentlyPlayed() {
  recentlyPlayed = [];
  saveRecentlyPlayedToSession();
  renderRecentlyPlayed();
  updateWelcomeBannerUI();
}

function toggleSessionLog(forceState) {
  sessionLogExpanded = typeof forceState === 'boolean' ? forceState : !sessionLogExpanded;
  renderRecentlyPlayed();
}

function renderRecentlyPlayed() {
  const panel = document.getElementById('recently-played-panel');
  const listEl = document.getElementById('recentlyPlayedList');
  const subTextEl = document.getElementById('recentSubText');
  const clearBtn = document.getElementById('clearRecentBtn');
  const accordionBtn = document.getElementById('recentAccordionBtn');
  if (!listEl) return;

  const isEmpty = recentlyPlayed.length === 0;
  const shouldShowList = sessionLogExpanded && !isEmpty;

  if (panel) {
    panel.classList.toggle('is-collapsed', !shouldShowList);
  }
  if (accordionBtn) {
    accordionBtn.setAttribute('aria-expanded', shouldShowList ? 'true' : 'false');
  }
  listEl.classList.toggle('hidden', !shouldShowList);

  if (subTextEl) {
    subTextEl.innerHTML = isEmpty
      ? 'No tracks played yet'
      : `<span id="recentCountLabel" class="mono-num">${recentlyPlayed.length}/${MAX_RECENT_SONGS}</span> tracks played`;
  }
  if (clearBtn) {
    clearBtn.classList.toggle('hidden', isEmpty || !sessionLogExpanded);
  }

  if (isEmpty) {
    listEl.innerHTML = '';
    return;
  }

  const activeKey = getTrackKey(activeTrackObject);

  listEl.innerHTML = recentlyPlayed
    .map((track, idx) => {
      const isCurrent = activeKey && getTrackKey(track) === activeKey;
      const num = idx + 1 < 10 ? `0${idx + 1}` : `${idx + 1}`;
      const thumb = track.artworkUrl100
        ? `<img src="${escapeHtml(track.artworkUrl100)}" alt="${escapeHtml(track.trackName)} cover" class="recent-thumb" loading="lazy" referrerpolicy="no-referrer">`
        : '<div class="recent-thumb"></div>';
      const duration = formatDuration(track.trackTimeMillis);
      const subParts = [track.artistName, duration].filter(Boolean).join(' · ');

      return `
        <button type="button" class="recent-item ${isCurrent ? 'is-active' : ''}" onclick="playFromRecentlyPlayed(${idx})" title="Replay ${escapeHtml(track.trackName)}">
          <span class="recent-index mono-num">${num}</span>
          ${thumb}
          <span class="recent-info">
            <span class="recent-title">${escapeHtml(track.trackName)}</span>
            <span class="recent-meta">${escapeHtml(subParts)}</span>
          </span>
          <span class="recent-time mono-num">${escapeHtml(track.playedAt || '')}</span>
        </button>
      `;
    })
    .join('');
}

function playFromRecentlyPlayed(recentIndex) {
  const track = recentlyPlayed[recentIndex];
  if (!track) return;

  const targetKey = getTrackKey(track);
  const existingIdx = currentRenderedList.findIndex(item => getTrackKey(item) === targetKey);
  if (existingIdx >= 0) {
    const audios = document.querySelectorAll('#results .preview-audio');
    const targetAudio = audios[existingIdx];
    if (targetAudio) {
      const card = targetAudio.closest('.track');
      const btn = card ? card.querySelector('.play-btn') : null;
      playSpecificAudio(targetAudio, btn, card, currentRenderedList[existingIdx], existingIdx, currentRenderedList);
      return;
    }
  }

  if (!standaloneRecentAudio) {
    standaloneRecentAudio = new Audio();
    standaloneRecentAudio.crossOrigin = 'anonymous';
    standaloneRecentAudio.addEventListener('timeupdate', () => {
      if (activeAudio === standaloneRecentAudio && !ytUsingFullEngine) {
        const curLabel = document.getElementById('currentTimeLabel');
        const durLabel = document.getElementById('durationTimeLabel');
        const slider = document.getElementById('seekSlider');
        const dur = standaloneRecentAudio.duration || 30;
        if (curLabel) curLabel.textContent = formatSec(standaloneRecentAudio.currentTime);
        if (durLabel) durLabel.textContent = formatSec(dur);
        if (!isDraggingTonearm && dur > 0) {
          const ratio = standaloneRecentAudio.currentTime / dur;
          if (slider) slider.value = String(ratio * 100);
          updateTonearmProgress(ratio, true);
        }
        applyPreviewEndFadeOut(standaloneRecentAudio);
        highlightSyncedLyricAtTime(standaloneRecentAudio.currentTime);
      }
    });
    standaloneRecentAudio.addEventListener('play', () => {
      if (activeTrackObject && !ytUsingFullEngine) {
        setTurntableSpinning(true);
        const isFromStart = standaloneRecentAudio.currentTime < 0.5;
        startGracefulFadeIn(standaloneRecentAudio, isFromStart ? 2000 : 650, isFromStart ? 0.01 : 0.15);
        updateNowPlaying(
          activeTrackObject.trackName,
          activeTrackObject.artistName,
          activeTrackObject,
          -1,
          false
        );
        recordRecentlyPlayed(activeTrackObject);
        fetchAndRenderLyrics(activeTrackObject.trackName, activeTrackObject.artistName);
        startVisualizer(standaloneRecentAudio);
      }
    });
    standaloneRecentAudio.addEventListener('pause', () => {
      if (activeAudio === standaloneRecentAudio && !ytUsingFullEngine) {
        setTurntableSpinning(false);
        const masterPlayBtn = document.getElementById('masterPlayBtn');
        if (masterPlayBtn) masterPlayBtn.textContent = '▶ Play';
      }
    });
    standaloneRecentAudio.addEventListener('ended', () => {
      if (!ytUsingFullEngine) {
        setTurntableSpinning(false);
        updateNowPlaying('', '');
      }
    });
  }

  standaloneRecentAudio.dataset.previewSrc = track.previewUrl || '';
  standaloneRecentAudio.src = track.previewUrl || '';
  standaloneRecentAudio.dataset.loadedSrc = track.previewUrl || '';
  playSpecificAudio(standaloneRecentAudio, null, null, track, recentIndex, recentlyPlayed);
}

/* ---------- Track Helpers & Crate Toggling ---------- */

function isTrackInCrate(track) {
  if (!track) return false;
  const key = track.trackId || `${track.trackName}::${track.artistName}`;
  return savedCrate.some(item => (item.trackId || `${item.trackName}::${item.artistName}`) === key);
}

function findTrackByContainerAndIndex(containerId, index) {
  if (containerId === 'weeklyForYouResults') return weeklyForYouTracks[index];
  if (containerId === 'weeklyHitsResults') return weeklyHitsTracks[index];
  if (containerId === 'crateResults') return savedCrate[index];
  return currentRenderedList[index];
}

function toggleTrackInCrate(index, containerId = 'results') {
  const track = findTrackByContainerAndIndex(containerId, index);
  if (!track) return;

  const key = track.trackId || `${track.trackName}::${track.artistName}`;
  const existingIdx = savedCrate.findIndex(
    item => (item.trackId || `${item.trackName}::${item.artistName}`) === key
  );

  if (existingIdx >= 0) {
    savedCrate.splice(existingIdx, 1);
    if (selectedCrateIndex >= savedCrate.length) {
      selectedCrateIndex = Math.max(0, savedCrate.length - 1);
    }
  } else {
    savedCrate.unshift(track);
    selectedCrateIndex = 0;
    recordActivitySignal({
      artist: track.artistName,
      genre: track.primaryGenreName,
    });
  }
  saveCrateToStorage();

  if (!document.getElementById('view-discover').classList.contains('hidden')) {
    filterResults();
  }
  if (!document.getElementById('view-weekly').classList.contains('hidden')) {
    renderTracks(weeklyForYouTracks, 'weeklyForYouResults');
    renderTracks(weeklyHitsTracks, 'weeklyHitsResults');
  }
  if (!document.getElementById('view-crate').classList.contains('hidden')) {
    renderCrateView();
  }
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function apiFetch(pathAndQuery, options = {}) {
  const endpoints = [pathAndQuery, `http://localhost:8080${pathAndQuery}`];
  let lastError = null;

  for (const url of endpoints) {
    try {
      const res = await fetch(url, options);
      if (res.ok) {
        return await res.json();
      }
      const errText = await res.text();
      lastError = new Error(errText || `Request failed (${res.status})`);
      if (res.status >= 400 && res.status < 500) {
        throw lastError;
      }
    } catch (err) {
      lastError = err;
      if (err.message && !err.message.includes('Failed to fetch') && !err.message.includes('NetworkError')) {
        throw err;
      }
    }
  }
  throw lastError || new Error('Unable to reach the music server.');
}

function stopOtherAudio(currentAudio) {
  cancelStudioFade();
  if (activeAudio && activeAudio !== currentAudio) {
    activeAudio.pause();
    activeAudio.currentTime = 0;
    setAudioGainValue(activeAudio, 1);
    if (activeButton) {
      const overlay = activeButton.querySelector('.sleeve-play-overlay');
      if (overlay) overlay.textContent = '▶';
      const oldCard = activeButton.closest('.track');
      if (oldCard) {
        oldCard.classList.remove('is-playing');
        const pill = oldCard.querySelector('.sleeve-play-pill');
        if (pill) pill.textContent = getSleeveCueText(false);
      }
    }
  }
  if (quizState.audio && quizState.audio !== currentAudio) {
    quizState.audio.pause();
  }
  activeAudio = currentAudio;
}

function updateNowPlaying(title, artist, trackObj, indexInList, isFullSong = false) {
  const nowPlaying = document.getElementById('nowPlaying');
  const subMeta = document.getElementById('deckSubMeta');
  const artworkWrap = document.getElementById('deckArtworkWrap');
  const queuePos = document.getElementById('deckQueuePos');
  const masterPlayBtn = document.getElementById('masterPlayBtn');
  const curLabel = document.getElementById('currentTimeLabel');
  const durLabel = document.getElementById('durationTimeLabel');
  const slider = document.getElementById('seekSlider');

  if (title && artist) {
    const modeTag = isFullSong
      ? 'Full Track'
      : isLoggedIn()
        ? '30s Preview Fallback'
        : '30s Preview';
    nowPlaying.textContent = `${title} — ${artist}`;
    const album = trackObj && trackObj.collectionName ? trackObj.collectionName : 'Single';
    const year = trackObj && trackObj.releaseDate ? trackObj.releaseDate.slice(0, 4) : '';
    subMeta.textContent = [modeTag, album, trackObj?.primaryGenreName, year].filter(Boolean).join(' · ');

    const artUrl = (trackObj && (trackObj.artworkUrl600 || trackObj.artworkUrl100)) || '';
    if (artUrl) {
      artworkWrap.innerHTML = `<img src="${escapeHtml(artUrl)}" alt="${escapeHtml(title)} cover" referrerpolicy="no-referrer">`;
    } else {
      artworkWrap.innerHTML = `
        <svg viewBox="0 0 24 24" width="28" height="28" stroke="currentColor" stroke-width="1.6" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="9"></circle>
          <circle cx="12" cy="12" r="2.5"></circle>
        </svg>`;
    }

    applyDeckColorFromTrack(trackObj);
    updateTonearmProgress(0, true);

    if (durLabel) {
      if (isFullSong && trackObj?.trackTimeMillis) {
        durLabel.textContent = formatSec(trackObj.trackTimeMillis / 1000);
      } else if (!isFullSong) {
        durLabel.textContent = '0:30';
      }
    }

    if (typeof indexInList === 'number' && indexInList >= 0 && currentRenderedList.length > 0) {
      queuePos.textContent = `Track ${indexInList + 1} / ${currentRenderedList.length}`;
    } else {
      queuePos.textContent = isFullSong ? 'Full Track' : '30s Preview';
    }
    if (masterPlayBtn) {
      masterPlayBtn.textContent = '⏸ Pause';
    }
  } else {
    activeTrackObject = null;
    setTurntableSpinning(false);
    updateTonearmProgress(0, false);
    applyDeckColorFromTrack(null);
    drawIdleVisualizer();

    nowPlaying.textContent = 'Turntable idle — select a sleeve to spin.';
    subMeta.textContent = isLoggedIn()
      ? 'Member mode ready — drop a needle for full-length playback.'
      : 'Guests hear 30s previews. Join the club for full songs.';
    queuePos.textContent = 'Idle';
    artworkWrap.innerHTML = `
      <svg viewBox="0 0 24 24" width="28" height="28" stroke="currentColor" stroke-width="1.6" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="9"></circle>
        <circle cx="12" cy="12" r="2.5"></circle>
      </svg>`;
    if (curLabel) curLabel.textContent = '0:00';
    if (durLabel) durLabel.textContent = isLoggedIn() ? '--:--' : '0:30';
    if (slider) slider.value = '0';
    if (masterPlayBtn) {
      masterPlayBtn.textContent = '▶ Play';
    }
  }
}

function formatDuration(ms) {
  if (!ms || typeof ms !== 'number' || ms <= 0) return '';
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
}

function formatSec(sec) {
  if (!sec || isNaN(sec) || sec < 0) return '0:00';
  const s = Math.floor(sec);
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem < 10 ? '0' : ''}${rem}`;
}

function prefetchFullTrack(trackObj) {
  if (!isLoggedIn() || !trackObj || !trackObj.trackName) return Promise.resolve(null);
  const key = getTrackKey(trackObj);
  if (fullTrackClientCache.has(key)) {
    return Promise.resolve(fullTrackClientCache.get(key));
  }
  const previewSrc = trackObj.previewUrl || '';
  const promise = apiFetch(
    `/fulltrack?track=${encodeURIComponent(trackObj.trackName)}&artist=${encodeURIComponent(trackObj.artistName || '')}&preview=${encodeURIComponent(previewSrc)}`,
    { headers: { Authorization: `Bearer ${authToken}` } }
  )
    .then(data => {
      if (data && data.youtubeId) {
        fullTrackClientCache.set(key, data);
      }
      return data;
    })
    .catch(() => null);

  fullTrackClientCache.set(key, promise);
  return promise;
}

function prefetchTopTracks(tracks) {
  if (!isLoggedIn() || !Array.isArray(tracks)) return;
  tracks.slice(0, 6).forEach(t => prefetchFullTrack(t));
}

function setTrackDensity(mode) {
  trackDensityMode = mode === 'compact' ? 'compact' : 'grid';
  document.getElementById('densityGridBtn')?.classList.toggle('active', trackDensityMode === 'grid');
  document.getElementById('densityCompactBtn')?.classList.toggle('active', trackDensityMode === 'compact');

  ['results', 'weeklyForYouResults', 'weeklyHitsResults', 'crateResults'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.classList.toggle('grid-density', trackDensityMode === 'grid');
      el.classList.toggle('compact-density', trackDensityMode === 'compact');
    }
  });
}

function toggleSplitLyricsPane(forceState) {
  splitLyricsActive = typeof forceState === 'boolean' ? forceState : !splitLyricsActive;
  const splitWrap = document.getElementById('discoverSplitLayout');
  const drawer = document.getElementById('inlineLyricsDrawer');
  const btn = document.getElementById('splitLyricsToggleBtn');

  if (splitWrap) splitWrap.classList.toggle('split-active', splitLyricsActive);
  if (drawer) drawer.classList.toggle('hidden', !splitLyricsActive);
  if (btn) {
    btn.textContent = splitLyricsActive ? 'Split Lyrics: On' : 'Split Lyrics: Off';
  }
}

/* ---------- Skeleton Loading Cards (Zero Layout Jump) ---------- */

function showSkeletonCards(containerId, count = 6) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.classList.toggle('grid-density', trackDensityMode === 'grid');
  container.classList.toggle('compact-density', trackDensityMode === 'compact');

  let markup = '';
  for (let i = 0; i < count; i++) {
    markup += `
      <div class="skeleton-card" aria-hidden="true">
        <div class="skeleton-art"></div>
        <div class="skeleton-lines">
          <div class="skeleton-line w-70"></div>
          <div class="skeleton-line w-45"></div>
          <div class="skeleton-line w-85"></div>
        </div>
      </div>
    `;
  }
  container.innerHTML = markup;
}

/* ---------- Record Sleeve Cards with Slide-Out Vinyl & 3D Liner Notes Flip ---------- */

function renderTracks(tracks, targetContainerId = 'results') {
  const container = document.getElementById(targetContainerId);
  const countLabel = document.getElementById('resultsCount');
  if (!container) return;
  container.innerHTML = '';

  container.classList.toggle('grid-density', trackDensityMode === 'grid');
  container.classList.toggle('compact-density', trackDensityMode === 'compact');

  if (targetContainerId === 'results') {
    currentRenderedList = Array.isArray(tracks) ? tracks : [];
    prefetchTopTracks(currentRenderedList);
  }

  if (!Array.isArray(tracks) || tracks.length === 0) {
    if (targetContainerId === 'results' && countLabel) {
      countLabel.textContent = allTracks.length
        ? `0 of ${allTracks.length} tracks`
        : 'Ready to dig';
    }
    container.innerHTML = '<div class="status">No matching records in this crate view.</div>';
    return;
  }

  if (targetContainerId === 'results' && countLabel) {
    countLabel.textContent =
      tracks.length === allTracks.length
        ? `${tracks.length} tracks ready`
        : `${tracks.length} of ${allTracks.length} tracks`;
  }

  const activeKey = getTrackKey(activeTrackObject);

  tracks.forEach((track, idx) => {
    const div = document.createElement('div');
    const isPlayingThis = activeKey && getTrackKey(track) === activeKey && isAnyAudioPlaying();
    div.className = `track${isPlayingThis ? ' is-playing' : ''}`;
    div.style.setProperty('--stagger', String(Math.min(idx, 12)));

    const rawTitle = track.trackName || 'Untitled track';
    const rawArtist = track.artistName || 'Unknown artist';
    div.dataset.title = rawTitle;
    div.dataset.artist = rawArtist;
    div.dataset.index = String(idx);

    div.addEventListener('mouseenter', () => {
      prefetchFullTrack(track);
    });

    const title = escapeHtml(rawTitle);
    const artist = escapeHtml(rawArtist);
    const artSrc = track.artworkUrl100 || '';
    const artHtml = artSrc
      ? `<img src="${escapeHtml(artSrc)}" alt="" loading="lazy" referrerpolicy="no-referrer">`
      : `<div class="sleeve-art-fallback" aria-hidden="true">
           <svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" stroke-width="1.6" fill="none">
             <circle cx="12" cy="12" r="9"></circle>
             <circle cx="12" cy="12" r="2.5"></circle>
           </svg>
         </div>`;

    const duration = formatDuration(track.trackTimeMillis);
    const year = track.releaseDate ? escapeHtml(track.releaseDate.slice(0, 4)) : '';
    const albumText = track.collectionName ? escapeHtml(track.collectionName) : '';
    const yearOrDuration = [year, duration].filter(Boolean).join(' · ');

    const reasonHtml = track.recReason
      ? `<div class="rec-reason-line">${escapeHtml(track.recReason)}</div>`
      : '';

    const inCrate = isTrackInCrate(track);
    const bookmarkClass = inCrate ? 'crate-bookmark-btn saved' : 'crate-bookmark-btn';
    const bookmarkTitle = inCrate ? 'Remove from Saved Crate' : 'Save to Crate';
    const bookmarkIcon = `<svg width="14" height="14" viewBox="0 0 24 24" fill="${inCrate ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path></svg>`;

    const itunesLink = track.trackViewUrl
      ? `<a class="sleeve-text-link" href="${escapeHtml(track.trackViewUrl)}" target="_blank" rel="noopener noreferrer" aria-label="Open ${title} on iTunes">iTunes ↗</a>`
      : '';

    const sleeveArtTarget = track.previewUrl
      ? `
        <div class="sleeve-art-wrap">
          <div class="sleeve-vinyl-peek" aria-hidden="true"></div>
          <button
            class="sleeve-play-target play-btn"
            type="button"
            aria-label="${isPlayingThis ? 'Pause' : 'Play'} ${title} by ${artist}"
            title="${isPlayingThis ? 'Pause' : 'Play'} ${title}"
          >
            ${artHtml}
            <span class="sleeve-play-overlay" aria-hidden="true">${isPlayingThis ? '⏸' : '▶'}</span>
          </button>
        </div>`
      : `
        <div class="sleeve-art-wrap">
          <div class="sleeve-play-target" aria-hidden="true">${artHtml}</div>
        </div>`;

    const audioTag = track.previewUrl
      ? `<audio preload="none" crossorigin="anonymous" class="preview-audio" src="${escapeHtml(track.previewUrl)}" data-preview-src="${escapeHtml(track.previewUrl)}"></audio>`
      : '';

    const cardKeySlug = `${targetContainerId}-${idx}`;
    const titleMarkup = track.previewUrl
      ? `<button type="button" class="track-title-btn" onclick="triggerCardPlay(${idx}, '${targetContainerId}')" title="Play ${title}">${title}</button>`
      : `<span class="track-title-btn" style="cursor:default;">${title}</span>`;
    const primaryCueMarkup = track.previewUrl
      ? `<button type="button" class="sleeve-play-pill" onclick="triggerCardPlay(${idx}, '${targetContainerId}')">${getSleeveCueText(isPlayingThis)}</button>`
      : `<span class="meta-inline-time">Preview unavailable</span>`;

    div.innerHTML = `
      <div class="sleeve-flip-inner">
        <div class="sleeve-face sleeve-front">
          <div class="track-card">
            <div class="sleeve-top-stage">
              ${sleeveArtTarget}
              <div class="sleeve-quick-controls">
                <button type="button" class="${bookmarkClass}" onclick="toggleTrackInCrate(${idx}, '${targetContainerId}')" aria-label="${bookmarkTitle}" title="${bookmarkTitle}">${bookmarkIcon}</button>
              </div>
            </div>
            <div class="track-info">
              ${titleMarkup}
              <div class="artist-year-line">
                <button type="button" class="artist-btn" onclick="inspectArtist(${idx}, '${targetContainerId}')" title="Explore ${artist} 1995–2016 timeline">${artist}</button>
                ${yearOrDuration ? `<span class="meta-inline-sep" aria-hidden="true">·</span><span class="meta-inline-time mono-num">${yearOrDuration}</span>` : ''}
              </div>
              ${reasonHtml}
            </div>
            <div class="sleeve-footer-row">
              ${primaryCueMarkup}
              <div class="sleeve-actions">
                <button class="sleeve-text-link" type="button" onclick="flipCardToLyrics(${idx}, '${targetContainerId}')">Lyrics</button>
                <button class="sleeve-text-link" type="button" onclick="inspectArtist(${idx}, '${targetContainerId}')">Artist</button>
                ${itunesLink}
              </div>
            </div>
            ${audioTag}
          </div>
        </div>

        <div class="sleeve-face sleeve-back">
          <div class="sleeve-back-head">
            <span class="sleeve-back-title">${title} — Liner Notes</span>
            <button type="button" class="btn-ghost btn-sm" onclick="flipCardToLyrics(${idx}, '${targetContainerId}')">Flip Back ↺</button>
          </div>
          <div class="sleeve-back-notes" id="liner-lyrics-${cardKeySlug}">
            Loading liner notes &amp; lyrics...
          </div>
          <div class="sleeve-back-foot">
            <span class="meta mono-num" style="margin:0;">${[albumText, year, duration].filter(Boolean).join(' · ') || 'Catalog Release'}</span>
            <button type="button" class="action-chip-btn" onclick="openLyricsStudioForTrack(${idx}, '${targetContainerId}')">Full Sheet ⤢</button>
          </div>
        </div>
      </div>
    `;
    container.appendChild(div);
  });

  bindTrackAudioEvents(container, tracks);
}

function triggerCardPlay(idx, containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;
  const card = container.querySelector(`.track[data-index="${idx}"]`);
  const btn = card ? card.querySelector('.play-btn') : null;
  if (btn) btn.click();
}

async function flipCardToLyrics(idx, containerId = 'results') {
  const container = document.getElementById(containerId);
  if (!container) return;
  const card = container.querySelector(`.track[data-index="${idx}"]`);
  if (!card) return;

  const willFlip = !card.classList.contains('is-flipped');
  card.classList.toggle('is-flipped', willFlip);
  if (!willFlip) return;

  const track = findTrackByContainerAndIndex(containerId, idx);
  if (!track) return;

  const notesEl = document.getElementById(`liner-lyrics-${containerId}-${idx}`);
  if (!notesEl) return;

  const cacheKey = `${track.trackName}::${track.artistName}`.toLowerCase();
  if (lyricsCardCache.has(cacheKey)) {
    notesEl.textContent = lyricsCardCache.get(cacheKey);
    return;
  }

  notesEl.textContent = 'Pulling sleeve liner notes & lyrics...';
  try {
    const data = await apiFetch(
      `/lyrics?track=${encodeURIComponent(track.trackName)}&artist=${encodeURIComponent(track.artistName)}`
    );
    let text = '';
    if (data && data.found && (data.plainLyrics || data.syncedLyrics)) {
      text =
        data.plainLyrics ||
        String(data.syncedLyrics || '').replace(/\[\d{2}:\d{2}\.\d{2,3}\]\s*/g, '');
    } else {
      text = `Liner Notes: "${track.trackName}" by ${track.artistName} (${track.collectionName || 'Single'}${track.releaseDate ? `, ${track.releaseDate.slice(0, 4)}` : ''}).\n\nArchived lyrics were not found in LRCLIB for this pressing.`;
    }
    lyricsCardCache.set(cacheKey, text);
    notesEl.textContent = text;
  } catch (_) {
    notesEl.textContent = 'Unable to load liner notes right now.';
  }
}

function openLyricsStudioForTrack(index, containerId = 'results') {
  const track = findTrackByContainerAndIndex(containerId, index);
  if (!track) return;
  fetchAndRenderLyrics(track.trackName, track.artistName);
  const discoverVisible = !document.getElementById('view-discover').classList.contains('hidden');
  if (discoverVisible) {
    toggleSplitLyricsPane(true);
  } else {
    switchTab('lyrics');
  }
}

function syncAllTrackCardsPlayingState(playingTrackKey, isPlaying) {
  document.querySelectorAll('.track').forEach(el => {
    const idx = Number(el.dataset.index);
    const parentId = el.parentElement?.id || 'results';
    const track = findTrackByContainerAndIndex(parentId, idx);
    const matches = Boolean(playingTrackKey && track && getTrackKey(track) === playingTrackKey);
    const active = matches && isPlaying;
    el.classList.toggle('is-playing', matches);
    const ov = el.querySelector('.sleeve-play-overlay');
    const cue = el.querySelector('.sleeve-play-pill');
    if (ov) ov.textContent = active ? '⏸' : '▶';
    if (cue) cue.textContent = getSleeveCueText(active);
  });
}

function bindTrackAudioEvents(container, tracks) {
  const audios = container.querySelectorAll('.preview-audio');
  audios.forEach((audio, idx) => {
    const card = audio.closest('.track');
    const button = card ? card.querySelector('.play-btn') : null;
    const trackObj = tracks[idx];

    if (button) {
      button.addEventListener('click', () => {
        if (activeTrackObject && getTrackKey(activeTrackObject) === getTrackKey(trackObj) && isAnyAudioPlaying()) {
          toggleMasterPlayback();
          return;
        }
        playSpecificAudio(audio, button, card, trackObj, idx, tracks);
      });
    }

    audio.addEventListener('play', () => {
      if (ytUsingFullEngine) return;
      stopOtherAudio(audio);
      activeButton = button;
      activeTrackIndex = idx;
      activeTrackObject = trackObj;
      activePlaybackQueue = tracks;
      applySpeedToAudio(audio);
      setTurntableSpinning(true);

      syncAllTrackCardsPlayingState(getTrackKey(trackObj), true);

      if (card) {
        updateNowPlaying(card.dataset.title, card.dataset.artist, trackObj, idx, false);
      }
      startVisualizer(audio);
      const isFromStart = audio.currentTime < 0.5;
      startGracefulFadeIn(audio, isFromStart ? 2000 : 650, isFromStart ? 0.01 : 0.15);
      if (trackObj) {
        recordRecentlyPlayed(trackObj);
        fetchAndRenderLyrics(trackObj.trackName, trackObj.artistName);
      }
    });

    audio.addEventListener('timeupdate', () => {
      if (activeAudio === audio && !ytUsingFullEngine) {
        const curLabel = document.getElementById('currentTimeLabel');
        const durLabel = document.getElementById('durationTimeLabel');
        const slider = document.getElementById('seekSlider');
        const dur = audio.duration || 30;
        if (curLabel) curLabel.textContent = formatSec(audio.currentTime);
        if (durLabel) durLabel.textContent = formatSec(dur);
        if (!isDraggingTonearm && dur > 0) {
          const ratio = audio.currentTime / dur;
          if (slider) slider.value = String(ratio * 100);
          updateTonearmProgress(ratio, true);
        }
        applyPreviewEndFadeOut(audio);
        highlightSyncedLyricAtTime(audio.currentTime);
      }
    });

    audio.addEventListener('pause', () => {
      if (ytUsingFullEngine) return;
      if (activeAudio === audio) {
        setTurntableSpinning(false);
        const masterPlayBtn = document.getElementById('masterPlayBtn');
        if (masterPlayBtn) masterPlayBtn.textContent = '▶ Play';
        syncAllTrackCardsPlayingState(getTrackKey(activeTrackObject), false);
      }
    });

    audio.addEventListener('ended', () => {
      if (ytUsingFullEngine) return;
      setTurntableSpinning(false);
      syncAllTrackCardsPlayingState('', false);

      const autoPlay = document.getElementById('autoPlayToggle');
      if (autoPlay && autoPlay.checked && idx + 1 < tracks.length) {
        playAdjacentTrack(1);
      } else {
        updateNowPlaying('', '');
      }
    });
  });
}

async function playSpecificAudio(audio, button, card, trackObj, idx, queueList = null) {
  stopBoothAudio(false);
  stopOtherAudio(audio);
  stopYtEngine();
  activeButton = button;
  activeTrackIndex = idx;
  activeTrackObject = trackObj;
  if (Array.isArray(queueList) && queueList.length > 0) {
    activePlaybackQueue = queueList;
  } else if (!activePlaybackQueue.length) {
    activePlaybackQueue = currentRenderedList;
  }

  playNeedleDropEffect();

  const ytWrap = document.getElementById('youtubeEmbedWrap');
  const turntableStage = document.getElementById('turntableStage');
  const previewSrc = audio.dataset.previewSrc || (trackObj && trackObj.previewUrl) || '';

  if (isLoggedIn() && trackObj) {
    if (card) {
      const cue = card.querySelector('.sleeve-play-pill');
      if (cue) cue.textContent = 'Cueing...';
    }
    const fullData = await prefetchFullTrack(trackObj);
    currentFullTrackData = fullData;

    if (fullData && fullData.youtubeId) {
      ensureYtPlayer();
      const showVideo = fullTrackSourceMode === 'youtube';
      if (ytWrap) {
        ytWrap.classList.toggle('studio-audio-hidden', !showVideo);
      }
      if (turntableStage) {
        turntableStage.classList.toggle('hidden', showVideo);
      }

      ytUsingFullEngine = true;
      ytIsPlaying = true;
      setTurntableSpinning(true);

      syncAllTrackCardsPlayingState(getTrackKey(trackObj), true);

      updateNowPlaying(trackObj.trackName, trackObj.artistName, trackObj, idx, true);
      recordRecentlyPlayed(trackObj);
      fetchAndRenderLyrics(trackObj.trackName, trackObj.artistName);

      if (ytPlayer && ytPlayerReady && typeof ytPlayer.loadVideoById === 'function') {
        ytPlayer.loadVideoById(fullData.youtubeId);
        applySpeedToYtPlayer();
      } else {
        pendingYtVideoId = fullData.youtubeId;
      }
      startVisualizer(null);
      return;
    }
  }

  currentFullTrackData = null;
  if (ytWrap) ytWrap.classList.add('studio-audio-hidden');
  if (turntableStage) turntableStage.classList.remove('hidden');

  if (previewSrc && audio.dataset.loadedSrc !== previewSrc) {
    audio.src = previewSrc;
    audio.dataset.loadedSrc = previewSrc;
  }

  audio.currentTime = 0;
  setAudioGainValue(audio, 0.01);
  applySpeedToAudio(audio);
  audio.play().catch(() => {
    audio.removeAttribute('crossorigin');
    setAudioGainValue(audio, 0.01);
    applySpeedToAudio(audio);
    audio.play().catch(() => {
      updateNowPlaying('', '');
    });
  });
}

function switchFullTrackSource(mode) {
  if (mode === 'youtube' && !isLoggedIn()) {
    claimBoothPassFocus();
    showStudioToast('Claim Booth Pass to switch to Official Video.');
    return;
  }

  fullTrackSourceMode = mode === 'youtube' ? 'youtube' : 'studio';
  document.getElementById('srcBtnStudio')?.classList.toggle('active', fullTrackSourceMode === 'studio');
  document.getElementById('srcBtnYoutube')?.classList.toggle('active', fullTrackSourceMode === 'youtube');

  const ytWrap = document.getElementById('youtubeEmbedWrap');
  const turntableStage = document.getElementById('turntableStage');
  const deckModeLabel = document.getElementById('deckModeLabel');
  const showVideo = fullTrackSourceMode === 'youtube' && ytUsingFullEngine;

  if (ytWrap) {
    ytWrap.classList.toggle('studio-audio-hidden', !showVideo);
  }
  if (turntableStage) {
    turntableStage.classList.toggle('hidden', showVideo);
  }
  if (deckModeLabel && isLoggedIn()) {
    deckModeLabel.textContent = fullTrackSourceMode === 'youtube' ? 'Video Deck · Full Song' : 'Vinyl Deck · Full Song';
  }
  if (ytUsingFullEngine) {
    applySpeedToYtPlayer();
  } else if (activeAudio) {
    applySpeedToAudio(activeAudio);
  }
  updatePitchReadoutUI();
}

function applySpeedToAudio(audio) {
  if (!audio) return;
  audio.playbackRate = currentPlaybackRate;
  if ('preservesPitch' in audio) {
    audio.preservesPitch = currentPlaybackRate === 1.0;
  } else if ('mozPreservesPitch' in audio) {
    audio.mozPreservesPitch = currentPlaybackRate === 1.0;
  } else if ('webkitPreservesPitch' in audio) {
    audio.webkitPreservesPitch = currentPlaybackRate === 1.0;
  }
}

function setPlaybackSpeed(rate) {
  if (fullTrackSourceMode === 'youtube' && isLoggedIn()) {
    showStudioToast('Speed & pitch fader is disabled in Official Video mode.');
    return;
  }
  currentPlaybackRate = rate;
  setTurntableSpinning(isAnyAudioPlaying());
  if (activeAudio) {
    applySpeedToAudio(activeAudio);
  }
  updatePitchReadoutUI();
}

function toggleMasterPlayback() {
  if (ytUsingFullEngine && ytPlayer && ytPlayerReady) {
    if (ytIsPlaying) {
      ytPlayer.pauseVideo();
    } else {
      ytPlayer.playVideo();
    }
    return;
  }
  if (activeAudio) {
    if (activeAudio.paused) {
      setAudioGainValue(activeAudio, 0.15);
      activeAudio.play();
    } else {
      gracefulPauseAudio(activeAudio);
    }
    return;
  }
  const firstBtn = document.querySelector('#memberWorkspace .view-section:not(.hidden) .play-btn');
  if (firstBtn) {
    firstBtn.click();
  }
}

function playAdjacentTrack(direction) {
  let targetContainer = document.querySelector('#memberWorkspace .view-section:not(.hidden)');
  if (!targetContainer) return;

  let list = activePlaybackQueue;
  if (!Array.isArray(list) || !list.length) {
    if (!document.getElementById('view-crate')?.classList.contains('hidden')) {
      list = savedCrate;
    } else if (!document.getElementById('view-weekly')?.classList.contains('hidden')) {
      list = [...weeklyForYouTracks, ...weeklyHitsTracks];
    } else {
      list = currentRenderedList;
    }
  }
  if (!list.length) return;

  const playableAudios = [...targetContainer.querySelectorAll('.preview-audio')];
  if (!playableAudios.length) return;

  let currentIdx = activeTrackIndex;
  if (activeTrackObject) {
    const found = list.findIndex(t => getTrackKey(t) === getTrackKey(activeTrackObject));
    if (found >= 0) currentIdx = found;
  }

  let nextIdx = currentIdx + direction;
  if (nextIdx < 0) nextIdx = list.length - 1;
  if (nextIdx >= list.length) nextIdx = 0;

  const targetTrack = list[nextIdx];
  const targetKey = getTrackKey(targetTrack);
  const matchingAudio =
    playableAudios.find(aud => {
      const c = aud.closest('.track');
      if (!c) return false;
      const idxAttr = Number(c.dataset.index);
      const cid = c.parentElement?.id || 'results';
      const t = findTrackByContainerAndIndex(cid, idxAttr);
      return t && getTrackKey(t) === targetKey;
    }) || playableAudios[nextIdx % playableAudios.length];

  if (matchingAudio && targetTrack) {
    const card = matchingAudio.closest('.track');
    const btn = card ? card.querySelector('.play-btn') : null;
    playSpecificAudio(matchingAudio, btn, card, targetTrack, nextIdx, list);
  }
}

/* ---------- Weekly Recommendations ---------- */

async function loadWeeklyRecommendations(forceRefresh = false) {
  if (!forceRefresh && weeklyForYouTracks.length > 0 && weeklyHitsTracks.length > 0) {
    return;
  }

  const forYouEl = document.getElementById('weeklyForYouResults');
  const hitsEl = document.getElementById('weeklyHitsResults');
  const signalsEl = document.getElementById('weeklyActivitySignals');
  const dateLabel = document.getElementById('weeklyDateLabel');
  const actCountEl = document.getElementById('wkActivityCount');
  const hitsCountEl = document.getElementById('wkHitsCount');

  showSkeletonCards('weeklyForYouResults', 4);
  showSkeletonCards('weeklyHitsResults', 4);

  const artistsSeed = getActivityArtistsSeed().join(',');
  const genresSeed = getActivityGenresSeed().join(',');
  const excludeIds = recentlyPlayed.map(t => t.trackId).filter(Boolean).join(',');

  try {
    const query = `/recommendations?artists=${encodeURIComponent(artistsSeed)}&genres=${encodeURIComponent(genresSeed)}&exclude=${encodeURIComponent(excludeIds)}`;
    const data = await apiFetch(query);

    weeklyForYouTracks = Array.isArray(data.forYou) ? data.forYou : [];
    weeklyHitsTracks = Array.isArray(data.weeklyHits) ? data.weeklyHits : [];

    if (dateLabel && data.weekLabel) {
      dateLabel.textContent = data.weekLabel;
    }
    if (signalsEl && Array.isArray(data.activityBasis) && data.activityBasis.length) {
      signalsEl.textContent = `Tuned to: ${data.activityBasis.join(' · ')}`;
    }
    if (actCountEl) actCountEl.textContent = String(weeklyForYouTracks.length);
    if (hitsCountEl) hitsCountEl.textContent = String(weeklyHitsTracks.length);

    renderTracks(weeklyForYouTracks, 'weeklyForYouResults');
    renderTracks(weeklyHitsTracks, 'weeklyHitsResults');
    prefetchTopTracks([...weeklyForYouTracks.slice(0, 3), ...weeklyHitsTracks.slice(0, 3)]);
  } catch (err) {
    if (forYouEl) {
      forYouEl.innerHTML = `<div class="status error">${escapeHtml(err.message)}</div>`;
    }
    if (hitsEl) hitsEl.innerHTML = '';
  }
}

function setWeeklyFilter(mode) {
  weeklyFilterMode = mode;
  document.getElementById('wkTabAll')?.classList.toggle('active', mode === 'all');
  document.getElementById('wkTabActivity')?.classList.toggle('active', mode === 'activity');
  document.getElementById('wkTabHits')?.classList.toggle('active', mode === 'hits');

  const actSection = document.getElementById('weeklyActivitySection');
  const hitsSection = document.getElementById('weeklyHitsSection');
  if (actSection) actSection.classList.toggle('hidden', mode === 'hits');
  if (hitsSection) hitsSection.classList.toggle('hidden', mode === 'activity');
}

/* ---------- Reactive Visualizer (Web Audio + Playback-Time Harmonic Fallback) ---------- */

function drawIdleVisualizer() {
  const canvas = document.getElementById('visualizerCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const bars = 32;
  const barWidth = (canvas.width - (bars - 1) * 3) / bars;
  ctx.fillStyle = 'rgba(212, 200, 184, 0.22)';
  for (let i = 0; i < bars; i++) {
    const h = 5 + Math.sin(i * 0.4) * 2.5;
    ctx.fillRect(i * (barWidth + 3), canvas.height - h, barWidth, h);
  }
}

function startVisualizer(audio) {
  const canvas = document.getElementById('visualizerCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  if (audio) {
    try {
      if (!audioCtx) {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        audioCtx = new AudioContextClass();
        analyser = audioCtx.createAnalyser();
        analyser.fftSize = 64;
        masterGainNode = audioCtx.createGain();
        masterGainNode.gain.setValueAtTime(1, audioCtx.currentTime);
        analyser.connect(masterGainNode);
        masterGainNode.connect(audioCtx.destination);
      }
      if (audioCtx.state === 'suspended') {
        audioCtx.resume();
      }
      if (!connectedAudios.has(audio) && audio.getAttribute('crossorigin')) {
        const src = audioCtx.createMediaElementSource(audio);
        src.connect(analyser);
        connectedAudios.add(audio);
      }
    } catch (_) {
      // Fallback to playback-time harmonic visualizer
    }
  }

  if (visualizerAnimId) cancelAnimationFrame(visualizerAnimId);
  const bufferLength = analyser ? analyser.frequencyBinCount : 32;
  const dataArray = new Uint8Array(bufferLength);

  function renderFrame() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const isPlaying = isAnyAudioPlaying();

    let hasRealFreq = false;
    if (analyser && activeAudio && !activeAudio.paused && !ytUsingFullEngine) {
      analyser.getByteFrequencyData(dataArray);
      for (let k = 0; k < dataArray.length; k++) {
        if (dataArray[k] > 0) {
          hasRealFreq = true;
          break;
        }
      }
    }

    // Read playback time directly so fallback dances tightly with actual track progress
    let playbackClock = 0;
    if (ytUsingFullEngine && ytPlayer && typeof ytPlayer.getCurrentTime === 'function') {
      playbackClock = ytPlayer.getCurrentTime() || 0;
    } else if (activeAudio) {
      playbackClock = activeAudio.currentTime || 0;
    }
    const phase = (playbackClock > 0 ? playbackClock * 6.4 : performance.now() / 160) * currentPlaybackRate;

    const bars = 32;
    const barWidth = (canvas.width - (bars - 1) * 3) / bars;
    const reduced = prefersReducedMotion();

    // Draw spectrum bars
    const wavePoints = [];
    for (let i = 0; i < bars; i++) {
      let val = hasRealFreq ? dataArray[i] || 0 : 0;
      if (isPlaying && !hasRealFreq) {
        if (reduced) {
          val = 80 + Math.sin(i * 0.5) * 35;
        } else {
          const bassEnv = 0.65 + 0.35 * Math.sin(phase * 1.4);
          const harmonic =
            Math.sin(phase + i * 0.42) * 0.42 +
            Math.cos(phase * 1.65 - i * 0.29) * 0.32 +
            Math.sin(phase * 0.7 + i * 0.14) * 0.26;
          const shape = 1 - Math.abs(i - bars / 2) / (bars * 0.9);
          val = Math.max(22, (0.48 + harmonic * 0.48) * bassEnv * (0.65 + shape * 0.55) * 215);
        }
      } else if (!isPlaying) {
        val = 10;
      }

      const barHeight = Math.max(4, Math.min(canvas.height - 6, (val / 255) * (canvas.height - 8)));
      const x = i * (barWidth + 3);
      const y = canvas.height - barHeight;

      ctx.globalAlpha = isPlaying ? 0.72 : 0.25;
      ctx.fillStyle = isPlaying ? currentDeckAccentHex : 'rgba(212, 200, 184, 0.28)';
      ctx.fillRect(x, y, barWidth, barHeight);
      wavePoints.push({ x: x + barWidth / 2, y: Math.max(4, y - 3) });
    }

    // Overlay smooth crest line driven by playback time / frequency envelope
    if (isPlaying && wavePoints.length > 1) {
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = '#F5EFE6';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(wavePoints[0].x, wavePoints[0].y);
      for (let i = 1; i < wavePoints.length; i++) {
        const prev = wavePoints[i - 1];
        const curr = wavePoints[i];
        const mx = (prev.x + curr.x) / 2;
        const my = (prev.y + curr.y) / 2;
        ctx.quadraticCurveTo(prev.x, prev.y, mx, my);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    if (isPlaying && !reduced) {
      visualizerAnimId = requestAnimationFrame(renderFrame);
    }
  }

  renderFrame();
}

/* ---------- Lyrics Studio & Side-by-Side Split Lyrics Reader ---------- */

function setLyricsColumnMode(mode) {
  lyricsColumnMode = mode === 'one-col' ? 'one-col' : 'two-col';
  document.getElementById('lyricsCol2Btn')?.classList.toggle('active', lyricsColumnMode === 'two-col');
  document.getElementById('lyricsCol1Btn')?.classList.toggle('active', lyricsColumnMode === 'one-col');

  const body = document.getElementById('mainLyricsContent');
  if (body) {
    body.classList.toggle('two-col-sheet', lyricsColumnMode === 'two-col');
  }
}

function loadLyricsForTrack(index, containerId = 'results') {
  openLyricsStudioForTrack(index, containerId);
}

function seekToLyricTime(sec) {
  if (typeof sec !== 'number' || isNaN(sec)) return;
  if (ytUsingFullEngine && ytPlayer && ytPlayerReady && typeof ytPlayer.seekTo === 'function') {
    ytPlayer.seekTo(sec, true);
    return;
  }
  if (activeAudio && !isNaN(activeAudio.duration)) {
    activeAudio.currentTime = Math.min(sec, activeAudio.duration);
  }
}

function highlightSyncedLyricAtTime(currentSec) {
  const containers = [
    document.getElementById('mainLyricsContent'),
    document.getElementById('inlineLyricsBody'),
  ];

  containers.forEach(container => {
    if (!container) return;
    const lines = container.querySelectorAll('.lyric-line[data-sec]');
    if (!lines.length) return;

    let activeLine = null;
    lines.forEach(line => {
      const lineSec = Number(line.dataset.sec || 0);
      if (lineSec <= currentSec + 0.25) {
        activeLine = line;
      }
      line.classList.remove('is-active-line');
    });

    if (activeLine) {
      activeLine.classList.add('is-active-line');
    }
  });
}

function buildLyricsMarkup(data, filterQuery = '') {
  if (!data || !data.found || (!data.syncedLyrics && !data.plainLyrics)) {
    return `<div class="lyrics-empty">No archived lyrics found for "${escapeHtml(data?.trackName || 'this track')}".</div>`;
  }

  const q = String(filterQuery || '').trim().toLowerCase();

  if (data.syncedLyrics) {
    const rawLines = data.syncedLyrics.split('\n').filter(Boolean);
    const filtered = rawLines.filter(line => !q || line.toLowerCase().includes(q));
    if (!filtered.length) {
      return '<div class="lyrics-empty">No lyric lines match your filter.</div>';
    }
    return filtered
      .map(line => {
        const match = line.match(/^\[(\d{2}):(\d{2})\.(\d{2,3})\]\s*(.*)$/);
        if (match) {
          const min = Number(match[1]);
          const sec = Number(match[2]);
          const totalSec = min * 60 + sec;
          const timeStr = `${match[1]}:${match[2]}`;
          const text = match[4] || '♪';
          return `<div class="lyric-line synced-time" data-sec="${totalSec}" onclick="seekToLyricTime(${totalSec})" title="Jump to ${timeStr}"><span class="lyric-timestamp mono-num">${escapeHtml(timeStr)}</span><span>${escapeHtml(text)}</span></div>`;
        }
        return `<div class="lyric-line">${escapeHtml(line)}</div>`;
      })
      .join('');
  }

  const plainLines = String(data.plainLyrics || '').split('\n');
  const filteredPlain = plainLines.filter(line => !q || line.toLowerCase().includes(q));
  if (!filteredPlain.length) {
    return '<div class="lyrics-empty">No lyric lines match your filter.</div>';
  }
  return filteredPlain.map(l => `<div class="lyric-line">${escapeHtml(l || ' ')}</div>`).join('');
}

function filterDisplayedLyrics() {
  if (!lastLyricsResponse) return;
  const filterQuery = document.getElementById('lyricsSearchInput')?.value || '';
  const mainContent = document.getElementById('mainLyricsContent');
  if (mainContent) {
    mainContent.innerHTML = buildLyricsMarkup(lastLyricsResponse, filterQuery);
  }
}

async function fetchAndRenderLyrics(trackName, artistName) {
  const mainLabel = document.getElementById('mainLyricsTrackLabel');
  const mainContent = document.getElementById('mainLyricsContent');
  const mainCopyBtn = document.getElementById('mainCopyLyricsBtn');
  const inlineSub = document.getElementById('inlineLyricsSub');
  const inlineBody = document.getElementById('inlineLyricsBody');

  if (mainLabel) mainLabel.textContent = `${trackName} — ${artistName} (Click any timestamp to seek)`;
  if (inlineSub) inlineSub.textContent = `${trackName} — ${artistName}`;
  if (mainContent) mainContent.innerHTML = '<div class="lyrics-empty">Fetching synced lyrics...</div>';
  if (inlineBody) inlineBody.innerHTML = '<div class="lyrics-empty">Fetching synced lyrics...</div>';
  if (mainCopyBtn) mainCopyBtn.classList.add('hidden');

  try {
    const data = await apiFetch(
      `/lyrics?track=${encodeURIComponent(trackName)}&artist=${encodeURIComponent(artistName)}`
    );
    lastLyricsResponse = data;

    if (data && data.found && (data.syncedLyrics || data.plainLyrics)) {
      currentLyricsText = data.plainLyrics || data.syncedLyrics;
      if (mainCopyBtn) mainCopyBtn.classList.remove('hidden');

      const filterQuery = document.getElementById('lyricsSearchInput')?.value || '';
      const markup = buildLyricsMarkup(data, filterQuery);
      if (mainContent) mainContent.innerHTML = markup;
      if (inlineBody) inlineBody.innerHTML = buildLyricsMarkup(data, '');
    } else {
      currentLyricsText = '';
      const emptyMsg = `<div class="lyrics-empty">No archived lyrics found for "${escapeHtml(trackName)}". Try another sleeve.</div>`;
      if (mainContent) mainContent.innerHTML = emptyMsg;
      if (inlineBody) inlineBody.innerHTML = emptyMsg;
    }
  } catch (_) {
    const errMsg = '<div class="lyrics-empty">Unable to load lyrics right now.</div>';
    if (mainContent) mainContent.innerHTML = errMsg;
    if (inlineBody) inlineBody.innerHTML = errMsg;
  }
}

function copyCurrentLyrics() {
  if (!currentLyricsText) return;
  navigator.clipboard?.writeText(currentLyricsText);
  const btn = document.getElementById('mainCopyLyricsBtn');
  if (btn) {
    const prev = btn.textContent;
    btn.textContent = 'Copied!';
    setTimeout(() => {
      btn.textContent = prev;
    }, 1500);
  }
}

/* ---------- Artist Spotlight with 1995–2016 Decade Timeline ---------- */

async function inspectArtist(index, containerId = 'results') {
  const track = findTrackByContainerAndIndex(containerId, index);
  if (!track || !track.artistName) return;

  recordActivitySignal({
    artist: track.artistName,
    genre: track.primaryGenreName,
  });

  if (document.getElementById('view-discover').classList.contains('hidden')) {
    switchTab('discover');
  }

  const spotlight = document.getElementById('artistSpotlight');
  if (!spotlight) return;

  spotlight.classList.remove('hidden');
  spotlight.innerHTML = `<div class="status">Mapping ${escapeHtml(track.artistName)} studio discography &amp; timeline...</div>`;

  try {
    const data = await apiFetch(`/artist?name=${encodeURIComponent(track.artistName)}`);
    const albums = Array.isArray(data.albums) ? data.albums : [];

    if (!albums.length) {
      spotlight.innerHTML = `
        <div class="spotlight-top">
          <h2>${escapeHtml(track.artistName)} — Discography</h2>
          <button type="button" class="btn-ghost btn-sm" onclick="closeArtistSpotlight()">Close ✕</button>
        </div>
        <div class="meta">No additional studio albums found for this artist.</div>
      `;
      return;
    }

    // Decade Timeline: anchor on 1995 to 2016 (expands smoothly if discography extends outside)
    const years = albums
      .map(a => Number((a.releaseDate || '').slice(0, 4)))
      .filter(y => y >= 1950 && y <= 2030);

    const minYear = Math.min(1995, ...(years.length ? years : [1995]));
    const maxYear = Math.max(2016, ...(years.length ? years : [2016]));
    const span = Math.max(1, maxYear - minYear);

    const tickYears = [minYear, Math.round(minYear + span * 0.25), Math.round(minYear + span * 0.5), Math.round(minYear + span * 0.75), maxYear];
    const uniqueTicks = [...new Set(tickYears)];

    const ticksMarkup = uniqueTicks
      .map(y => {
        const pct = ((y - minYear) / span) * 100;
        return `
          <div class="timeline-tick" style="left:${pct.toFixed(2)}%;">
            <span class="timeline-tick-mark"></span>
            <span class="timeline-tick-label mono-num">${y}</span>
          </div>
        `;
      })
      .join('');

    const nodesMarkup = albums
      .map(album => {
        const yearNum = Number((album.releaseDate || '').slice(0, 4));
        if (!yearNum || yearNum < 1950) return '';
        const pct = Math.max(2, Math.min(98, ((yearNum - minYear) / span) * 100));
        const safeName = escapeHtml(album.collectionName || 'Album');
        return `
          <button
            type="button"
            class="timeline-node"
            style="left:${pct.toFixed(2)}%;"
            onclick="quickSearch(${escapeHtml(JSON.stringify(`${track.artistName} ${album.collectionName}`))})"
            title="${yearNum} · ${safeName}"
            aria-label="${yearNum}: ${safeName}"
          >
            <img src="${escapeHtml(album.artworkUrl100 || '')}" alt="" loading="lazy" referrerpolicy="no-referrer">
          </button>
        `;
      })
      .join('');

    const albumCards = albums
      .map(album => {
        const year = album.releaseDate ? album.releaseDate.slice(0, 4) : '';
        const count = album.trackCount ? `${album.trackCount} tracks` : '';
        const meta = [year, count].filter(Boolean).join(' · ');
        const safeAlbumName = escapeHtml(album.collectionName || 'Album');
        return `
          <button type="button" class="album-item" onclick="quickSearch(${escapeHtml(JSON.stringify(`${track.artistName} ${album.collectionName}`))})">
            <div class="album-art-box">
              <img src="${escapeHtml(album.artworkUrl100 || '')}" alt="${safeAlbumName}" loading="lazy" referrerpolicy="no-referrer">
            </div>
            <span class="album-title">${safeAlbumName}</span>
            <span class="album-meta mono-num">${escapeHtml(meta)}</span>
          </button>
        `;
      })
      .join('');

    spotlight.innerHTML = `
      <div class="spotlight-top">
        <h2>${escapeHtml(track.artistName)} — Career Timeline &amp; Releases</h2>
        <button type="button" class="btn-ghost btn-sm" onclick="closeArtistSpotlight()">Close ✕</button>
      </div>
      <div class="artist-timeline-wrap">
        <div class="timeline-header">
          <span>Career Axis (${minYear} – ${maxYear})</span>
          <span class="mono-num">${albums.length} releases mapped · Click any sleeve node to dig</span>
        </div>
        <div class="timeline-rail">
          <div class="timeline-axis-line"></div>
          ${ticksMarkup}
          ${nodesMarkup}
        </div>
      </div>
      <div class="album-strip">${albumCards}</div>
    `;
  } catch (_) {
    spotlight.classList.add('hidden');
  }
}

function closeArtistSpotlight() {
  const spotlight = document.getElementById('artistSpotlight');
  if (spotlight) spotlight.classList.add('hidden');
}

/* ---------- Search, Filter & Navigation ---------- */

function setDiscoverFilterChip(chip) {
  discoverFilterChip = chip;
  document.querySelectorAll('#crateFilterChips .filter-chip-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.chip === chip);
  });
  filterResults();
}

function filterResults() {
  const filterValue = (document.getElementById('filterInput')?.value || '').trim().toLowerCase();
  const sortMode = document.getElementById('sortSelect')?.value || 'default';

  let filtered = allTracks.filter(track => {
    if (discoverFilterChip === 'in-crate' && !isTrackInCrate(track)) {
      return false;
    }
    if (discoverFilterChip === 'playable' && !track.previewUrl) {
      return false;
    }
    if (!filterValue) return true;
    const title = (track.trackName || '').toLowerCase();
    const artist = (track.artistName || '').toLowerCase();
    const album = (track.collectionName || '').toLowerCase();
    const genre = (track.primaryGenreName || '').toLowerCase();
    return (
      title.includes(filterValue) ||
      artist.includes(filterValue) ||
      album.includes(filterValue) ||
      genre.includes(filterValue)
    );
  });

  if (sortMode === 'year-desc') {
    filtered = [...filtered].sort((a, b) => String(b.releaseDate || '').localeCompare(String(a.releaseDate || '')));
  } else if (sortMode === 'year-asc') {
    filtered = [...filtered].sort((a, b) => String(a.releaseDate || '').localeCompare(String(b.releaseDate || '')));
  } else if (sortMode === 'duration-desc') {
    filtered = [...filtered].sort((a, b) => (b.trackTimeMillis || 0) - (a.trackTimeMillis || 0));
  } else if (sortMode === 'title-asc') {
    filtered = [...filtered].sort((a, b) => String(a.trackName || '').localeCompare(String(b.trackName || '')));
  }

  renderTracks(filtered, 'results');
}

function quickSearch(term) {
  const input = document.getElementById('query');
  if (input) {
    input.value = term;
    switchTab('discover');
    search();
  }
}

function readStoredStringSet(storageKey) {
  try {
    const raw = localStorage.getItem(storageKey);
    const parsed = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch (_) {
    return new Set();
  }
}

function writeStoredStringArray(storageKey, values) {
  try {
    localStorage.setItem(storageKey, JSON.stringify([...values]));
  } catch (_) {}
}

async function loadInitialCatalogMix(forceFresh = false) {
  const resultsEl = document.getElementById('results');
  if (!resultsEl) return;

  if (!forceFresh && initialCatalogPromise) {
    return initialCatalogPromise;
  }

  const queryInput = document.getElementById('query');
  if (forceFresh && queryInput) {
    queryInput.value = '';
  }

  const shuffleBtn = document.getElementById('shuffleCatalogBtn');
  if (shuffleBtn) shuffleBtn.disabled = true;

  if (forceFresh) {
    stopOtherAudio(null);
    stopYtEngine();
    updateNowPlaying('', '');
    closeArtistSpotlight();
  }

  showSkeletonCards('results', 6);

  const runMix = (async () => {
    try {
      const prevSeeds = readStoredStringSet(LAST_CATALOG_SEEDS_KEY);
      const prevTrackKeys = readStoredStringSet(LAST_CATALOG_TRACKS_KEY);

      const unpickedSeeds = shuffleBoothArray(CATALOG_DISCOVERY_SEEDS).filter(s => !prevSeeds.has(s));
      const seedPool =
        unpickedSeeds.length >= 3
          ? unpickedSeeds
          : shuffleBoothArray(CATALOG_DISCOVERY_SEEDS);
      const chosenSeeds = seedPool.slice(0, 3);

      const batches = await Promise.all(
        chosenSeeds.map(seed =>
          apiFetch(`/search?q=${encodeURIComponent(seed)}`).catch(() => [])
        )
      );

      const deduped = [];
      const seenKeys = new Set();
      for (const batch of batches) {
        if (!Array.isArray(batch)) continue;
        for (const track of batch) {
          if (!track || !track.trackName) continue;
          const k = getTrackKey(track);
          if (seenKeys.has(k)) continue;
          seenKeys.add(k);
          deduped.push(track);
        }
      }

      const brandNew = shuffleBoothArray(deduped.filter(t => !prevTrackKeys.has(getTrackKey(t))));
      const remainder = shuffleBoothArray(deduped.filter(t => prevTrackKeys.has(getTrackKey(t))));
      const mixed = [...brandNew, ...remainder].slice(0, 20);

      allTracks = mixed;
      if (chosenSeeds.length) {
        writeStoredStringArray(LAST_CATALOG_SEEDS_KEY, chosenSeeds);
      }
      if (mixed.length) {
        writeStoredStringArray(
          LAST_CATALOG_TRACKS_KEY,
          mixed.map(t => getTrackKey(t))
        );
      }

      if (!allTracks.length) {
        document.getElementById('resultsCount').textContent = 'Ready to dig';
        resultsEl.innerHTML = '<div class="status">No fresh cuts loaded yet. Try searching an artist above.</div>';
        return;
      }

      filterResults();
      const countEl = document.getElementById('resultsCount');
      if (countEl && allTracks.length) {
        countEl.textContent = `Fresh mix · ${countEl.textContent}`;
      }
    } catch (error) {
      resultsEl.innerHTML = `<div class="status error">${escapeHtml(error.message)}</div>`;
    } finally {
      initialCatalogPromise = null;
      if (shuffleBtn) shuffleBtn.disabled = false;
    }
  })();

  initialCatalogPromise = runMix;
  return runMix;
}

async function search() {
  const query = document.getElementById('query').value.trim();
  if (!query) {
    return loadInitialCatalogMix(true);
  }

  recordActivitySignal({ searchQuery: query });
  switchTab('discover');

  stopOtherAudio(null);
  stopYtEngine();
  updateNowPlaying('', '');
  closeArtistSpotlight();

  showSkeletonCards('results', 6);

  try {
    const tracks = await apiFetch(`/search?q=${encodeURIComponent(query)}`);
    allTracks = Array.isArray(tracks) ? tracks : [];

    if (allTracks.length > 0 && allTracks[0].artistName) {
      recordActivitySignal({
        artist: allTracks[0].artistName,
        genre: allTracks[0].primaryGenreName,
      });
    }

    if (!allTracks.length) {
      document.getElementById('resultsCount').textContent = 'Ready to dig';
      updateNowPlaying('', '');
      document.getElementById('results').innerHTML = '<div class="status">No matching records found for that search.</div>';
      return;
    }

    filterResults();
  } catch (error) {
    document.getElementById('results').innerHTML = `<div class="status error">${escapeHtml(error.message)}</div>`;
  }
}

function switchTab(tabName) {
  ['discover', 'weekly', 'lyrics', 'quiz', 'crate'].forEach(name => {
    const view = document.getElementById(`view-${name}`);
    const nav = document.getElementById(`nav-${name}`);
    if (view) view.classList.toggle('hidden', name !== tabName);
    if (nav) nav.classList.toggle('active', name === tabName);
  });

  if (tabName === 'weekly') {
    loadWeeklyRecommendations(true);
  } else if (tabName === 'quiz') {
    startNewQuizRound();
  } else if (tabName === 'crate') {
    renderCrateView();
  }
}

/* ---------- Blind Audio Quiz (Game Show Stage with Un-Blurring Art & PNG Scorecard) ---------- */

function stopQuizTimer() {
  if (quizState.timerId) {
    clearInterval(quizState.timerId);
    quizState.timerId = null;
  }
}

function updateQuizGameShowProgress() {
  const progressEl = document.getElementById('quizCountdownProgress');
  const timerBadge = document.getElementById('quizTimerText');
  const mysteryArt = document.getElementById('quizMysteryArt');
  if (!progressEl || !timerBadge || !mysteryArt) return;

  const totalSec = 30;
  const elapsedSec = quizState.audio && quizState.audio.currentTime > 0
    ? quizState.audio.currentTime
    : (Date.now() - quizState.roundStartMs) / 1000;
  const clampedElapsed = Math.max(0, Math.min(totalSec, elapsedSec));
  const remaining = Math.max(0, Math.ceil(totalSec - clampedElapsed));
  const circumference = 276.46; // 2 * PI * 44
  const ratio = clampedElapsed / totalSec;

  progressEl.style.strokeDashoffset = String(ratio * circumference);
  timerBadge.textContent = `${remaining}s`;

  if (!quizState.answered) {
    const blurPx = Math.max(2, 24 * (1 - ratio));
    mysteryArt.style.setProperty('--quiz-blur', `${blurPx.toFixed(1)}px`);
  }
}

function startNewQuizRound() {
  const body = document.getElementById('quizBody');
  if (!body) return;
  stopQuizTimer();

  const bestEl = document.getElementById('quizBestStreak');
  if (bestEl) bestEl.textContent = String(quizState.bestStreak);

  const playablePool = allTracks.filter(t => t.previewUrl && t.trackName);
  if (playablePool.length < 4) {
    body.innerHTML = `
      <div class="status">
        Search for an artist or genre with at least 4 playable tracks first to launch the Blind Audio Showdown.
      </div>
    `;
    return;
  }

  stopOtherAudio(null);
  stopYtEngine();
  quizState.answered = false;
  quizState.roundStartMs = Date.now();

  const shuffled = [...playablePool].sort(() => Math.random() - 0.5).slice(0, 4);
  const answer = shuffled[Math.floor(Math.random() * shuffled.length)];
  quizState.currentTrack = answer;
  quizState.options = shuffled;

  if (quizState.audio) {
    quizState.audio.pause();
  }
  quizState.audio = new Audio(answer.previewUrl);
  quizState.audio.volume = 0.01;
  quizState.audio.addEventListener('play', () => {
    startGracefulFadeIn(quizState.audio, 1800, 0.01);
  });
  quizState.audio.play().catch(() => {});

  const optionButtons = shuffled
    .map(
      (opt, idx) => `
      <button type="button" class="quiz-option-btn" id="quiz-opt-${idx}" onclick="submitQuizGuess(${idx})">
        <strong>${escapeHtml(opt.trackName)}</strong>
        <span class="meta" style="margin:0;">${escapeHtml(opt.artistName)} · ${escapeHtml(opt.collectionName || 'Single')}</span>
      </button>
    `
    )
    .join('');

  body.innerHTML = `
    <div class="quiz-stage-row">
      <div class="quiz-reveal-stage">
        <div class="quiz-art-ring-wrap">
          <svg class="quiz-countdown-svg" viewBox="0 0 96 96" aria-hidden="true">
            <circle class="quiz-ring-track" cx="48" cy="48" r="44"></circle>
            <circle id="quizCountdownProgress" class="quiz-ring-progress" cx="48" cy="48" r="44" stroke-dasharray="276.46" stroke-dashoffset="0"></circle>
          </svg>
          <div class="quiz-mystery-art-box">
            <img id="quizMysteryArt" class="quiz-mystery-art" src="${escapeHtml(answer.artworkUrl100 || '')}" alt="Mystery sleeve art" referrerpolicy="no-referrer">
          </div>
          <span id="quizTimerText" class="quiz-timer-badge mono-num">30s</span>
        </div>
        <div>
          <strong>Mystery Pressing On Deck</strong>
          <div class="meta" style="margin:0.15rem 0 0;">Artwork sharpens as the 30-second countdown drops.</div>
        </div>
      </div>

      <div class="quiz-stage-controls">
        <button type="button" class="btn-secondary btn-sm" onclick="replayQuizAudio()">🔊 Replay Clip</button>
        <button type="button" class="btn-primary btn-sm" onclick="startNewQuizRound()">Skip / Next Round →</button>
      </div>
    </div>
    <div class="quiz-options">${optionButtons}</div>
    <div id="quizFeedback"></div>
  `;

  quizState.timerId = setInterval(updateQuizGameShowProgress, 200);
}

function replayQuizAudio() {
  if (quizState.audio) {
    quizState.audio.currentTime = 0;
    quizState.audio.volume = 0.01;
    startGracefulFadeIn(quizState.audio, 1800, 0.01);
    quizState.audio.play().catch(() => {});
  }
}

function submitQuizGuess(selectedIndex) {
  if (quizState.answered) return;
  quizState.answered = true;
  quizState.total += 1;
  stopQuizTimer();

  const mysteryArt = document.getElementById('quizMysteryArt');
  if (mysteryArt) {
    mysteryArt.style.setProperty('--quiz-blur', '0px');
  }

  const chosen = quizState.options[selectedIndex];
  const correct = quizState.currentTrack;
  const isCorrect = chosen && correct && chosen.trackName === correct.trackName;

  if (isCorrect) {
    quizState.score += 1;
    quizState.streak += 1;
    if (quizState.streak > quizState.bestStreak) {
      quizState.bestStreak = quizState.streak;
      try {
        localStorage.setItem(QUIZ_BEST_KEY, String(quizState.bestStreak));
      } catch (_) {}
    }
  } else {
    quizState.streak = 0;
  }

  document.getElementById('quizScore').textContent = `${quizState.score} / ${quizState.total}`;
  document.getElementById('quizStreak').textContent = String(quizState.streak);
  const bestEl = document.getElementById('quizBestStreak');
  if (bestEl) bestEl.textContent = String(quizState.bestStreak);

  quizState.options.forEach((opt, idx) => {
    const btn = document.getElementById(`quiz-opt-${idx}`);
    if (!btn) return;
    btn.disabled = true;
    if (opt.trackName === correct.trackName) {
      btn.classList.add('correct');
    } else if (idx === selectedIndex && !isCorrect) {
      btn.classList.add('wrong');
    }
  });

  const feedback = document.getElementById('quizFeedback');
  if (feedback && correct) {
    const msg = isCorrect ? 'Spot on! You nailed that pressing.' : `Missed that spin — the track was "${correct.trackName}".`;
    feedback.innerHTML = `
      <div class="crate-selected-card" style="margin-top:0.85rem;">
        <div class="crate-selected-left">
          ${correct.artworkUrl100 ? `<img class="crate-selected-art" src="${escapeHtml(correct.artworkUrl100)}" alt="cover" referrerpolicy="no-referrer">` : ''}
          <div class="crate-selected-info">
            <strong>${escapeHtml(msg)}</strong>
            <div class="meta" style="margin:0.15rem 0 0;">${escapeHtml(correct.trackName)} — ${escapeHtml(correct.artistName)} (${escapeHtml(correct.collectionName || 'Single')})</div>
          </div>
        </div>
        <div class="crate-selected-actions">
          <button type="button" class="btn-primary btn-sm" onclick="startNewQuizRound()">Next Mystery Track →</button>
        </div>
      </div>
    `;
  }
}

function shareQuizResultCard() {
  const accuracy = quizState.total > 0 ? Math.round((quizState.score / quizState.total) * 100) : 0;
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 500;
  const ctx = canvas.getContext('2d');

  // Warm Analog record-store card backdrop
  const grad = ctx.createLinearGradient(0, 0, 960, 500);
  grad.addColorStop(0, '#161412');
  grad.addColorStop(1, '#201D1A');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 960, 500);

  ctx.strokeStyle = 'rgba(217, 107, 39, 0.48)';
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 24, 912, 452);

  ctx.fillStyle = '#F29A5E';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('SONICCRATE · BLIND AUDIO SHOWDOWN', 56, 80);

  ctx.fillStyle = '#F5EFE6';
  ctx.font = 'bold 54px sans-serif';
  ctx.fillText(`${quizState.score} / ${quizState.total} Correct`, 56, 170);

  ctx.fillStyle = '#D4C8B8';
  ctx.font = '26px monospace';
  ctx.fillText(`Accuracy: ${accuracy}%`, 56, 235);
  ctx.fillText(`Current Streak: ${quizState.streak}`, 56, 285);
  ctx.fillText(`Best Streak: ${quizState.bestStreak}`, 56, 335);

  ctx.fillStyle = '#A69888';
  ctx.font = '18px monospace';
  ctx.fillText('© 2026 SonicCrate · All rights reserved', 56, 435);

  // Decorative vinyl motif
  ctx.beginPath();
  ctx.arc(760, 250, 118, 0, Math.PI * 2);
  ctx.fillStyle = '#110F0D';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#F29A5E';
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(760, 250, 42, 0, Math.PI * 2);
  ctx.fillStyle = '#D96B27';
  ctx.fill();

  const dataUrl = canvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = 'soniccrate-quiz-result.png';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);

  const summary = `SonicCrate Blind Audio Showdown: ${quizState.score}/${quizState.total} (${accuracy}%), Best Streak: ${quizState.bestStreak}`;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(summary).catch(() => {});
  }

  const fb = document.getElementById('quizFeedback');
  if (fb) {
    const notice = document.createElement('div');
    notice.className = 'crate-press-banner';
    notice.style.marginTop = '0.75rem';
    notice.textContent = 'Result scorecard PNG downloaded & score summary copied to clipboard.';
    fb.prepend(notice);
  }
}

/* ---------- Saved Crate Physical Spines Browser, Dig & Pressing ---------- */

function getSpineBackground(track) {
  const str = `${track.trackName || ''}-${track.artistName || ''}`;
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  const hue = hash % 360;
  return `hsl(${hue} 34% 26%)`;
}

function renderCrateView() {
  const container = document.getElementById('crateResults');
  const browserWrap = document.getElementById('crateBrowserWrap');
  const spineShelf = document.getElementById('crateSpineShelf');
  const shelfMeta = document.getElementById('crateShelfMeta');
  const selectedCard = document.getElementById('crateSelectedCard');
  if (!container) return;

  if (!savedCrate.length) {
    if (browserWrap) browserWrap.classList.add('hidden');
    container.innerHTML = '<div class="status">Crate\'s empty. Go dig.</div>';
    return;
  }

  if (selectedCrateIndex < 0 || selectedCrateIndex >= savedCrate.length) {
    selectedCrateIndex = 0;
  }

  if (browserWrap) browserWrap.classList.remove('hidden');
  if (shelfMeta) {
    shelfMeta.textContent = `Spine ${selectedCrateIndex + 1} of ${savedCrate.length} · ← / → to flip`;
  }

  if (spineShelf) {
    spineShelf.innerHTML = savedCrate
      .map((track, idx) => {
        const isSel = idx === selectedCrateIndex;
        const spineBg = getSpineBackground(track);
        const label = `${track.artistName || 'Unknown'} — ${track.trackName || 'Track'}`;
        return `
          <button
            type="button"
            class="crate-spine ${isSel ? 'is-selected' : ''}"
            style="--spine-bg:${spineBg};"
            role="option"
            aria-selected="${isSel ? 'true' : 'false'}"
            onclick="selectCrateSpine(${idx})"
            title="${escapeHtml(label)}"
          >
            <span class="crate-spine-index mono-num">${idx + 1}</span>
            <span class="crate-spine-label">${escapeHtml(track.trackName || 'Track')}</span>
          </button>
        `;
      })
      .join('');
  }

  const sel = savedCrate[selectedCrateIndex];
  if (selectedCard && sel) {
    const dur = formatDuration(sel.trackTimeMillis) || '0:30';
    selectedCard.innerHTML = `
      <div class="crate-selected-left">
        ${sel.artworkUrl100 ? `<img class="crate-selected-art" src="${escapeHtml(sel.artworkUrl100)}" alt="${escapeHtml(sel.trackName)}" referrerpolicy="no-referrer">` : '<div class="crate-selected-art"></div>'}
        <div class="crate-selected-info">
          <strong>${escapeHtml(sel.trackName || 'Track')}</strong>
          <div class="meta" style="margin:0.15rem 0 0;">${escapeHtml(sel.artistName || 'Unknown')} · ${escapeHtml(sel.collectionName || 'Single')} · <span class="mono-num">${dur}</span></div>
        </div>
      </div>
      <div class="crate-selected-actions">
        <button type="button" class="btn-primary btn-sm" onclick="triggerCardPlay(${selectedCrateIndex}, 'crateResults')">▶ Drop Needle</button>
        <button type="button" class="btn-secondary btn-sm" onclick="flipCardToLyrics(${selectedCrateIndex}, 'crateResults')">Liner Notes</button>
        <button type="button" class="btn-ghost btn-sm" onclick="toggleTrackInCrate(${selectedCrateIndex}, 'crateResults')">Remove</button>
      </div>
    `;
  }

  currentRenderedList = savedCrate;
  renderTracks(savedCrate, 'crateResults');
}

function selectCrateSpine(idx) {
  if (!savedCrate.length) return;
  selectedCrateIndex = Math.max(0, Math.min(savedCrate.length - 1, idx));
  renderCrateView();
  const activeSpine = document.querySelector('#crateSpineShelf .crate-spine.is-selected');
  if (activeSpine && typeof activeSpine.scrollIntoView === 'function') {
    activeSpine.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'nearest', inline: 'center' });
  }
}

function stepCrateSpine(delta) {
  if (!savedCrate.length) return;
  const next = (selectedCrateIndex + delta + savedCrate.length) % savedCrate.length;
  selectCrateSpine(next);
}

function digRandomRecord() {
  const pool = savedCrate.length ? savedCrate : allTracks.length ? allTracks : weeklyHitsTracks;
  if (!pool.length) return;

  const randIdx = Math.floor(Math.random() * pool.length);
  const picked = pool[randIdx];

  if (savedCrate.length && pool === savedCrate) {
    selectedCrateIndex = randIdx;
    if (!document.getElementById('view-crate').classList.contains('hidden')) {
      renderCrateView();
    }
    const targetAudio = document.querySelectorAll('#crateResults .preview-audio')[randIdx];
    const card = targetAudio ? targetAudio.closest('.track') : null;
    const btn = card ? card.querySelector('.play-btn') : null;
    if (targetAudio) {
      playSpecificAudio(targetAudio, btn, card, picked, randIdx, pool);
      return;
    }
  }

  const containerId = pool === allTracks ? 'results' : 'weeklyHitsResults';
  const audios = document.querySelectorAll(`#${containerId} .preview-audio`);
  const targetAudio = audios[randIdx];
  if (targetAudio) {
    const card = targetAudio.closest('.track');
    const btn = card ? card.querySelector('.play-btn') : null;
    currentRenderedList = pool;
    playSpecificAudio(targetAudio, btn, card, picked, randIdx, pool);
  }
}

function playAllCrate() {
  if (!savedCrate.length) return;
  renderCrateView();
  const firstBtn = document.querySelector('#crateResults .play-btn');
  if (firstBtn) firstBtn.click();
}

function clearCrate() {
  savedCrate = [];
  selectedCrateIndex = 0;
  saveCrateToStorage();
  renderCrateView();
}

function showCratePressBanner(text) {
  const banner = document.getElementById('cratePressBanner');
  if (!banner) return;
  banner.textContent = text;
  banner.classList.remove('hidden');
}

function exportCrateM3U() {
  const list = savedCrate.length ? savedCrate : allTracks;
  if (!list.length) {
    showCratePressBanner("Crate's empty. Go dig before pressing an M3U.");
    return;
  }

  const lines = ['#EXTM3U'];
  let pressedCount = 0;
  list.forEach(track => {
    if (track.previewUrl) {
      const secs = track.trackTimeMillis ? Math.round(track.trackTimeMillis / 1000) : 30;
      lines.push(`#EXTINF:${secs},${track.artistName || 'Unknown'} - ${track.trackName || 'Track'}`);
      lines.push(track.previewUrl);
      pressedCount += 1;
    }
  });

  const blob = new Blob([lines.join('\n')], { type: 'audio/x-mpegurl;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'sonic-crate-playlist.m3u';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  const stamp = `SC-2026-${String(Date.now()).slice(-4)}`;
  showCratePressBanner(`Pressed #${stamp} · ${pressedCount} tracks pressed to sonic-crate-playlist.m3u.`);
}

function exportCrateCardPNG() {
  const list = savedCrate.length ? savedCrate : allTracks.slice(0, 8);
  if (!list.length) {
    showCratePressBanner("Crate's empty. Go dig before pressing a PNG card.");
    return;
  }

  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext('2d');

  const bgGrad = ctx.createLinearGradient(0, 0, 1200, 630);
  bgGrad.addColorStop(0, '#161412');
  bgGrad.addColorStop(1, '#201D1A');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 1200, 630);

  ctx.strokeStyle = 'rgba(217, 107, 39, 0.45)';
  ctx.lineWidth = 3;
  ctx.strokeRect(28, 28, 1144, 574);

  // Header
  ctx.fillStyle = '#F29A5E';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('SONICCRATE · PRESSED VINYL CRATE CARD', 64, 82);

  ctx.fillStyle = '#F5EFE6';
  ctx.font = 'bold 44px sans-serif';
  const crateTitle = currentUser?.name ? `${currentUser.name}'s Crate` : 'Curated Vinyl Crate';
  ctx.fillText(crateTitle, 64, 138);

  const totalMs = list.reduce((acc, t) => acc + (t.trackTimeMillis || 180000), 0);
  const mins = Math.round(totalMs / 60000);
  ctx.fillStyle = '#D4C8B8';
  ctx.font = '20px monospace';
  ctx.fillText(`${list.length} Pressings · ~${mins} min runtime`, 64, 174);

  // Spine color swatch bar
  list.slice(0, 12).forEach((track, i) => {
    ctx.fillStyle = getSpineBackground(track);
    ctx.fillRect(64 + i * 32, 198, 24, 18);
  });

  // Tracklist (up to 8 lines)
  list.slice(0, 8).forEach((track, i) => {
    const y = 264 + i * 38;
    const num = i + 1 < 10 ? `0${i + 1}` : `${i + 1}`;
    ctx.fillStyle = '#F29A5E';
    ctx.font = '18px monospace';
    ctx.fillText(num, 64, y);

    ctx.fillStyle = '#F5EFE6';
    ctx.font = 'bold 20px sans-serif';
    const line = `${track.trackName || 'Track'} — ${track.artistName || 'Unknown'}`;
    ctx.fillText(line.slice(0, 56) + (line.length > 56 ? '…' : ''), 108, y);
  });

  // Decorative vinyl pressing on the right
  ctx.beginPath();
  ctx.arc(970, 315, 165, 0, Math.PI * 2);
  ctx.fillStyle = '#110F0D';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(245, 239, 230, 0.25)';
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(970, 315, 58, 0, Math.PI * 2);
  ctx.fillStyle = '#D96B27';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(970, 315, 10, 0, Math.PI * 2);
  ctx.fillStyle = '#161412';
  ctx.fill();

  ctx.fillStyle = '#A69888';
  ctx.font = '16px monospace';
  ctx.fillText('© 2026 SonicCrate · All rights reserved', 64, 578);

  const dataUrl = canvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = 'soniccrate-crate-card.png';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);

  showCratePressBanner(`Pressed shareable PNG sleeve card (${list.length} tracks) -> soniccrate-crate-card.png.`);
}

/* ---------- Keyboard Remote ---------- */

function initKeyboardRemote() {
  document.addEventListener('keydown', e => {
    const tag = (e.target && e.target.tagName) || '';
    if (
      tag === 'INPUT' ||
      tag === 'TEXTAREA' ||
      tag === 'SELECT' ||
      (e.target && e.target.isContentEditable)
    ) {
      return;
    }

    if (e.code === 'Space') {
      if (e.target && (e.target.tagName === 'BUTTON' || e.target.tagName === 'A')) return;
      e.preventDefault();
      if (!isLoggedIn()) {
        const targetSlotId = boothActiveSlotId || boothMoodTracks[0]?.slot?.id;
        if (targetSlotId) toggleBoothHook(targetSlotId);
        return;
      }
      toggleMasterPlayback();
    } else if (!isLoggedIn()) {
      return;
    } else if (e.key === 'j' || e.key === 'J') {
      playAdjacentTrack(1);
    } else if (e.key === 'k' || e.key === 'K') {
      playAdjacentTrack(-1);
    } else if (e.key === '/') {
      e.preventDefault();
      const filterEl = document.getElementById('filterInput');
      const queryEl = document.getElementById('query');
      if (filterEl && !document.getElementById('view-discover')?.classList.contains('hidden')) {
        filterEl.focus();
      } else if (queryEl) {
        queryEl.focus();
      }
    } else if (e.key === 'd' || e.key === 'D') {
      digRandomRecord();
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      const crateView = document.getElementById('view-crate');
      if (crateView && !crateView.classList.contains('hidden')) {
        e.preventDefault();
        stepCrateSpine(e.key === 'ArrowLeft' ? -1 : 1);
      }
    }
  });
}

/* ---------- Boot & Outside-Click Listeners ---------- */

document.addEventListener('click', e => {
  const wrap = document.querySelector('.account-menu-wrap');
  const popover = document.getElementById('accountPopover');
  if (wrap && popover && !popover.classList.contains('hidden') && !wrap.contains(e.target)) {
    closeAccountPopover();
  }
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    closeAccountPopover();
    const modal = document.getElementById('authModal');
    if (modal && !modal.classList.contains('hidden')) {
      closeAuthModal();
    }
  }
});

document.addEventListener('DOMContentLoaded', () => {
  applyNomoPreference();
  updateCrateCountUI();
  updateNeedleDropButtonUI();
  renderRecentlyPlayed();
  renderPocketCrate();
  initTonearmInteractions();
  initBoothScoutReactions();
  initKeyboardRemote();
  initFirebaseClient();
  verifyExistingSession();
  checkUrlVerificationLink();
  drawIdleVisualizer();
  updatePitchReadoutUI();

  const slider = document.getElementById('seekSlider');
  if (slider) {
    slider.addEventListener('input', () => {
      seekToFraction(Number(slider.value) / 100);
    });
  }
});
