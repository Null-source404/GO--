# iTunes Search CLI / App (SonicCrate)

A lightweight, fast media search and music discovery studio built in Go that interfaces with Apple's public iTunes Search API, Apple's Top Songs RSS Chart, and LRCLIB's synced lyrics catalog. Built to explore Go's concurrency (`sync.WaitGroup` goroutines), strict typing, session authentication, and zero-dependency compilation.

![SonicCrate Sampling Booth & Claim Pass Preview](Song/screenshot-2026-12-14.png)

## Features

- **Warm Analog Listening Room, Record Shop Counter Bar & Un-Squeezed Layout:**
  - **Warm Analog Palette & Typography:** Built on flat CSS variables (`--bg: #161412`, `--surface: #201D1A`, `--accent: #D96B27`, `--sage: #5C7A52`, `--gold: #C6923A`) with warm dark scrollbars, editorial `Fraunces` serif brand and section headings paired with `Plus Jakarta Sans` UI copy and `JetBrains Mono` (`tabular-nums`) for timecodes and pitch readouts, `>= 4.5:1` contrast, `:focus-visible` outlines, and full `prefers-reduced-motion` + explicit **`nomo`** reduced-motion toggle (`?nomo=1` or persistent `nomo` button).
  - **Record Shop Counter Bar (Single-Row Top Nav):** Features the `Fraunces` serif brand mark (`SonicCrate`), five core views (`Discover`, `Weekly Picks`, `Lyrics Studio`, `Blind Quiz`, `Saved Crate (N)` with monospace badge), and a single compact top-right account/mode action (`Claim Booth Pass` in Guest Mode or `<Name> · Full Song` / `<Name> · Verify` for members). Secondary utilities—email verification actions, **Export Crate (.m3u)**, **Press Crate Card (PNG)**, **`nomo` Motion Toggle**, and **Sign Out**—live quietly inside a click-to-open `#accountPopover` rather than loud stacked top banners, backed by bottom-right toast notifications (`#studioToast`).
  - **Airier Discovery & Crate Grid (`Sleeves` / `Rows` + Crate Chips + Fresh Shuffled Catalog):** Every app open or refresh populates the catalog with a freshly shuffled 20-track multi-artist crate drawn from rotated discovery seeds (never repeating the same static artist list, with an on-demand **↻ Shuffle Crate** button). Generously spaced grid (`minmax(260px, 1fr)`, `28px` gaps) features tactile `84x84` record sleeves, state-driven peeking vinyl discs (sliding out only when active/playing/hovered), **Crate Filter Chips** (`All`, `In Crate`, `Playable`), `title-asc` / default / `duration` / `year-desc` sorting, single primary play targets (cover & title + `Play`/`Pause` pill), clean `Artist · Year · Duration` metadata, compact crate bookmark button, subtle hover/focus actions (`Lyrics`, `Artist`, `iTunes ↗`), 3D sleeve liner-note flips, and a crisp `Rows` density mode.
  - **Side-by-Side Split Lyrics Reader & 2-Column Lyrics Studio:** Open the in-place **Split Lyrics** reader next to catalog results, or switch to **Lyrics Studio** (`2-Col Sheet` / `1-Col Synced`) with instant line filtering, live playback highlighting, and click-to-seek LRC timestamps.
- **Gated & Shuffled 3-Record Sampling Booth + Expressive Booth Scout (Guest Mode):**
  - **Catalog Gated Behind the Booth:** Signed-out guests enter the dedicated **3-Record Sampling Booth** while the 20-track catalog, search/filter bars, and full deck stay locked until sign-up or sign-in.
  - **Shuffled Cuts on Every Open & Refresh:** Rather than showing the same three records on every load, the booth draws from a 6-mood curated pool (`Warm Analog Groove`, `Late-Night Synth / Soul`, `Upbeat Rhythm`, `Velvet Jazz-Hop`, `Midnight Disco & Funk`, `Sun-Faded Indie`), excludes the immediately prior session's tracks, and lets guests re-roll anytime with **↻ Shuffle Cuts**.
  - **15-Second Needle-Lift Hooks:** Auditioning a mood sleeve spins the live booth platter (`0:00 / 0:15`), builds into a smooth fade at `13.2s`, lifts the tonearm (`-30deg`) at `0:15`, and swaps the card overlay to **`Claim Booth Pass`** (with `Replay 15s`).
  - **3-Track Pocket Crate Carryover:** Guests can pocket up to `3` sampled sleeves into a temporary **Pocket Crate (`0 / 3`)** that automatically transfers into their persistent **Saved Crate** the moment they join or sign in.
  - **Booth Scout Mascot with Privacy Reaction:** Paired with the **Claim Booth Pass / Sign In** card, an inline SVG headphone scout tracks cursor movement across the booth and smoothly raises its hands over its eyes whenever the password field receives focus.
