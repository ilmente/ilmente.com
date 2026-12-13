# 0009. Game: Freefall, a gravity-flyer

- **Status:** Proposed (to be discussed)
- **Date:** 2026-12-12

## Context

The owner wants a game on the desktop, inspired by an old game in which a spaceship floats through space under gravity.

## Decision (draft)

- **An original game in the gravity/thrust genre:**
  - Rotate and thrust against gravity, manage inertia and fuel, and fly through caverns or around planets.
  - Our own levels, art, name and tuning. It is not a copy of an existing game.
- **Plain TypeScript and `<canvas>`:**
  - A fixed-step game loop with `requestAnimationFrame`.
  - No game engine. The game loads only when its window opens.
- **URL:** `/games/<slug>`. High scores are kept in `localStorage`.

## To discuss

Single or multiplayer, levels or endless play, controls (keyboard, touch, gamepad), and visual style.

## Name

**Freefall** (working name, 2026-12-12). The site went English only, so the first name, _Sgravitazione_ (an Italian pun on gravitation and "unloading"), was dropped. The URL will be `/games/freefall`. The owner may still pick an English name with the same cheek.
