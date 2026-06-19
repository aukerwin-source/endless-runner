import { CONFIG } from '../config/gameConfig.js';

/**
 * PlayerController — Variety-Update
 *
 * Verantwortlich fuer:
 * - Spieler-Sprite (zentrierter Origin, damit Gravity-Flip symmetrisch ist)
 * - Arcade-Physics: Gravitation (Vorzeichen = aktuelle Schwerkraftrichtung)
 * - Aktion auf Tap/Leertaste:
 *     • am Boden/an der Decke  -> Sprung WEG von der Oberflaeche
 *     • in der Luft            -> Schnellfall ("Dive") ZUR Oberflaeche
 * - Gravity-Flip: liest das Vorzeichen der Welt-Schwerkraft (von GameScene
 *   beim Durchlaufen eines Flip-Portals umgeschaltet) und richtet Sprung-/Dive-
 *   Richtung, Oberflaechen-Erkennung (blocked.down vs. blocked.up) und die
 *   Sprite-Spiegelung (flipY) danach aus.
 * - Effekt-Visuals: Schild- und Unbesiegbar-Aura.
 *
 * Touch-Input liegt direkt auf dem Canvas (passive:false, preventDefault) —
 * minimale Latenz und kein Safari-Scroll/Back-Swipe.
 */
export class PlayerController {
  constructor(scene, x, y) {
    this._scene        = scene;
    this._actionQueued = false;
    this._onSurface    = false;
    this._gravityDir   = 1;   // 1 = Schwerkraft nach unten, -1 = nach oben

    this._createSprite(x, y);
    this._setupInput();
  }

  // ─── Sprite ──────────────────────────────────────────────────────────────

  _createSprite(x, y) {
    const W = 40, H = 60;
    const KEY = '__player_placeholder__';

    if (!this._scene.textures.exists(KEY)) {
      const gfx = this._scene.make.graphics({ x: 0, y: 0, add: false });
      gfx.fillStyle(0x00d9ff, 1);
      gfx.fillRect(0, 0, W, H);
      gfx.fillStyle(0x000000, 1);
      gfx.fillRect(W - 14, 12, 8, 8);
      gfx.generateTexture(KEY, W, H);
      gfx.destroy();
    }

    // y wird als Oberflaechen-Linie (Boden-Oberkante) interpretiert; mit
    // zentriertem Origin sitzt der Mittelpunkt H/2 darueber. Die Physik justiert
    // die Endposition ueber den Boden-Collider.
    this._sprite = this._scene.physics.add.sprite(x, y - H / 2, KEY);
    this._sprite.setOrigin(0.5, 0.5);
    this._sprite.setDepth(10);
    this._sprite.body.setSize(W, H);
    this._sprite.setCollideWorldBounds(false);
    this._sprite.setMaxVelocity(1000, 2000);
    this._sprite.setGravityY(0); // globale Welt-Gravitation reicht

    // Effekt-Aura (Schild/Unbesiegbar) — folgt dem Spieler, standardmaessig aus.
    this._aura = this._scene.add.ellipse(x, y, W + 20, H + 16, 0x00d9ff, 0.16)
      .setStrokeStyle(2, 0x00d9ff, 0.7)
      .setDepth(9)
      .setVisible(false);
  }

  // ─── Input ──────────────────────────────────────────────────────────────

  _setupInput() {
    this._onTouch = (e) => {
      e.preventDefault();
      this._actionQueued = true;
    };
    const canvas = this._scene.sys.game.canvas;
    canvas.addEventListener('touchstart', this._onTouch, { passive: false });
    this._onTouchMove = (e) => e.preventDefault();
    canvas.addEventListener('touchmove', this._onTouchMove, { passive: false });

    if (this._scene.input.keyboard) {
      this._spaceKey = this._scene.input.keyboard.addKey(
        Phaser.Input.Keyboard.KeyCodes.SPACE
      );
    }

    this._scene.events.once('shutdown', () => this._cleanup());
    this._scene.events.once('destroy',  () => this._cleanup());
  }

