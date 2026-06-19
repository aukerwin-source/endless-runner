import { CONFIG } from '../config/gameConfig.js';

/**
 * EffectManager — Variety-Update
 *
 * Verwaltet die aktiven Power-up-Effekte und ihre Restlaufzeiten. Reiner
 * Zustandscontainer ohne eigene Phaser-Objekte: GameScene/PlayerController/
 * Spawner fragen den Zustand jeden Frame ab (isActive, speedFactor, …), das
 * HUD liest getActive() fuer die Anzeige.
 *
 * Effekt-Typen:
 *   shield     — übersteht genau einen Treffer (kein Timer; haelt bis consumeShield())
 *   magnet     — zieht Münzen an (CoinSpawner)
 *   double     — verdoppelt den Score-Zuwachs (ScoreManager via scoreMultiplier())
 *   slowmo     — verlangsamt die Welt (GameScene via speedFactor())
 *   invincible — rennt durch Hindernisse, zerstört sie für Bonus (GameScene)
 */

// Anzeige-Metadaten je Effekt (Reihenfolge = HUD-Reihenfolge)
export const EFFECT_META = {
  invincible: { label: 'UNBESIEGBAR', color: 0xffe14d, icon: '__pu_invincible__' },
  shield:     { label: 'SCHILD',      color: 0x3ab0ff, icon: '__pu_shield__' },
  magnet:     { label: 'MAGNET',      color: 0xe94560, icon: '__pu_magnet__' },
  double:     { label: 'x2',          color: 0xf5a623, icon: '__pu_double__' },
  slowmo:     { label: 'ZEITLUPE',    color: 0xbfeaff, icon: '__pu_slowmo__' },
};

export class EffectManager {
  constructor(scene) {
    this._scene = scene;
    // remaining[type] = verbleibende ms. shield wird ueber _shieldActive gehalten.
    this._remaining = { magnet: 0, double: 0, slowmo: 0, invincible: 0 };
    this._shieldActive = false;
  }

  /**
   * Aktiviert (oder erneuert) einen Effekt anhand seines Power-up-Typs.
   * @param {'shield'|'magnet'|'double'|'slowmo'|'invincible'} type
   */
  activate(type) {
    if (type === 'shield') {
      this._shieldActive = true;
      return;
    }
    const dur = CONFIG.POWERUP_DURATIONS[type];
    if (dur != null && type in this._remaining) {
      // Erneuern: auf volle Dauer setzen (nicht aufaddieren — vorhersehbar)
      this._remaining[type] = dur;
    }
  }

  /**
   * Muss jeden Frame aufgerufen werden. Zählt Timer herunter.
   * @param {number} delta - ms seit letztem Frame
   */
  update(delta) {
    for (const type in this._remaining) {
      if (this._remaining[type] > 0) {
        this._remaining[type] = Math.max(0, this._remaining[type] - delta);
      }
    }
  }

  /** @returns {boolean} ob der Effekt gerade aktiv ist. */
  isActive(type) {
    if (type === 'shield') return this._shieldActive;
    return (this._remaining[type] || 0) > 0;
  }

  /** Verbleibende ms eines getimten Effekts (0 bei shield/inaktiv). */
  getRemaining(type) {
    return this._remaining[type] || 0;
  }

  /** Score-Multiplikator (2 bei aktivem double, sonst 1). */
  scoreMultiplier() {
    return this.isActive('double') ? 2 : 1;
  }

  /** Welt-Tempo-Faktor (SLOWMO_FACTOR bei aktiver Zeitlupe, sonst 1). */
  speedFactor() {
    return this.isActive('slowmo') ? CONFIG.SLOWMO_FACTOR : 1;
  }

  /**
   * Verbraucht den Schild bei einem Treffer.
   * @returns {boolean} true, wenn ein Schild aktiv war (Treffer abgefangen).
   */
  consumeShield() {
    if (this._shieldActive) {
      this._shieldActive = false;
      return true;
    }
    return false;
  }

  /**
   * Liste der aktiven Effekte fuer das HUD, in EFFECT_META-Reihenfolge.
   * @returns {Array<{type:string, remaining:number, duration:number}>}
   */
  getActive() {
    const out = [];
    for (const type in EFFECT_META) {
      if (!this.isActive(type)) continue;
      out.push({
        type,
        remaining: type === 'shield' ? Infinity : this._remaining[type],
        duration: CONFIG.POWERUP_DURATIONS[type] || 0,
      });
    }
    return out;
  }

  /** Setzt alle Effekte zurueck (Neustart). */
  reset() {
    this._remaining = { magnet: 0, double: 0, slowmo: 0, invincible: 0 };
    this._shieldActive = false;
  }
}
