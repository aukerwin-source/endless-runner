export const CONFIG = {
  CANVAS_WIDTH: 390,        // Basis-Breite (iPhone 14 Pro); skaliert responsiv
  CANVAS_HEIGHT: 844,
  GRAVITY: 1200,
  JUMP_VELOCITY: -600,
  INITIAL_SPEED: 250,       // px/s Weltgeschwindigkeit
  SPEED_INCREMENT: 5,       // px/s pro Sekunde
  OBSTACLE_SPAWN_MIN: 1.2,  // Sekunden Mindestabstand
  OBSTACLE_SPAWN_MAX: 2.5,
  COIN_CHANCE: 0.4,         // Wahrscheinlichkeit Münze zwischen zwei Hindernissen
  PARTICLES_ENABLED: true,  // Performance-Flag
  SCORE_PER_SECOND: 10,
  SCORE_PER_COIN: 50,
};