- **Balanced Flex Listening Deck, Honest Pitch Control & Collapsible Session Log:**
  - **Dual-Mode Deck (`Studio Audio` vs. `Official Video`):** Balanced flex stage (`flex: 1 1 380px`, `max-width: 440px`) toggling seamlessly between the reactive vinyl platter (state-driven spin rate, album-art label, and draggable tonearm) and the embedded full-song YouTube video stage, with `⏮ Prev` / `Next ⏭` and card states synchronized across Discover, Weekly Picks, and Saved Crate.
  - **Honest Speed-Rate Control & Dynamic Tinting:** Hardware pitch selector (`0.85x Slowed`, `1.00x Studio`, `1.18x Fast`) drives true HTML5 speed & platter spin in `Studio Audio` mode, and cleanly disables itself with an explicit status note when switched to `Official Video` mode. Deck glow cross-fades to colors sampled from the active album artwork, with a dual-layer playback-time visualizer, optional needle-drop toggle, and keyboard remote (`Space`, `j`/`k`, `/`, `d`, `←`/`→`).
  - **Collapsible Session Log Underneath:** `Played This Session` sits neatly underneath the Listening Deck behind a compact accordion toggle (`collapsed` by default when empty, expanding up to `10` session spins).
- **Weekly Recommendations (`/recommendations` — User Activity + Weekly Global Hits):**
  - **Based on Your Activity (`For You`):** Tracks your searches, recently played songs, artist deep-dives, and saved crate genres to concurrently fetch personalized weekly song recommendations with clear match reasons, excluding songs already played this session.
  - **Weekly Global Hits (`Weekly Hits`):** Concurrently fetches this week's top charting songs from Apple's iTunes Top Songs feed alongside your personal radar.
- **Member Full Songs & Artist Career Timeline (1995–2016):**
  - **Studio Fade Envelope & Full Playback:** Sampled booth hooks and audio streams apply gentle fade-in/fade-out envelopes, while signed-in members unlock the full 20-track catalog, full-length playback, and real track durations.
  - **Artist Decade Timeline (`/artist`):** Inspecting any artist maps their studio releases across an interactive horizontal career axis (`1995` to `2016`, auto-expanding for earlier/later releases) above fixed-aspect album cards.
- **Saved Crate Spines Browser, Pressing & Game-Show Blind Audio Quiz:**
  - **Physical Crate Spines & Pressing:** Browse saved records standing upright like colored vinyl spines with `←` / `→` navigation, press `d` (or **Dig Random**) to pull a surprise spin, press **Press M3U** for catalog-stamped playlists, or export a `1200x630` **Crate PNG** card.
  - **Blind Audio Showdown:** Mystery album artwork progressively sharpens from blurred to clear over a 30-second countdown ring, tracks current and best streaks, and exports a shareable PNG scorecard.
- **Hardened Session & Upstream Security:** Uses `bcrypt` password hashing, signed 7-day `JWT` Bearer tokens, timing-safe email verification token comparison, rate-limited auth/stream endpoints, bounded TTL caches, `helmet` security headers, and strict upstream URL host/IP validation on `/stream`.

### Member Listening Room, Saved Crate Spines & Vinyl Deck

![SonicCrate Member Listening Room, Saved Crate Spines & Dual-Mode Vinyl Deck](Song/screenshot-listening-room-2026-12-14.png)

## Tech Stack

- **Backends:** Go (1.20+ with `golang-jwt/jwt/v5`, `x/crypto/bcrypt`, `x/time/rate`) & Node.js Express (`server.js` with `bcryptjs`, `jsonwebtoken`, `helmet`, `express-rate-limit`, `node-cache`, `cors`)
- **APIs & Cloud Services:** Apple iTunes Search API, Apple iTunes Top Songs RSS Feed, LRCLIB Synced Lyrics API, Firebase Authentication (Email/Password Verification Links & Google Sign-In), Cloud Firestore, YouTube IFrame JS API & Concurrent `oEmbed` Verifier
- **UI / Library:** HTML5 / CSS3 / Vanilla JS Studio Client (Web Audio API, Canvas 2D Visualizer & PNG Card Exporter, CSS 3D Sleeve Flips)

