import { CONFIG } from '../config/gameConfig.js';

/**
 * WorldManager — Variety-Update
 *
 * Bestimmt die aktuelle "Welt" anhand des Scores (CONFIG.WORLDS, aufsteigend
 * nach `from`). Beim Überschreiten einer Score-Schwelle wird auf der Scene das
 * Event 'world-changed' emittiert; GameScene wendet daraufhin Palette, Tempo
 * und (ab gravityFlip-Welten) die Flip-Portale an.
 *
 * Score steigt monoton — es gibt nur Vorwärts-Übergänge.
 */
export class WorldManager {
  constructor(scene) {
    this._scene = scene;
    this._index = 0;
  }

  /**
   * Muss mit dem aktuellen Score aufgerufen werden (jeden Frame). Löst bei
   * einem Welt-Wechsel das 'world-changed'-Event aus.
   * @param {number} score
   */
  update(score) {
    let idx = 0;
    for (let i = 0; i < CONFIG.WORLDS.length; i++) {
      if (score >= CONFIG.WORLDS[i].from) idx = i;
      else break;
    }
    if (idx !== this._index) {
      const prevIndex = this._index;
      this._index = idx;
      this._scene.events.emit('world-changed', {
        index: idx,
        prevIndex,
        world: this.getWorld(),
      });
    }
  }

  /** @returns {object} aktuelle Welt-Definition aus CONFIG.WORLDS */
  getWorld() {
    return CONFIG.WORLDS[this._index];
  }

  getIndex() {
    return this._index;
  }

  /** @returns {boolean} ob in dieser Welt Gravity-Flip aktiv ist */
  isGravityFlipWorld() {
    return !!this.getWorld().gravityFlip;
  }

  /** @returns {number} Tempo-Multiplikator der aktuellen Welt */
  getSpeedMultiplier() {
    return this.getWorld().speedMul;
  }

  /** Setzt auf Welt 0 zurück (Neustart). */
  reset() {
    this._index = 0;
  }
}
