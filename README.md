# Dimatulac Family Reunion — Christmas Bunutan

A responsive, festive Christmas Secret Santa ("Bunutan") web app for the Dimatulac Family Reunion with real-time multi-phone **Supabase** cloud sync.

## Features
- **3-Step Frictionless Login:** Select Group (`Adults` / `Kids`) → Select Family → Select Name (no email or password required).
- **Strict Constrained Pairing Engine:** Zero self-draws, strict same-family exclusion, strict Adults/Kids separation, and verified 1-to-1 bijection via MRV backtracking solver.
- **Personal 4-Digit PIN Lock:** Each family member sets their own secret 4-digit PIN (hashed) when drawing so nobody else can peek at their match while they can return anytime to re-check.
- **Suspense Raffle Drumroll & Sound Effects:** Animated 2-second name spin with Web Audio festive chimes (plus Mute toggle) and celebratory confetti.
- **One-Tap Keepsake Ticket (PNG):** High-resolution downloadable Christmas Bunutan ticket.
- **Real-Time Multi-Phone Sync (Supabase):** Atomic per-participant draw claims and live progress sync across all devices.
- **Organizer Panel (Double-Locked):** Live progress board, spoiler-protected Master List toggle, Shuffle/Reset All Pairings, Unlock/Reset forgotten PINs, and JSON/CSV backup export.

## Deploy to Railway
1. Connect this GitHub repository in [Railway](https://railway.app).
2. Railway automatically detects `package.json` and runs `npm start` (`node server.js` listening on `$PORT`).
3. Healthcheck endpoint is available at `/health`.

## Local Development
```bash
npm start
# or run the solver test suite:
npm test
```
