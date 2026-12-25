# Draw & Guess — Full-Stack Multiplayer Skribbl.io Clone

A real-time multiplayer drawing and guessing game built with the **MERN stack** (MongoDB, Express.js, React.js, Node.js), **Socket.IO**, **HTML5 Canvas API**, **Tailwind CSS**, and **Vite**.

Players can create public or private rooms with custom settings, invite friends via room code or shareable link, take turns drawing secret words in real time, guess via chat with smart letter hints and close-guess feedback, earn dynamic speed-based points, and compete on a live leaderboard.

---

## Features Implemented

### Core Multiplayer & Game Flow (Must Have)
- **Create Room** with host-configurable settings:
  - Max players: `2–20`
  - Rounds: `2–10`
  - Draw time: `15–240` seconds
  - Word choices per turn: `1–5`
  - Hints: `0–5` or disabled
  - Public or Private room visibility
- **Join Room** via 6-character room code or shareable invitation link (`/join/:roomCode`) with live availability validation
- **Lobby** showing connected players, avatars/emojis, host badge, ready status, copyable code & invite link, and **host-only Start Game** (requires ≥ 2 connected players)
- **Turn-Based Drawing** where every player gets a turn to draw each round
- **Real-Time HTML5 Canvas Sync** using normalized (`0–1`) stroke coordinates over Socket.IO (mouse + touch support, quadratic smoothing)
- **Drawing Toolbar** (drawer-only, enforced on server and client): Brush, Eraser, 16-color palette + custom color picker, 4 brush sizes, Undo last stroke, Clear canvas
- **Word Selection** with 1–5 random word choices per turn (auto-selects if timer expires)
- **Guessing & Anti-Cheat Scoring** computed strictly on the server:
  - First/faster correct guesses earn more points (`base + time bonus`)
  - Later correct guesses earn stepped-down points
  - Drawer earns points for each correct guess (plus bonus if everyone guesses)
  - Duplicate scoring and drawer self-guessing are blocked
  - Secret word is **never** sent to guessers before the round ends
- **Live Leaderboard & Game Over Screen** with Top 3 podium, final rankings, winner celebration, Play Again (host), and Return to Home

### Enhanced Features (Should Have & Nice to Have)
- **Automated Letter Hints** revealed progressively over the draw timer
- **Word Modes**: `Normal`, `Hidden`, and `Combination`
- **7 Categorized Word Packs** (`Animals`, `Objects`, `Food`, `Sports`, `Places`, `Technology`, `Movies & Entertainment`) plus optional host **custom words**
- **Close-Guess Feedback** using Levenshtein distance (`"word" is very close!`, shown privately to the guesser)
- **Post-Guess Chat Isolation**: players who already guessed chat only with other winners and the drawer so they cannot spoil the word
- **Public Rooms Browser** on the Home Page
- **Host Moderation**: Kick players from lobby or game
- **Canvas Snapshot Sync**: late-joining or reconnecting players immediately receive the current canvas state
- **Optional Sound Effects** (Web Audio API with mute toggle — no external audio assets needed)
- **Graceful Database Fallback**: persists `Player`, `Room`, and `GameHistory` to MongoDB via Mongoose when `MONGODB_URI` is connected, and stays playable in-memory if MongoDB is temporarily unavailable locally

### Not Implemented (from Nice-to-Have list)
- **Votekick** (host kick is implemented instead)
- **Permanent Ban list across sessions** (kicked players are blocked from rejoining that specific room instance)
- **Multiple languages for word list** (English word bank only)
- **Spectator-only mode & drawing replay timeline**

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18, Vite, JavaScript, Tailwind CSS, React Router DOM, Lucide React |
| Drawing Canvas | Native HTML5 Canvas API (HiDPI, normalized coordinates, pointer/touch events) |
| Backend | Node.js, Express.js, dotenv, cors |
| Real-Time | Socket.IO v4 (WebSocket + polling fallback) |
| Database | MongoDB + Mongoose (`Player`, `Room`, `GameHistory` models) |

---

## Project Structure

