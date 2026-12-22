# Kamar 13 — Lantai yang Dihapus

An original point-and-click escape-room game for the make.fun bounty
**best-escape-room-game-20261221-1600** ("Make the best escape room game").

[![make.fun](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600)
[![Rank](https://make.fun/badge/best-escape-room-game-20261221-1600/tulankganteng/best-escape-room-game-20261221-1600/rank.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600)
[![Reward](https://make.fun/badge/best-escape-room-game-20261221-1600/tulankganteng/best-escape-room-game-20261221-1600/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600)

## The game

You wake at **02.13** in room 13 of the old Hotel Melati. The door is locked
from outside, the lift only stops at a floor that was deleted from the
blueprint, and the rain has not stopped since yesterday. One dense,
hand-drawn room (SVG/CSS: rain on the balcony glass, a flickering lamp, a
slow ceiling fan, a shadow that passes outside) and one chained puzzle line
where every answer unlocks the next question:

- **The stopped clock** — 02.13 is not a time, it is an address: the mini
  safe's code, and inside it the drawer key.
- **The dead flashlight** — a battery hiding in the TV remote turns it into
  a UV torch that reads writing in the bathroom mirror's steam.
- **The pipes** — knock them in the order the mirror gives you, the water
  remembers its way home, and a small key washes into the floor drain.
- **The wardrobe** — a yellow raincoat and a floor-13 card, left behind by
  the previous occupant.
- **The balcony panel** — wear the coat, insert the card, and throw the
  main breaker at the exact moment lightning strikes.

Plus: an inventory bar (click an item, then its target; combine items by
clicking each other), zoom panels for the safe, mirror and electrical
panel, graded 3-level hints that cost you stars, a timer, a 1–3 star score,
procedural WebAudio (rain, thunder, pipe knocks, a crackly dangdut radio)
with a mute button, and **two endings** — escape by lift, or find the old
photo behind the painting first for the secret ending.

Completable in 5–8 minutes, no dead-ends whatever order you click in,
every item gets used. No libraries, no network requests, works offline.

Open `game/index.html` in desktop Chrome, or run `node serve.ts`.
