import { CONFIG } from '../config/gameConfig.js';

/**
 * ScoreManager — Story 4
 *
 * Verantwortlich fuer:
 * - Laufenden Score: passiv (Punkte pro Sekunde) + aktiv (Muenzen)
 * - Weltgeschwindigkeit: steigt linear mit der Spielzeit
 * - Score-Anzeige im Canvas (HUD-Text oben links)
 * - Reset fuer Neustart
 */
export class ScoreManager {
  /**
   * @param {Phaser.Scene} scene - Die aktive GameScene
   */
  constructor(scene) {
    this._scene      = scene;
    this._score      = 0;
    this._elapsed    = 0;   // Gesamtlaufzeit in Sekunden
    this._worldSpeed = CONFIG.INITIAL_SPEED;

    // HUD-Text oben links
    this._text = scene.add.text(16, 16, 'Score: 0', {
      fontFamily: 'monospace',
      fontSize: '20px',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 3,
    }).setDepth(20);
  }

  // ─── Public API ──────────────────────────────────────────────────────────────

  /**
   * Muss jeden Frame aus GameScene.update() aufgerufen werden.
   * @param {number} delta - Millisekunden seit letztem Frame (Phaser-Standard)
   */
  update(delta) {
    const dt = delta / 1000;  // Sekunden
    this._elapsed    += dt;
    this._worldSpeed  = CONFIG.INITIAL_SPEED + this._elapsed * CONFIG.SPEED_INCREMENT;

    // Passiver Score: Punkte pro Sekunde (zeitproportional)
    this._score += CONFIG.SCORE_PER_SECOND * dt;

    // HUD aktualisieren
    this._text.setText(`Score: ${this.getScore()}`);
  }

  /**
   * Erhoeht den Score um SCORE_PER_COIN (Muenzen-Pickup).
   */
  addCoin() {
    this._score += CONFIG.SCORE_PER_COIN;
    // Sofort HUD aktualisieren, damit der Sprung sichtbar ist
    this._text.setText(`Score: ${this.getScore()}`);
  }

  /**
   * Gibt den aktuellen Score als ganze Zahl zurueck.
   * @returns {number}
   */
  getScore() {
    return Math.floor(this._score);
  }

  /**
   * Gibt die aktuelle Weltgeschwindigkeit in px/s zurueck.
   * @returns {number}
   */
  getWorldSpeed() {
    return this._worldSpeed;
  }

  /**
   * Setzt Score, Zeit und Weltgeschwindigkeit auf Startwerte zurueck (Restart).
   */
  reset() {
    this._score      = 0;
    this._elapsed    = 0;
    this._worldSpeed = CONFIG.INITIAL_SPEED;
    this._text.setText('Score: 0');
  }
}
