import { CONFIG } from './config/gameConfig.js';
import { BootScene } from './scenes/BootScene.js';
import { StartScene } from './scenes/StartScene.js';
import { GameScene } from './scenes/GameScene.js';
import { GameOverScene } from './scenes/GameOverScene.js';

/**
 * Berechnet die optimale Canvas-Groesse fuer das aktuelle Viewport,
 * sodass das Spiel responsiv im Hochformat skaliert ohne horizontales Scrollen.
 * Der Canvas behält das originale Seitenverhältnis bei und wird zentriert.
 */
function getScaleConfig() {
  return {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: CONFIG.CANVAS_WIDTH,
    height: CONFIG.CANVAS_HEIGHT,
    // Minimale/maximale Breite für iPhone-Hochformat (375–430 px)
    min: {
      width: 320,
      height: 568,
    },
    max: {
      width: 430,
      height: 932,
    },
  };
}

const phaserConfig = {
  type: Phaser.AUTO,             // WebGL falls verfügbar, sonst Canvas (Safari-Fallback)
  backgroundColor: '#1a1a2e',
  fps: {
    target: 60,
    forceSetTimeOut: false,      // requestAnimationFrame bevorzugt
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { y: CONFIG.GRAVITY },
      debug: false,
    },
  },
  scale: getScaleConfig(),
  scene: [BootScene, StartScene, GameScene, GameOverScene],
  // Verhindert Kontextmenu auf Long-Press (mobil)
  disableContextMenu: true,
  // Verhindert Standard-Browser-Touchgesten auf dem Canvas
  input: {
    touch: {
      capture: true,
    },
  },
};

// Phaser-Game-Instanz — globale Referenz für Debugging-Zwecke
window.__game = new Phaser.Game(phaserConfig);
