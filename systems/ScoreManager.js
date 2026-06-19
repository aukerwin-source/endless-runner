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

    // Modifikatoren (Variety-Update): von GameScene jeden Frame gesetzt.
    this._speedMul     = 1;  // Welt-Tempo-Multiplikator (WorldManager)
    this._effectFactor = 1;  // Effekt-Tempo-Faktor (z.B. Zeitlupe)
    this._scoreMul     = 1;  // Score-Multiplikator (x2-Power-up)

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

    // Passiver Score: Punkte pro Sekunde (zeitproportional), x Score-Multiplikator
    this._score += CONFIG.SCORE_PER_SECOND * dt * this._scoreMul;

    // HUD aktualisieren
    this._text.setText(`Score: ${this.getScore()}`);
  }

  /**
   * Erhoeht den Score um SCORE_PER_COIN (Muenzen-Pickup), x Score-Multiplikator.
   */
  addCoin() {
    this._score += CONFIG.SCORE_PER_COIN * this._scoreMul;
    // Sofort HUD aktualisieren, damit der Sprung sichtbar ist
    this._text.setText(`Score: ${this.getScore()}`);
  }

  /**
   * Addiert einen festen Bonus (z.B. zerstörtes Hindernis im Unbesiegbar-Modus).
   * @param {number} points - bereits fertiger Punktwert (ohne Multiplikator)
   */
  addBonus(points) {
    this._score += points;
    this._text.setText(`Score: ${this.getScore()}`);
  }

  /**
   * Setzt die von GameScene verwalteten Modifikatoren.
   * @param {number} speedMul     - Welt-Tempo-Multiplikator
   * @param {number} effectFactor - Effekt-Tempo-Faktor (z.B. Zeitlupe)
   * @param {number} scoreMul     - Score-Multiplikator
   */
  setModifiers(speedMul, effectFactor, scoreMul) {
    this._speedMul     = speedMul;
    this._effectFactor = effectFactor;
    this._scoreMul     = scoreMul;
  }

  /**
   * Gibt den aktuellen Score als ganze Zahl zurueck.
   * @returns {number}
   */
  getScore() {
    return Math.floor(this._score);
  }

  /**
   * Gibt die effektive Weltgeschwindigkeit in px/s zurueck:
   * Basis x Welt-Multiplikator x Effekt-Faktor. Alle Spawner und das
   * Hintergrund-Scrolling nutzen diesen Wert, sodass Welt-Tempo und Zeitlupe
   * automatisch ueberall wirken.
   * @returns {number}
   */
  getWorldSpeed() {
    return this._worldSpeed * this._speedMul * this._effectFactor;
  }

  /**
   * Setzt Score, Zeit und Weltgeschwindigkeit auf Startwerte zurueck (Restart).
   */
  reset() {
    this._score        = 0;
    this._elapsed      = 0;
    this._worldSpeed   = CONFIG.INITIAL_SPEED;
    this._speedMul     = 1;
    this._effectFactor = 1;
    this._scoreMul     = 1;
    this._text.setText('Score: 0');
  }
}
