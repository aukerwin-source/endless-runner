import { CONFIG } from '../config/gameConfig.js';

/**
 * ObstacleSpawner — Story 3
 *
 * Verantwortlich fuer:
 * - Prozedurale Hinderniserzeugung (zwei Typen: Stachel und Block)
 * - Zufaellige Spawn-Abstande zwischen OBSTACLE_SPAWN_MIN und OBSTACLE_SPAWN_MAX
 * - Schwierigkeitsskalierung: Abstande verkuerzen sich mit der Spielzeit
 * - Automatisches Entfernen von Hindernissen ausserhalb des sichtbaren Bereichs
 *
 * Hitbox-Prinzip: Der Physik-Body wird kleiner als die sichtbare Grafik gesetzt
 * (10 % Toleranz rundherum), damit knappe Spruenge nicht falsch als Kollision
 * gewertet werden (AC: "kein False-Positive").
 */
export class ObstacleSpawner {
  /**
   * @param {Phaser.Scene} scene        - Die aktive GameScene
   * @param {object}       scoreManager - ScoreManager-Instanz oder Objekt mit getWorldSpeed()
   *                                      Kann null sein; dann wird CONFIG.INITIAL_SPEED verwendet.
   */
  constructor(scene, scoreManager) {
    this._scene        = scene;
    this._scoreManager = scoreManager;
    this._timer        = 0;       // akkumulierte Zeit seit letztem Spawn (Sekunden)
    // WICHTIG: _elapsed MUSS vor _randomInterval() gesetzt werden — _randomInterval()
    // liest this._elapsed. Frueher stand diese Zeile NACH _nextSpawn, sodass
    // _randomInterval() mit this._elapsed === undefined rechnete:
    //   1.0 - (undefined / 60) * 0.4  =>  NaN  =>  _nextSpawn = NaN.
    // Folge: die Spawn-Bedingung (this._timer >= this._nextSpawn) war wegen NaN
    // IMMER false — es spawnte nie ein Hindernis (und mangels 'obstacle-spawned'-
    // Event auch nie eine Muenze). Genau das fehlende "Challenge"-Verhalten.
    this._elapsed      = 0;       // Gesamtlaufzeit in Sekunden (fuer Schwierigkeit)
    this._nextSpawn    = this._randomInterval();  // Wartezeit bis naechster Spawn

    this._group = this._scene.physics.add.group({
      allowGravity: false,
      immovable: true,
    });

    // Gravity-Flip-Welten: Hindernisse koennen auch an der Decke haengen.
    // Wird von GameScene beim Welt-Wechsel umgeschaltet.
    this._allowCeiling = false;
    this._ceilingY     = 60;   // Unterkante des Decken-Streifens (muss zu GameScene passen)

    // Textur-Keys vorregistrieren
    this._ensureTextures();
  }

  /**
   * Aktiviert/deaktiviert Decken-Hindernisse (Gravity-Flip-Welten).
   * @param {boolean} enabled
   */
  setCeilingEnabled(enabled) {
    this._allowCeiling = enabled;
  }

  // ─── Private: Texturen ──────────────────────────────────────────────────────

  _ensureTextures() {
    // Hindernis-Typ 0: Stachel (Dreieck, rot-orange)
    if (!this._scene.textures.exists('__obstacle_spike__')) {
      const W = 36, H = 48;
      const gfx = this._scene.make.graphics({ x: 0, y: 0, add: false });
      gfx.fillStyle(0xff4444, 1);
      gfx.fillTriangle(W / 2, 0, 0, H, W, H);
      // Dunkle Umrandung fuer bessere Sichtbarkeit
      gfx.lineStyle(2, 0xaa0000, 1);
      gfx.strokeTriangle(W / 2, 0, 0, H, W, H);
      gfx.generateTexture('__obstacle_spike__', W, H);
      gfx.destroy();
    }

    // Hindernis-Typ 1: Block (Rechteck, gruen)
    if (!this._scene.textures.exists('__obstacle_block__')) {
      const W = 44, H = 44;
      const gfx = this._scene.make.graphics({ x: 0, y: 0, add: false });
      gfx.fillStyle(0x22cc66, 1);
      gfx.fillRect(0, 0, W, H);
      gfx.lineStyle(3, 0x118844, 1);
      gfx.strokeRect(0, 0, W, H);
      // Kreuz-Muster als visuelle Markierung
      gfx.lineStyle(2, 0x118844, 0.6);
      gfx.lineBetween(0, 0, W, H);
      gfx.lineBetween(W, 0, 0, H);
      gfx.generateTexture('__obstacle_block__', W, H);
      gfx.destroy();
    }
  }

  // ─── Private: Spawn-Intervall ────────────────────────────────────────────────