  _cleanup() {
    const canvas = this._scene.sys.game.canvas;
    canvas.removeEventListener('touchstart', this._onTouch);
    canvas.removeEventListener('touchmove', this._onTouchMove);
  }

  // ─── Update ─────────────────────────────────────────────────────────────

  /**
   * Muss jeden Frame aus GameScene.update() aufgerufen werden.
   */
  update() {
    const body = this._sprite.body;

    // Aktuelle Schwerkraftrichtung aus der Welt-Gravitation ableiten.
    this._gravityDir = this._scene.physics.world.gravity.y >= 0 ? 1 : -1;

    // Auf der aktuellen Oberflaeche? Boden -> blocked.down, Decke -> blocked.up.
    this._onSurface = this._gravityDir > 0 ? body.blocked.down : body.blocked.up;

    // Tastatureingabe
    if (this._spaceKey && Phaser.Input.Keyboard.JustDown(this._spaceKey)) {
      this._actionQueued = true;
    }

    // Aktion ausfuehren: am Boden/Decke -> Sprung, in der Luft -> Dive.
    if (this._actionQueued) {
      if (this._onSurface) {
        // Sprung WEG von der Oberflaeche (entgegen der Schwerkraft)
        this._sprite.setVelocityY(this._gravityDir * CONFIG.JUMP_VELOCITY);
        this._didJump = true;
      } else {
        // Schnellfall ZUR Oberflaeche (in Schwerkraftrichtung)
        this._sprite.setVelocityY(this._gravityDir * CONFIG.DIVE_VELOCITY);
        this._didDive = true;
      }
      this._actionQueued = false;
    }

    // Sprite an die Schwerkraftrichtung anpassen (auf der Decke ueber Kopf)
    this._sprite.setFlipY(this._gravityDir < 0);

    // Aura nachfuehren
    if (this._aura.visible) {
      this._aura.setPosition(this._sprite.x, this._sprite.y);
    }
  }

  // ─── Public API ─────────────────────────────────────────────────────────

  /** @returns {boolean} ob der Spieler in diesem Frame auf der Oberflaeche steht. */
  isOnSurface() {
    return this._onSurface;
  }

  /** Liefert+quittiert ein "in diesem Frame abgesprungen"-Flag (fuer Sound/Staub). */
  consumeJumped() {
    const v = !!this._didJump;
    this._didJump = false;
    return v;
  }

  /** Liefert+quittiert ein "in diesem Frame gedivet"-Flag. */
  consumeDived() {
    const v = !!this._didDive;
    this._didDive = false;
    return v;
  }

  getGravityDir() {
    return this._gravityDir;
  }

  /**
   * Schaltet die Effekt-Visuals (Aura + Unbesiegbar-Flackern).
   * @param {boolean} shield
   * @param {boolean} invincible
   */
  setEffectVisuals(shield, invincible) {
    if (invincible) {
      this._aura.setVisible(true);
      this._aura.setFillStyle(0xffe14d, 0.22);
      this._aura.setStrokeStyle(2, 0xffe14d, 0.9);
      // Schnelles Flackern als Unbesiegbar-Signal
      const a = 0.55 + 0.45 * Math.sin(this._scene.time.now / 60);
      this._sprite.setAlpha(a);
    } else if (shield) {
      this._aura.setVisible(true);
      this._aura.setFillStyle(0x3ab0ff, 0.16);
      this._aura.setStrokeStyle(2, 0x3ab0ff, 0.8);
      this._sprite.setAlpha(1);
    } else {
      this._aura.setVisible(false);
      this._sprite.setAlpha(1);
    }
  }

  getSprite() {
    return this._sprite;
  }

  reset(x, y) {
    const H = 60;
    this._sprite.setPosition(x, y - H / 2);
    this._sprite.setVelocity(0, 0);
    this._actionQueued = false;
    this._onSurface    = false;
    this._sprite.setAlpha(1);
    this._aura.setVisible(false);
  }
}
