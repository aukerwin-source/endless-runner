export const CONFIG = {
  CANVAS_WIDTH: 390,        // Basis-Breite (iPhone 14 Pro); skaliert responsiv
  CANVAS_HEIGHT: 844,
  GRAVITY: 1200,
  JUMP_VELOCITY: -600,
  DIVE_VELOCITY: 1100,      // Schnellfall ("Dive"): Betrag der Geschwindigkeit RICHTUNG aktueller Oberflaeche
  INITIAL_SPEED: 250,       // px/s Weltgeschwindigkeit
  SPEED_INCREMENT: 5,       // px/s pro Sekunde
  OBSTACLE_SPAWN_MIN: 1.2,  // Sekunden Mindestabstand
  OBSTACLE_SPAWN_MAX: 2.5,
  COIN_CHANCE: 0.4,         // Wahrscheinlichkeit Münze zwischen zwei Hindernissen
  PARTICLES_ENABLED: true,  // Performance-Flag
  SCORE_PER_SECOND: 10,
  SCORE_PER_COIN: 50,

  // ── Power-ups ──────────────────────────────────────────────────────────────
  POWERUP_SPAWN_MIN: 6,     // Sekunden zwischen Power-up-Spawn-Versuchen (min)
  POWERUP_SPAWN_MAX: 12,    // (max)
  // Effekt-Dauern in Millisekunden. shield = 0 -> haelt bis zum naechsten Treffer.
  POWERUP_DURATIONS: {
    shield:     0,
    magnet:     8000,
    double:     8000,
    slowmo:     5000,
    invincible: 6000,
  },
  MAGNET_RADIUS: 170,       // px: Münzen innerhalb dieses Radius werden angezogen
  MAGNET_PULL:   460,       // px/s: Anziehungsgeschwindigkeit
  SLOWMO_FACTOR: 0.5,       // Welt-Tempo-Faktor waehrend Zeitlupe
  SCORE_PER_SMASH: 30,      // Bonuspunkte pro im Unbesiegbar-Modus zerstoertem Hindernis

  // ── Welten (Score-Schwellen) ────────────────────────────────────────────────
  // Reihenfolge nach `from` aufsteigend. Ab `gravityFlip: true` erscheinen
  // Flip-Portale und Decken-Hindernisse. speedMul multipliziert die Weltgeschwindigkeit.
  WORLDS: [
    { name: 'Neon City', from: 0,    bg: 0x0a0a1a, accent: 0x00d9ff, horizon: 0x0f3460, speedMul: 1.0,  gravityFlip: false },
    { name: 'Skyfall',   from: 500,  bg: 0x180a2e, accent: 0xb15cff, horizon: 0x2a1a4a, speedMul: 1.15, gravityFlip: true  },
    { name: 'Inferno',   from: 1200, bg: 0x280a0a, accent: 0xff6a3c, horizon: 0x4a1a0a, speedMul: 1.32, gravityFlip: true  },
    { name: 'Void',      from: 2200, bg: 0x05140f, accent: 0x33ffaa, horizon: 0x0a2a1f, speedMul: 1.5,  gravityFlip: true  },
  ],

  // ── Gravity-Flip ──────────────────────────────────────────────────────────────
  FLIP_PORTAL_CHANCE: 0.45,     // Chance auf ein Flip-Portal nach einem Hindernis (nur Flip-Welten)
  CEILING_OBSTACLE_CHANCE: 0.4, // Anteil der Hindernisse, die in Flip-Welten an der Decke haengen
};