## Architecture & Code Highlights

```text
SonicCrate/
├── Song/
│   ├── client/
│   │   ├── index.html               # Record Shop Counter Bar + #accountPopover, Gated 3-Record Guest Sampling Booth
│   │   │                            # with inline SVG Booth Scout & Pocket Crate, Member Workspace with Crate Chips,
│   │   │                            # Dual-Mode Flex Listening Deck + Collapsible Session Log, Split Lyrics,
│   │   │                            # Weekly Picks, Lyrics Studio, Game-Show Blind Quiz, Crate Spines
│   │   ├── index.css                # Warm Analog tokens, Fraunces + Plus Jakarta Sans + JetBrains Mono,
│   │   │                            # dark scrollbars, 260px+ sleeve grid (28px gap), 3D sleeve flips,
│   │   │                            # reactive vinyl/tonearm/booth animations + :root.nomo reduced-motion
│   │   └── script.js                # 15s needle-lift Sampling Booth + 3-pick Pocket Crate carryover,
│   │                                # Booth Scout eye/hand reactions, nomo toggle, synced prev/next queues,
│   │                                # honest audio/video pitch gating, visualizer, crate spines & Firebase Auth
│   ├── server/
│   │   └── main.go                  # Go HTTP server, concurrent Search/Recommendations/Artist/Lyrics,
│   │                                # bcrypt + JWT auth (/auth/*), rate limiting, SSRF host validation,
│   │                                # and concurrent Full-Track resolver (/fulltrack)
│   ├── go.mod                       # Go module definition
│   ├── screenshot-2026-12-14.png    # Guest Sampling Booth & Claim Pass interface preview
│   └── screenshot-listening-room-2026-12-14.png # Member Listening Room, Saved Crate Spines & Vinyl Deck preview
├── server.js                        # Node.js Express backend (bcrypt, JWT, helmet, rate-limit, node-cache, SSRF checks)
├── package.json                     # Node.js dependencies & scripts (start, dev, build, lint)
├── .env.example                     # Safe environment variable template (no real keys committed)
├── .gitignore                       # Excludes firebase-applet-config.json, .env*, keys, and users.json
├── firebase-blueprint.json          # Firestore schema blueprint (UserProfile & isolated UserPrivateInfo)
├── firestore.rules                  # Hardened Zero-Trust Firestore security rules
└── README.md
```

### Credential & Public Repository Security

- **Zero Exposed Secrets in Version Control:** All Firebase configuration files (`firebase-applet-config.json`, `**/firebase-applet-config.json`, `firebase_applet_config.xml`), `.env` files, service account keys, and local user session stores (`users.json`) are excluded via `.gitignore` and never stored in `Song/client/` or hardcoded in client HTML/JS files.
- **Environment Variable Support (`.env.example`):** Copy `.env.example` to `.env` (or export `FIREBASE_API_KEY`, `FIREBASE_PROJECT_ID`, `FIREBASE_AUTH_DOMAIN`, `FIREBASE_APP_ID`, `FIREBASE_FIRESTORE_DATABASE_ID`) to inject Firebase credentials at runtime via `/api/firebase-config`. If no Firebase credentials are provided in a public clone, the app automatically falls back to built-in `/auth/register`, `/auth/login`, and `/auth/verify` flows without crashing.
- **Account & Proxy Protections:** Passwords are salted and hashed with `bcrypt` (`users.json` written with `0600` owner-only permissions), sessions use signed `JWT` tokens, email verification uses constant-time token comparison, `/auth/*` and `/stream` are rate-limited, and `/stream` validates upstream hosts against an explicit allowlist while blocking private/loopback IPs.

### Server Endpoints (`server.js` & `Song/server/main.go`)