  /**
   * Berechnet ein zufaelliges Spawn-Intervall.
   * Mit zunehmender Spielzeit (this._elapsed) werden die Abstande kuerzer,
   * bis zu einem Minimum von 60 % des konfigurierten Mindestwerts.
   * Schwierigkeitssteigerung wird nach 30 Sekunden spuerbar (wie in AC gefordert).
   */
  _randomInterval() {
    // Schwierigkeits-Faktor: linear von 1.0 (Sekunde 0) auf 0.6 (Sekunde 60)
    const factor = Math.max(0.6, 1.0 - (this._elapsed / 60) * 0.4);
    const min    = CONFIG.OBSTACLE_SPAWN_MIN * factor;
    const max    = CONFIG.OBSTACLE_SPAWN_MAX * factor;
    return min + Math.random() * (max - min);
  }

  // ─── Private: Spawn ──────────────────────────────────────────────────────────

  _spawn() {
    const scene  = this._scene;
    const { width, height } = scene.scale;
    const groundY = height - 60;   // muss mit GameScene._groundY uebereinstimmen

    // Zufaellig Typ 0 (Stachel) oder Typ 1 (Block) waehlen
    const type = Math.random() < 0.5 ? 'spike' : 'block';
    const key  = type === 'spike' ? '__obstacle_spike__' : '__obstacle_block__';

    // Textur-Dimensionen ermitteln
    const frame  = scene.textures.getFrame(key);
    const spriteW = frame.realWidth;
    const spriteH = frame.realHeight;

    // In Gravity-Flip-Welten haengt ein Teil der Hindernisse an der Decke.
    // Kollision ist dort nur relevant, wenn der Spieler ebenfalls an der Decke
    // laeuft (Bodies auf gegenueberliegenden Oberflaechen ueberlappen nie).
    const onCeiling = this._allowCeiling && Math.random() < CONFIG.CEILING_OBSTACLE_CHANCE;
    const y = onCeiling
      ? this._ceilingY + spriteH / 2   // Unterkante an der Decken-Unterkante
      : groundY - spriteH / 2;         // Oberkante auf Boden-Oberkante

    // Sprite via Gruppe erstellen (immovable, kein Gravity)
    const obs = this._group.create(width + spriteW / 2, y, key);

    obs.setOrigin(0.5, 0.5);
    obs.setImmovable(true);
    obs.body.allowGravity = false;
    obs.setFlipY(onCeiling);     // Decken-Hindernis zeigt nach unten
    obs.onCeiling = onCeiling;

    // Hitbox verkleinern (~80 % der sichtbaren Groesse) — kein False-Positive
    const bodyW = Math.round(spriteW * 0.78);
    const bodyH = Math.round(spriteH * 0.80);
    obs.body.setSize(bodyW, bodyH);
    // Body zentrieren relativ zum Sprite
    obs.body.setOffset(
      (spriteW - bodyW) / 2,
      (spriteH - bodyH) / 2
    );

    // Typ am Objekt merken (fuer optionale spaetere Erweiterungen)
    obs.obstacleType = type;

    // Event emittieren, damit CoinSpawner nach diesem Hindernis spawnen kann.
    // obs.x ist die Spawn-Position (gerade rechts ausserhalb des Canvas).
    this._scene.events.emit('obstacle-spawned', { obstacleX: obs.x });
  }

  // ─── Public API ─────────────────────────────────────────────────────────────

  /**
   * Muss jeden Frame aus GameScene.update() aufgerufen werden.
   * @param {number} delta - Millisekunden seit letztem Frame (Phaser-Standard)
   */
  update(delta) {
    const dt = delta / 1000;  // in Sekunden
    this._elapsed += dt;
    this._timer   += dt;

    // Spawn-Zeitpunkt erreicht?
    if (this._timer >= this._nextSpawn) {
      this._timer     = 0;
      this._nextSpawn = this._randomInterval();
      this._spawn();
    }

    // Weltgeschwindigkeit ermitteln
    const speed = this._scoreManager
      ? this._scoreManager.getWorldSpeed()
      : CONFIG.INITIAL_SPEED;

    // Alle Hindernisse nach links bewegen + ausserhalb des Canvas entfernen
    const children = this._group.getChildren();
    for (let i = children.length - 1; i >= 0; i--) {
      const obs = children[i];
      obs.x -= speed * dt;

      // Hindernis links ausserhalb des Canvas? => Destroy (kein Memory-Leak)
      if (obs.x < -100) {
        obs.destroy();
      }
    }
  }

  /**
   * Gibt die Phaser-Gruppe zurueck (fuer Kollisionsregistrierung in der Scene).
   * @returns {Phaser.Physics.Arcade.Group}
   */
  getGroup() {
    return this._group;
  }

  /**
   * Entfernt alle aktiven Hindernisse (fuer Restart).
   */
  reset() {
    this._group.clear(true, true);
    this._timer   = 0;
    this._elapsed = 0;
    this._nextSpawn = this._randomInterval();
  }
}
