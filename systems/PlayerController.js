import { CONFIG } from '../config/gameConfig.js';

/**
 * PlayerController — Story 2
 *
 * Verantwortlich fuer:
 * - Erstellung des Spieler-Sprites (Placeholder-Rechteck via Graphics-Texture)
 * - Arcade-Physics: Gravitation, Boden-Kollision
 * - Sprung-Logik: einmaliger Sprung (kein Double-Jump)
 * - Touch-Input: touchstart auf dem Canvas (passive: false, preventDefault)
 * - Keyboard-Input: Leertaste
 *
 * Die Scene-Referenz wird als Konstruktor-Parameter uebergeben (E3-Entscheidung).
 */
export class PlayerController {
  /**
   * @param {Phaser.Scene} scene  - Die aktuell aktive GameScene
   * @param {number}       x     - Startposition X
   * @param {number}       y     - Startposition Y (Oberkante, wird durch Physik justiert)
   */
  constructor(scene, x, y) {
    this._scene = scene;
    this._jumpQueued = false;
    this._isOnGround = false;

    this._createSprite(x, y);
    this._setupInput();
  }

  // ─── Private: Sprite-Erstellung ─────────────────────────────────────────────

  _createSprite(x, y) {
    // Placeholder-Rechteck: 40 × 60 px, leuchtendes Cyan
    // Wird in Story 3/4 durch echtes Sprite-Sheet ersetzt.
    const W = 40;
    const H = 60;
    const KEY = '__player_placeholder__';

    if (!this._scene.textures.exists(KEY)) {
      // graphics.generateTexture() erzeugt und registriert die Textur direkt
      // ohne RenderTexture — kein Risiko einer invalidierten WebGL-Textur.
      const gfx = this._scene.make.graphics({ x: 0, y: 0, add: false });
      // Koerper
      gfx.fillStyle(0x00d9ff, 1);
      gfx.fillRect(0, 0, W, H);
      // Augen (damit man die Ausrichtung sieht)
      gfx.fillStyle(0x000000, 1);
      gfx.fillRect(W - 14, 12, 8, 8);
      gfx.generateTexture(KEY, W, H);
      gfx.destroy();
    }

    this._sprite = this._scene.physics.add.sprite(x, y, KEY);
    this._sprite.setOrigin(0.5, 1); // Ursprung am Boden des Sprites
    this._sprite.setCollideWorldBounds(false); // Boden wird via statische Gruppe gehandhabt
    this._sprite.setMaxVelocity(1000, 2000);
    this._sprite.setGravityY(0); // globale Gravitation aus main.js reicht
  }

  // ─── Private: Input-Setup ───────────────────────────────────────────────────

  _setupInput() {
    // ── Touch ────────────────────────────────────────────────────────────────
    // Wir hoeren direkt auf das Canvas-Element (nicht auf Phaser-Pointer),
    // um maximale Latenz-Reduzierung und sicheres preventDefault() zu gewaehrleisten.
    // { passive: false } ist Voraussetzung fuer preventDefault() in Safari.
    this._onTouch = (e) => {
      e.preventDefault();   // verhindert Safari-Scroll-Bounce und Back-Swipe
      this._requestJump();
    };

    const canvas = this._scene.sys.game.canvas;
    canvas.addEventListener('touchstart', this._onTouch, { passive: false });
    // touchmove ebenfalls abfangen, damit kein Scroll-Drift entsteht
    this._onTouchMove = (e) => e.preventDefault();
    canvas.addEventListener('touchmove', this._onTouchMove, { passive: false });

    // ── Keyboard (Leertaste) ─────────────────────────────────────────────────
    if (this._scene.input.keyboard) {
      this._spaceKey = this._scene.input.keyboard.addKey(
        Phaser.Input.Keyboard.KeyCodes.SPACE
      );
    }

    // ── Cleanup beim Scene-Shutdown ──────────────────────────────────────────
    this._scene.events.once('shutdown', () => this._cleanup());
    this._scene.events.once('destroy',  () => this._cleanup());
  }

  _cleanup() {
    const canvas = this._scene.sys.game.canvas;
    canvas.removeEventListener('touchstart', this._onTouch);
    canvas.removeEventListener('touchmove', this._onTouchMove);
  }

  // ─── Private: Sprung-Logik ───────────────────────────────────────────────────

  _requestJump() {
    // Sprung-Queue immer setzen — Boden-Pruefung erfolgt erst in update().
    // Damit wird kein Touch-Event verworfen, nur weil _isOnGround im aktuellen
    // Frame noch veraltet ist (body.blocked.down wird erst in update() gelesen).
    this._jumpQueued = true;
  }

  // ─── Public API ─────────────────────────────────────────────────────────────

  /**
   * Muss jeden Frame aus GameScene.update() aufgerufen werden.
   */
  update() {
    // On-Ground-Status via Overlap-Check aktualisieren
    this._isOnGround = this._sprite.body.blocked.down;

    // Keyboard-Eingabe pruefen
    if (this._spaceKey && Phaser.Input.Keyboard.JustDown(this._spaceKey)) {
      this._requestJump();
    }

    // Sprung ausfuehren: Boden-Pruefung erst hier, mit aktuellem body.blocked.down
    if (this._jumpQueued) {
      if (this._isOnGround) {
        this._sprite.setVelocityY(CONFIG.JUMP_VELOCITY);
      }
      // Queue immer leeren — ob gesprungen oder nicht (Spieler in der Luft)
      this._jumpQueued = false;
    }
  }

  /** Gibt das Phaser-Sprite zurueck (fuer Kollisionsregistrierung in der Scene). */
  getSprite() {
    return this._sprite;
  }

  /**
   * Setzt den Spieler auf eine neue Position zurueck (fuer Restart).
   * @param {number} x
   * @param {number} y
   */
  reset(x, y) {
    this._sprite.setPosition(x, y);
    this._sprite.setVelocity(0, 0);
    this._jumpQueued = false;
    this._isOnGround = false;
  }
}