| Endpoint | Method | Auth | Description |
| :--- | :--- | :--- | :--- |
| `/search?q=<query>` | `GET` | Public | Queries iTunes Search API and normalizes track metadata + 600x600 artwork concurrently. |
| `/recommendations?artists=<a>&genres=<g>` | `GET` | Public | Builds personalized activity picks (`forYou`) and fetches Apple's Top Songs chart (`weeklyHits`). |
| `/artist?name=<artist>` | `GET` | Public | Fetches top tracks and studio albums simultaneously. |
| `/lyrics?track=<t>&artist=<a>` | `GET` | Public | Fetches time-synced LRC and plain lyrics from LRCLIB. |
| `/auth/register` | `POST` | Public | Rate-limited registration (`bcrypt` hash), generates an email verification acknowledgment link (`/?verifyToken=...&email=...`), and returns a signed JWT Bearer token. |
| `/auth/login` | `POST` | Public | Rate-limited `bcrypt` authentication returning a signed JWT Bearer token + verification status. |
| `/auth/firebase-sync` | `POST` | Public | Syncs a Firebase-authenticated user (`uid`, `name`, `email`, `emailVerified`) with the backend session and returns a verification acknowledgment link if unverified. |
| `/auth/verify` | `GET` | Public | Timing-safe verification of an email acknowledgment link (`?verifyToken=<t>&email=<e>`) to confirm account creation. |
| `/auth/me` & `/auth/logout` | `GET`/`POST` | Bearer | Validates the signed JWT or acknowledges client sign-out. |
| `/api/firebase-config` | `GET` | Public | Serves runtime Firebase initialization config from environment variables (or local gitignored config) without committing credentials to version control. |
| `/fulltrack?track=<t>&artist=<a>` | `GET` | Bearer | Protected endpoint that verifies and caches embeddable full-length YouTube track IDs. |
| `/stream?track=<t>&artist=<a>` | `GET` | Bearer/Public | Rate-limited, allowlist-validated same-origin audio stream proxy with range request support (`Accept-Ranges: bytes`). |

### JSON Response Mapping
The iTunes API returns mixed-type, optional fields. Go's strict struct tagging ensures predictable memory layout and safe fallback handling:

```go
type Track struct {
	TrackID          int64   `json:"trackId"`
	ArtistID         int64   `json:"artistId"`
	CollectionID     int64   `json:"collectionId"`
	TrackName        string  `json:"trackName"`
	ArtistName       string  `json:"artistName"`
	PreviewURL       string  `json:"previewUrl"`
	ArtworkURL100    string  `json:"artworkUrl100"`
	ArtworkURL600    string  `json:"artworkUrl600"`
	TrackViewURL     string  `json:"trackViewUrl"`
	CollectionName   string  `json:"collectionName"`
	PrimaryGenreName string  `json:"primaryGenreName,omitempty"`
	TrackTimeMillis  int64   `json:"trackTimeMillis,omitempty"`
	ReleaseDate      string  `json:"releaseDate,omitempty"`
	TrackPrice       float64 `json:"trackPrice,omitempty"`
	Currency         string  `json:"currency,omitempty"`
	RecReason        string  `json:"recReason,omitempty"`
}
```

## Quick Start

### Prerequisites
- **Node.js 20+** (recommended for running `server.js`) **or Go 1.20+** (for `Song/server/main.go`).

### Installation & Run (Node.js — Recommended)

1. **Clone the repository and install dependencies:**

```bash
git clone https://github.com/Null-source404/GO--.git
cd GO--
npm install
```

2. **Start the server:**

```bash
npm start
```

3. **Open the application in your browser:**
   - Visit **http://localhost:3000**
   - **Shuffled Guest Sampling Booth & Claim Pass:** Spin 15-second needle-lift hooks across three freshly shuffled mood sleeves (or hit **↻ Shuffle Cuts** to re-roll), pin up to `3` tracks to your **Pocket Crate**, and claim your **Booth Pass** to unlock the 20-track catalog, full-length playback, and Official Video mode.
   - **Discover, Crate Chips & Split Lyrics:** Switch between **Sleeves** and **Rows**, filter with **All / In Crate / Playable**, or click **Lyrics** on any card to open the **Side-by-Side Split Lyrics Reader**.
   - **Weekly Picks & 2-Column Lyrics Studio:** Explore personalized activity picks alongside **Weekly Global Hits**, or open **Lyrics Studio** for filterable, click-to-seek synced lyrics.

### Alternative: Run the Go Backend

1. **Navigate to the Go server directory and start:**

```bash
cd GO--/Song/server
go run main.go
```

2. **Visit `http://localhost:8080`**, or query tracks directly from the CLI:

```bash
go run main.go -q "Daft Punk"
```

3. **Build a standalone executable binary:**

```bash
go build -o itunes-search main.go
./itunes-search
```

## License
MIT