```text
draw-and-guess/
├── backend/
│   ├── src/
│   │   ├── classes/          # OOP game engine
│   │   │   ├── Player.js
│   │   │   ├── Game.js
│   │   │   ├── Room.js
│   │   │   ├── RoomManager.js
│   │   │   └── MessageHandler.js
│   │   ├── config/           # env, db, scoring constants
│   │   ├── controllers/      # REST controllers
│   │   ├── middleware/       # 404 & error handlers
│   │   ├── models/           # Mongoose schemas (Player, Room, GameHistory)
│   │   ├── routes/           # REST API routes
│   │   ├── services/         # wordService, persistenceService
│   │   ├── sockets/          # Socket.IO server & event handlers
│   │   ├── utils/            # codeGenerator, validators
│   │   └── server.js         # Entrypoint
│   ├── .env
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/       # Navbar, Avatar, CreateRoomModal, GameHeader, DrawingCanvas, DrawingToolbar, PlayerList, ChatPanel, ToastContainer
│   │   ├── context/          # GameContext (Socket.IO + session state)
│   │   ├── hooks/            # useCanvasDrawing, useSound
│   │   ├── pages/            # HomePage, JoinRoomPage, LobbyPage, GamePage, GameOverPage
│   │   ├── services/         # REST API client
│   │   ├── socket/           # Socket.IO client setup
│   │   ├── utils/            # constants, avatars
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env
│   ├── index.html
│   ├── tailwind.config.js
│   ├── vite.config.js
│   └── package.json
├── render.yaml               # Render Blueprint deployment config
└── README.md
```

---

## Architecture Overview

1. **OOP Server-Authoritative Engine (`backend/src/classes/`)**
   - `RoomManager` maintains active rooms and maps `socket.id → { roomCode, playerId }`.
   - `Room` owns participant state, host privileges, sanitized settings, kick list, broadcasting, and host reassignment on disconnect.
   - `Game` manages the state machine (`lobby` → `choosing_word` → `drawing` → `round_end` → `game_over`), turn order, timers, hint scheduling, stroke history (`strokes[]` + `activeStroke`), and scoring.
   - `MessageHandler` enforces rate limiting, guess vs. chat routing, duplicate/drawer guess prevention, and close-guess private hints.
2. **Efficient Drawing Synchronization**
   - Pointer/touch points are normalized into `0..1` coordinates against a logical `800×500` canvas.
   - Clients emit lightweight `draw_start`, `draw_move` (throttled ~60Hz), and `draw_end` events instead of base64 screenshots.
   - The server validates that the sender is the active drawer, appends to the in-memory stroke list, and broadcasts `draw_data` to the entire room.
   - Undo pops the last stroke and emits `draw_undo`; clear empties the list and emits `canvas_clear`. Reconnecting/late-joining clients receive `canvas_sync`.
   - Raw drawing movements are **not** stored in MongoDB to avoid unnecessary database write amplification.
3. **Word-Matching Logic (`backend/src/services/wordService.js`)**
   - Guesses and secret words are normalized with `.toLowerCase().trim().replace(/\s+/g, ' ')`.
   - Exact matches trigger scoring and public `guess_result` notifications.
   - Near matches within a length-scaled Levenshtein edit distance trigger a private `"<guess>" is very close!` warning only to the guessing player.
4. **Multi-Tab Friendly Identity**
   - Player ID, name, and avatar are stored in `sessionStorage` so you can test multiple independent players in separate tabs or windows of the same browser.

---

## Socket.IO Events Reference

### Room & Lobby
| Event | Direction | Description |
| --- | --- | --- |
| `create_room` | Client → Server | Create room with `{ hostName, playerId, avatar, settings }` |
| `join_room` | Client → Server | Join/reconnect to room with `{ roomCode, playerName, playerId, avatar }` |
| `leave_room` | Client → Server | Explicitly leave current room |
| `toggle_ready` | Client → Server | Toggle ready status in lobby |
| `kick_player` | Client → Server | Host-only player removal |
| `start_game` | Client → Server | Host-only game start (requires ≥ 2 players) |
| `play_again` | Client → Server | Host-only reset back to lobby after game over |
| `player_joined` | Server → Clients | Broadcast updated player list and host ID |
| `player_left` | Server → Clients | Broadcast player departure and updated list |
| `room_reset` | Server → Clients | Room reset to lobby for a rematch |
| `kicked` | Server → Client | Notify kicked player |

### Game State
| Event | Direction | Description |
| --- | --- | --- |
| `game_state` | Server → Client | Per-viewer game snapshot (hides `word` from guessers) |
| `round_start` | Server → Client | New turn (`wordOptions` sent **only** to the drawer) |
| `word_chosen` | Client → Server | Drawer picks one of the offered words |
| `timer_tick` | Server → Clients | Authoritative server countdown update |
| `hint_update` | Server → Client | Updated masked hint (drawer keeps seeing full word) |
| `round_end` | Server → Clients | Reveals secret word, round gains, scores, next drawer |
| `game_over` | Server → Clients | Final winner and leaderboard |

