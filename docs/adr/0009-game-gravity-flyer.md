# 0009. Game: Sgravitazione, a gravity-flyer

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

**Sgravitazione**, chosen by the owner on 2026-12-12. It sounds like _gravitazione_ ("gravitation"), but _sgravarsi_ means "to unload": giving birth, or a big dump. The URL is `/games/sgravitazione`. (Earlier working name: Gravitazione.)
