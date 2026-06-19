import { CONFIG } from '../config/gameConfig.js';
import { PlayerController } from '../systems/PlayerController.js';
import { ObstacleSpawner } from '../systems/ObstacleSpawner.js';
import { CoinSpawner } from '../systems/CoinSpawner.js';
import { ScoreManager } from '../systems/ScoreManager.js';
import { StorageService } from '../systems/StorageService.js';
import { AudioService } from '../systems/AudioService.js';
import { ParticleService } from '../systems/ParticleService.js';

/**
 * GameScene — Story 7
 *
 * Neu gegenueber Story 6:
 * - AudioService: Sprung-Sound, Muenz-Sound, Game-Over-Sound, BGM
 * - ParticleService: Muenz-Collect-Partikel, Sprung-Staub, Game-Over-Explosion
 * - Pixel-Art-Texturen aus BootScene werden fuer Boden-Kacheln genutzt
 * - Sternenhimmel-Hintergrund (parallax-ahnliches Scrolling)
 * - Mute-Button (M-Taste oder Tap auf Lautsprecher-Icon)
 * - AudioService.unlock() beim ersten Spielstart (Safari WebAudio)
 */
export class GameScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameScene' });
  }

  create() {
    const { width, height } = this.scale;

    this._gameOver = false;
    this._jumpWasOnGround = false;

    // ── Audio entsperren (erster User-Gesture ist der Tap auf StartScene) ────
    AudioService.unlock();
    AudioService.stopBgm();   // defensiv: falls vorige Instanz lief
    AudioService.startBgm();

    // ── Hintergrund: Sternenhimmel ────────────────────────────────────────────
    // Zwei Kopien fuer nahtloses Parallax-Scrolling
    this._bgStars = [];
    for (let i = 0; i < 2; i++) {
      const bg = this.add.image(i * width, 0, '__starfield__')
        .setOrigin(0, 0)
        .setDepth(0);
      this._bgStars.push(bg);
    }

    // Einfacher Farb-Uebergang im unteren Bereich (Horizont)
    this.add.rectangle(0, height * 0.6, width, height * 0.4, 0x0f3460)
      .setOrigin(0, 0)
      .setAlpha(0.7)
      .setDepth(1);

    // ── Boden ────────────────────────────────────────────────────────────────
    this._groundY = height - 60;
    this._groundH = 60;

    // Statische Physics-Gruppe.
    // Frueher: staticGroup.create(..., null) + groundBody.setSize(width, 60).
    // Das hat den Body NICHT vergroessert — setSize() aendert nur width/height
    // des GameObjects, nicht displayWidth; refreshBody() liest aber die
    // displayWidth der 32x32-Platzhaltertextur (__MISSING). Ergebnis: ein
    // 32x32-Boden in der Bildschirmmitte, den der links startende Spieler
    // verfehlt -> er faellt durch -> blocked.down nie true -> kein Sprung.
    //
    // Loesung: unsichtbares Rechteck ueber die volle Breite. Ein Rectangle hat
    // eine korrekte displayWidth/displayHeight, sodass der statische Body exakt
    // die gewuenschte Groesse bekommt.
    this._groundGroup = this.physics.add.staticGroup();
    const groundRect = this.add.rectangle(
      width / 2,
      this._groundY + this._groundH / 2,
      width,
      this._groundH,
      0x000000,
      0 // Alpha 0: unsichtbar — der sichtbare Boden sind die Kacheln darueber
    );
    this._groundGroup.add(groundRect);
    // Body explizit auf Rechteckgroesse setzen und um die Mitte zentrieren
    // (robust gegenueber Phaser-Versionen, in denen add() die Frame-Groesse erbt).
    groundRect.body.setSize(width, this._groundH);
    groundRect.body.updateFromGameObject();

    // ── Scrollende Boden-Kacheln (Pixel-Art-Textur aus BootScene) ────────────
    this._tiles = [];
    for (let i = 0; i < 2; i++) {
      const tile = this.add.image(i * width, this._groundY, '__ground_tile__')
        .setOrigin(0, 0)
        .setDepth(5);
      this._tiles.push(tile);
    }

    // ── ScoreManager ─────────────────────────────────────────────────────────
    this._scoreManager = new ScoreManager(this);

    // ── ParticleService ───────────────────────────────────────────────────────
    this._particles = new ParticleService(this);

    // ── PlayerController ─────────────────────────────────────────────────────
    this._player = new PlayerController(this, width * 0.2, this._groundY);
    this.physics.add.collider(this._player.getSprite(), this._groundGroup);

    // ── ObstacleSpawner ──────────────────────────────────────────────────────
    this._obstacleSpawner = new ObstacleSpawner(this, this._scoreManager);
    this.physics.add.overlap(
      this._player.getSprite(),
      this._obstacleSpawner.getGroup(),
      this._onHitObstacle,
      null,
      this
    );

    // ── CoinSpawner ───────────────────────────────────────────────────────────
    this._coinSpawner = new CoinSpawner(this, this._scoreManager);
    this.physics.add.overlap(
      this._player.getSprite(),
      this._coinSpawner.getGroup(),
      this._onCollectCoin,
      null,
      this
    );

    // ── Mute-Button (M-Taste) ─────────────────────────────────────────────────
    if (this.input.keyboard) {
      this.input.keyboard.on('keydown-M', () => {
        const muted = AudioService.toggleMute();
        if (!muted) AudioService.startBgm();
        else AudioService.stopBgm();
        this._updateMuteIcon(muted);
      });
    }

    // ── Mute-Icon (Lautsprecher oben rechts, prozedurale 8-Bit-Textur) ───────
    // Frueher ein Lautsprecher-Emoji — ersetzt durch __speaker_on__/__speaker_off__
    // aus BootScene fuer konsistenten 8-Bit-Look und identisches iOS-Rendering.
    this._muteIcon = this.add.image(width - 14, 14, '__speaker_on__')
      .setOrigin(1, 0)
      .setScale(1.2)
      .setDepth(25)
      .setInteractive({ useHandCursor: false });

    // Groessere unsichtbare Tap-Zone fuer bequemes Antippen auf dem Handy
    this._muteHit = this.add.rectangle(width - 8, 8, 56, 56, 0x000000, 0)
      .setOrigin(1, 0)
      .setDepth(25)
      .setInteractive({ useHandCursor: false });

    const toggleMute = () => {
      const muted = AudioService.toggleMute();
      if (!muted) AudioService.startBgm();
      else AudioService.stopBgm();
      this._updateMuteIcon(muted);
    };

    this._muteIcon.on('pointerdown', toggleMute);
    this._muteHit.on('pointerdown', toggleMute);

    this._updateMuteIcon(AudioService.isMuted());

    // ── Dev-Helper ────────────────────────────────────────────────────────────
    if (this.input.keyboard) {
      this.input.keyboard.once('keydown-ESC', () => {
        AudioService.stopBgm();
        this.scene.start('StartScene');
      });
    }

    // Cleanup beim Scene-Shutdown
    this.events.once('shutdown', () => AudioService.stopBgm());
  }

  // ─── Private Hilfsmethode ─────────────────────────────────────────────────

  _updateMuteIcon(muted) {
    if (this._muteIcon) {
      this._muteIcon.setTexture(muted ? '__speaker_off__' : '__speaker_on__');
    }
  }

  // ─── Kollisions-Callbacks ─────────────────────────────────────────────────

  _onHitObstacle() {
    if (this._gameOver) return;
    this._gameOver = true;

    AudioService.stopBgm();
    AudioService.playGameOver();

    // Explosion-Partikel am Spieler-Standort
    const sprite = this._player.getSprite();
    this._particles.emitExplosion(sprite.x, sprite.y - sprite.height / 2);

    const score = this._scoreManager.getScore();
    StorageService.saveHighscore(score);
    const highscore = StorageService.getHighscore();

    this.time.delayedCall(500, () => {
      this.scene.start('GameOverScene', { score, highscore });
    });
  }

  _onCollectCoin(_player, coin) {
    if (this._gameOver) return;
    const cx = coin.x;
    const cy = coin.y;
    coin.destroy();
    this._scoreManager.addCoin();
    AudioService.playCoin();
    this._particles.emitCoinCollect(cx, cy);
  }

  // ─── Update-Loop ─────────────────────────────────────────────────────────

  update(time, delta) {
    if (this._gameOver) return;

    this._scoreManager.update(delta);

    const dt    = delta / 1000;
    const speed = this._scoreManager.getWorldSpeed();
    const { width } = this.scale;

    // Sternenhimmel langsam scrollen (Parallax: 30 % der Weltgeschwindigkeit)
    for (const bg of this._bgStars) {
      bg.x -= speed * 0.3 * dt;
      if (bg.x + width <= 0) bg.x += width * 2;
    }

    // Boden-Kacheln scrollen
    for (const tile of this._tiles) {
      tile.x -= speed * dt;
      if (tile.x + width <= 0) tile.x += width * 2;
    }

    // Sprung-Sound + Staub beim Absprung
    const sprite = this._player.getSprite();
    const wasOnGround = this._jumpWasOnGround;
    const isOnGround  = sprite.body ? sprite.body.blocked.down : false;

    this._player.update();

    // Sprung erkennen: vorher auf dem Boden, jetzt in der Luft
    if (wasOnGround && !isOnGround) {
      AudioService.playJump();
      this._particles.emitJumpDust(sprite.x, sprite.y);
    }
    this._jumpWasOnGround = isOnGround;

    this._obstacleSpawner.update(delta);
    this._coinSpawner.update(delta);
  }
}