### Drawing
| Event | Direction | Description |
| --- | --- | --- |
| `draw_start` | Client → Server | Drawer starts stroke `{ x, y, tool, color, size }` |
| `draw_move` | Client → Server | Drawer continues stroke `{ x, y }` |
| `draw_end` | Client → Server | Drawer finishes stroke |
| `draw_data` | Server → Clients | Broadcast stroke segment to all clients in room |
| `canvas_clear` | Bidirectional | Drawer clears canvas; server broadcasts |
| `draw_undo` | Bidirectional | Drawer undoes last stroke; server broadcasts updated stroke stack |
| `request_canvas_sync` / `canvas_sync` | Client ↔ Server | Sync current strokes for late-joiners/reconnects |

### Chat & Guessing
| Event | Direction | Description |
| --- | --- | --- |
| `guess` | Client → Server | Submit an explicit guess |
| `chat` | Client → Server | Send chat message (auto-evaluated as guess during active drawing) |
| `guess_result` | Server → Clients/Client | Broadcast correct guess, or private incorrect/close result |
| `chat_message` | Server → Clients | Broadcast chat, system, close-guess, or correct-guess notification |

---

## REST API Endpoints

- `GET /api/health` — Server status, MongoDB state, and active room count
- `GET /api/words/categories` — Available word categories and counts
- `GET /api/rooms/public` — List open public rooms
- `GET /api/rooms/:roomCode` — Validate room code and fetch summary
- `POST /api/rooms` — Create a room via REST
- `GET /api/history` — Fetch recent completed games (from MongoDB when connected)

---

## Environment Variables

### Backend (`backend/.env`)
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/draw-and-guess
CLIENT_URL=http://localhost:5173
```
*(In production, `CLIENT_URL` can be a comma-separated list of allowed frontend origins.)*

### Frontend (`frontend/.env`)
```env
# Leave empty in local development to use Vite's dev proxy
VITE_API_URL=
VITE_SOCKET_URL=

# Set both in production to your Render backend URL:
# VITE_API_URL=https://your-backend-service.onrender.com
# VITE_SOCKET_URL=https://your-backend-service.onrender.com
```

---

## Local Development Setup

### Prerequisites
- Node.js `>= 18`
- npm `>= 9`
- MongoDB (local service or MongoDB Atlas URI — optional for quick local testing thanks to in-memory fallback)

### 1. Install Dependencies
```bash
cd backend
npm install

cd ../frontend
npm install
```

### 2. Configure Environment Files
Copy `.env.example` to `.env` inside `backend/` (and update `MONGODB_URI` if using MongoDB Atlas).

### 3. Run Both Servers
In terminal 1 (Backend):
```bash
cd backend
npm run dev
```

In terminal 2 (Frontend):
```bash
cd frontend
npm run dev
```

Open `http://localhost:5173` in two or more browser tabs/windows to play locally!

---


## Deployment

The application is deployed using **Render for the backend** and **Vercel for the frontend**.

### Backend – Render
1. Deploy the backend by connecting the GitHub repository to [Render](https://render.com/).
2. Set the Root Directory to `backend`.
3. Build Command: `npm install`
4. Start Command: `npm start`
5. Configure the required environment variables:

```env
NODE_ENV=production
MONGODB_URI=your_mongodb_connection_string
CLIENT_URL=https://draw-and-guess-three.vercel.app/
```

### Frontend – Vercel
1. Import the GitHub repository into [Vercel](https://vercel.com/).
2. Set the Root Directory to `frontend`.
3. Build Command: `npm run build`
4. Output Directory: `dist`
5. Configure the environment variables:

```env
VITE_API_URL=https://socket-io-8zjz.onrender.com
VITE_SOCKET_URL=https://socket-io-8zjz.onrender.com
```

Both services communicate through REST APIs and Socket.IO for real-time multiplayer gameplay.

### Live Application
- **Frontend:** https://draw-and-guess-three.vercel.app/
- **Backend:** https://socket-io-8zjz.onrender.com

---

## Testing Checklist

- Create public & private rooms with custom settings
- Join via room code and via `/join/:roomCode` invite link
- Verify duplicate name rejection and invalid/full room errors
- Verify only the host can start the game and requires ≥ 2 players
- Verify word choices are sent only to the drawer and secret word is hidden from guessers
- Verify drawing sync, eraser, brush size/color, undo, and clear (and server blocks non-drawers)
- Verify guessing (wrong, close, correct, duplicate, drawer self-guess prevention)
- Verify live scoring, countdown timer, hint reveals, round transitions, and game over podium
- Verify disconnect handling (drawer disconnect ends turn, host disconnect reassigns host)
