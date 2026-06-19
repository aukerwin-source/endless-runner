import { CONFIG } from '../config/gameConfig.js';

/**
 * CoinSpawner — Story 4
 *
 * Verantwortlich fuer:
 * - Muenzspawning zwischen Hindernissen (zufaellig, basierend auf COIN_CHANCE)
 * - Animierte Placeholder-Grafik (gelber Kreis)
 * - Automatisches Entfernen von Muenzen ausserhalb des sichtbaren Bereichs
 *
 * Spawn-Strategie: nach jedem Hindernis-Spawn wird mit COIN_CHANCE entschieden,
 * ob eine Muenze leicht versetzt danach erscheint. CoinSpawner wird vom
 * ObstacleSpawner NICHT direkt aufgerufen — stattdessen wird er unabhaengig
 * mit einem eigenen leicht versetzten Timer betrieben, sodass Muenzen stets
 * zwischen Hindernissen liegen.
 *
 * Alternativ (und robuster): CoinSpawner hoert auf ein 'obstacle-spawned'-Event
 * der Scene, um immer direkt nach einem Hindernis zu spawnen.
 */
export class CoinSpawner {
  /**
   * @param {Phaser.Scene}  scene        - Die aktive GameScene
   * @param {ScoreManager}  scoreManager - Zum Weitergeben an den Overlap-Callback
   */
  constructor(scene, scoreManager) {
    this._scene        = scene;
    this._scoreManager = scoreManager;
    this._timer        = 0;
    this._nextSpawn    = this._randomInterval();
    this._magnetTarget = null;   // Spieler-Sprite, wenn Magnet-Effekt aktiv

    // Phaser-Gruppe: keine Gravitation, beweglich (kein immovable — Overlap reicht)
    this._group = scene.physics.add.group({ allowGravity: false });

    this._ensureTexture();

    // Hoere auf das 'obstacle-spawned'-Event, das von ObstacleSpawner emittiert wird.
    // So liegen Muenzen garantiert nach (zeitlich) einem Hindernis.
    scene.events.on('obstacle-spawned', this._onObstacleSpawned, this);
    scene.events.once('shutdown', () => {
      scene.events.off('obstacle-spawned', this._onObstacleSpawned, this);
    });
  }

  // ─── Private: Textur ────────────────────────────────────────────────────────

  _ensureTexture() {
    if (this._scene.textures.exists('__coin__')) return;

    const R = 14;   // Radius; Sprite-Groesse = 2*R x 2*R
    const D = R * 2;
    const gfx = this._scene.make.graphics({ x: 0, y: 0, add: false });

    // Aeusserer Kreis (goldener Rand)
    gfx.fillStyle(0xf5a623, 1);
    gfx.fillCircle(R, R, R);

    // Innerer Kreis (hellgelbes Zentrum)
    gfx.fillStyle(0xfde68a, 1);
    gfx.fillCircle(R, R, R - 4);

    // Kleines "$"-aehnliches Symbol: zwei kurze horizontale Linien (lesbar ohne Font)
    gfx.fillStyle(0xf5a623, 1);
    gfx.fillRect(R - 4, R - 5, 8, 2);
    gfx.fillRect(R - 4, R + 3, 8, 2);

    gfx.generateTexture('__coin__', D, D);
    gfx.destroy();
  }

  // ─── Private: Timer & Spawn ──────────────────────────────────────────────────

  /**
   * Zufaelliges Intervall zwischen den eigenstaendigen Spawn-Versuchen.
   * Wird nur als Fallback genutzt (falls kein Hindernis-Event kommt).
   */
  _randomInterval() {
    const min = CONFIG.OBSTACLE_SPAWN_MIN;
    const max = CONFIG.OBSTACLE_SPAWN_MAX;
    return min + Math.random() * (max - min);
  }

  /**
   * Reagiert auf 'obstacle-spawned'-Events des ObstacleSpawners.
   * Spawnt mit COIN_CHANCE eine Muenze versetzt hinter dem Hindernis.
   * @param {{ obstacleX: number }} data - X-Position des gerade gespawnten Hindernisses
   */
  _onObstacleSpawned(data) {
    if (Math.random() >= CONFIG.COIN_CHANCE) return;

    const scene   = this._scene;
    const { height } = scene.scale;
    const groundY = height - 60;  // muss mit GameScene._groundY uebereinstimmen

    // Muenze erscheint 80–160 px hinter dem Hindernis (bereits ausserhalb rechts)
    const offsetX = 80 + Math.random() * 80;
    // Hoehenvariation: auf Boden-Hoehe bis 120 px darueber
    const coinY   = groundY - 20 - Math.random() * 100;
    const coinX   = (data ? data.obstacleX : scene.scale.width) + offsetX;

    this._spawnAt(coinX, coinY);
  }

  /**
   * Erstellt eine Muenze an der angegebenen Position.
   */
  _spawnAt(x, y) {
    const coin = this._group.create(x, y, '__coin__');
    coin.setOrigin(0.5, 0.5);
    coin.body.allowGravity = false;

    // Sanfte Bob-Animation (auf/ab)
    this._scene.tweens.add({
      targets: coin,
      y: y - 8,
      duration: 500,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: -1,
    });
  }

  // ─── Public API ─────────────────────────────────────────────────────────────

  /**
   * Muss jeden Frame aus GameScene.update() aufgerufen werden.
   * Bewegt alle aktiven Muenzen nach links und entfernt Muenzen ausserhalb des Canvas.
   * @param {number} delta - Millisekunden seit letztem Frame
   */
  update(delta) {
    const dt    = delta / 1000;
    const speed = this._scoreManager
      ? this._scoreManager.getWorldSpeed()
      : CONFIG.INITIAL_SPEED;

    const target = this._magnetTarget;
    const children = this._group.getChildren();
    for (let i = children.length - 1; i >= 0; i--) {
      const coin = children[i];

      // Magnet aktiv: Münzen im Radius werden zum Spieler gezogen.
      if (target && target.active) {
        const dx = target.x - coin.x;
        const dy = target.y - coin.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 1 && dist < CONFIG.MAGNET_RADIUS) {
          // Bob-Tween stoppen, damit er die Anziehung nicht ueberschreibt
          if (!coin._magnetized) {
            this._scene.tweens.killTweensOf(coin);
            coin._magnetized = true;
          }
          const step = CONFIG.MAGNET_PULL * dt;
          coin.x += (dx / dist) * step;
          coin.y += (dy / dist) * step;
          continue; // nicht zusaetzlich nach links scrollen
        }
      }

      coin.x -= speed * dt;
      if (coin.x < -50) {
        coin.destroy();
      }
    }
  }

  /**
   * Setzt das Magnet-Ziel (Spieler-Sprite) oder null, wenn der Effekt aus ist.
   * @param {Phaser.GameObjects.Sprite|null} target
   */
  setMagnetTarget(target) {
    this._magnetTarget = target;
  }

  /**
   * Gibt die Phaser-Gruppe zurueck (fuer Overlap-Registrierung in der Scene).
   * @returns {Phaser.Physics.Arcade.Group}
   */
  getGroup() {
    return this._group;
  }

  /**
   * Entfernt alle aktiven Muenzen (fuer Restart).
   */
  reset() {
    this._group.clear(true, true);
    this._timer     = 0;
    this._nextSpawn = this._randomInterval();
  }
}
