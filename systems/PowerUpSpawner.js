import { CONFIG } from '../config/gameConfig.js';

/**
 * PowerUpSpawner — Variety-Update
 *
 * Spawnt schwebende Power-up-Items in zufaelligen Abstaenden (eigener Timer,
 * unabhaengig von Hindernissen). Aufbau analog CoinSpawner: Items wandern mit
 * der Weltgeschwindigkeit nach links und werden ausserhalb des Canvas zerstoert.
 * Das Einsammeln (Overlap) und die Effekt-Aktivierung passiert in der GameScene.
 *
 * Jedes Item traegt `puType` ∈ {shield, magnet, double, slowmo, invincible}.
 */

// Texturschluessel je Typ (in BootScene erzeugt)
const TEXTURE = {
  shield:     '__pu_shield__',
  magnet:     '__pu_magnet__',
  double:     '__pu_double__',
  slowmo:     '__pu_slowmo__',
  invincible: '__pu_invincible__',
};

// Gewichtete Zufallsauswahl: Unbesiegbar seltener, Rest haeufiger.
const WEIGHTS = [
  { type: 'shield',     w: 25 },
  { type: 'magnet',     w: 22 },
  { type: 'double',     w: 22 },
  { type: 'slowmo',     w: 18 },
  { type: 'invincible', w: 13 },
];
const WEIGHT_SUM = WEIGHTS.reduce((s, e) => s + e.w, 0);

export class PowerUpSpawner {
  /**
   * @param {Phaser.Scene} scene
   * @param {object}        scoreManager - liefert getWorldSpeed()
   */
  constructor(scene, scoreManager) {
    this._scene        = scene;
    this._scoreManager = scoreManager;
    this._timer        = 0;
    this._nextSpawn    = this._randomInterval();

    this._group = scene.physics.add.group({ allowGravity: false });
  }

  // ─── Private ──────────────────────────────────────────────────────────────

  _randomInterval() {
    const min = CONFIG.POWERUP_SPAWN_MIN;
    const max = CONFIG.POWERUP_SPAWN_MAX;
    return min + Math.random() * (max - min);
  }

  _pickType() {
    let r = Math.random() * WEIGHT_SUM;
    for (const e of WEIGHTS) {
      if (r < e.w) return e.type;
      r -= e.w;
    }
    return 'shield';
  }

  _spawn() {
    const scene = this._scene;
    const { width, height } = scene.scale;
    const groundY = height - 60;  // muss mit GameScene._groundY uebereinstimmen

    const type = this._pickType();
    const key  = TEXTURE[type];

    // Sprung-erreichbare Höhe über dem Boden (50–160 px darüber)
    const y = groundY - (50 + Math.random() * 110);

    const item = this._group.create(width + 30, y, key);
    item.setOrigin(0.5, 0.5);
    item.body.allowGravity = false;
    item.setDepth(12);
    item.puType = type;

    // Hitbox etwas grosszuegiger als die Grafik (leichter einzusammeln)
    item.body.setSize(item.width + 8, item.height + 8);

    // Sanftes Schweben + Pulsieren als Aufmerksamkeits-Signal
    scene.tweens.add({
      targets: item, y: y - 8,
      duration: 600, ease: 'Sine.easeInOut', yoyo: true, repeat: -1,
    });
    scene.tweens.add({
      targets: item, scaleX: 1.12, scaleY: 1.12,
      duration: 450, ease: 'Sine.easeInOut', yoyo: true, repeat: -1,
    });
  }

  // ─── Public API ─────────────────────────────────────────────────────────────

  /**
   * Muss jeden Frame aus GameScene.update() aufgerufen werden.
   * @param {number} delta - ms seit letztem Frame
   */
  update(delta) {
    const dt = delta / 1000;
    this._timer += dt;
    if (this._timer >= this._nextSpawn) {
      this._timer     = 0;
      this._nextSpawn = this._randomInterval();
      this._spawn();
    }

    const speed = this._scoreManager
      ? this._scoreManager.getWorldSpeed()
      : CONFIG.INITIAL_SPEED;

    const children = this._group.getChildren();
    for (let i = children.length - 1; i >= 0; i--) {
      const item = children[i];
      item.x -= speed * dt;
      if (item.x < -50) item.destroy();
    }
  }

  /** @returns {Phaser.Physics.Arcade.Group} */
  getGroup() {
    return this._group;
  }

  /** Entfernt alle aktiven Items (Neustart). */
  reset() {
    this._group.clear(true, true);
    this._timer     = 0;
    this._nextSpawn = this._randomInterval();
  }
}
