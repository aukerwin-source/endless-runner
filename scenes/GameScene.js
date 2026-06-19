import { CONFIG } from '../config/gameConfig.js';
import { PlayerController } from '../systems/PlayerController.js';
import { ObstacleSpawner } from '../systems/ObstacleSpawner.js';
import { CoinSpawner } from '../systems/CoinSpawner.js';
import { PowerUpSpawner } from '../systems/PowerUpSpawner.js';
import { ScoreManager } from '../systems/ScoreManager.js';
import { EffectManager, EFFECT_META } from '../systems/EffectManager.js';
import { WorldManager } from '../systems/WorldManager.js';
import { StorageService } from '../systems/StorageService.js';
import { AudioService } from '../systems/AudioService.js';
import { ParticleService } from '../systems/ParticleService.js';

/**
 * GameScene — Variety-Update
 *
 * Neu gegenueber Story 7:
 * - Power-ups (Schild, Magnet, x2, Zeitlupe, Unbesiegbar-Zerstörer) via
 *   PowerUpSpawner + EffectManager, mit Effekt-HUD.
 * - Schnellfall ("Dive") in der Luft (PlayerController).
 * - Welten nach Score (WorldManager): Palette + Tempo wechseln, ab Welt 2
 *   Gravity-Flip mit Flip-Portalen und Decken-Hindernissen — Spieler läuft
 *   auch auf der Decke weiter.
 */
export class GameScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameScene' });
  }

  create() {
    const { width, height } = this.scale;

    this._gameOver      = false;
    this._wasOnSurface  = false;
    this._flipCooldown  = 0;
    this._portalTimer   = 0;
    this._portalNext    = 3.5 + Math.random() * 2.5;

    // Schwerkraft defensiv auf "nach unten" setzen (z.B. nach Neustart)
    this.physics.world.gravity.y = CONFIG.GRAVITY;

    // ── Audio ──────────────────────────────────────────────────────────────
    AudioService.unlock();
    AudioService.stopBgm();
    AudioService.startBgm();

    // ── Geometrie: Boden + Decke ─────────────────────────────────────────────
    this._groundY  = height - 60;   // Boden-Oberkante
    this._groundH  = 60;
    this._ceilingH = 60;
    this._ceilingY = this._ceilingH;        // Decken-Unterkante (= 60)
    this._playMidY = (this._ceilingY + this._groundY) / 2;

    // ── Hintergrund ──────────────────────────────────────────────────────────
    const world0 = CONFIG.WORLDS[0];
    this._bgStars = [];
    for (let i = 0; i < 2; i++) {
      const bg = this.add.image(i * width, 0, '__starfield__')
        .setOrigin(0, 0).setDepth(0);
      this._bgStars.push(bg);
    }
    // Welt-Farbwäsche (über dem Sternenhimmel) — wechselt je Welt
    this._worldTint = this.add.rectangle(0, 0, width, height, world0.bg, 0.0)
      .setOrigin(0, 0).setDepth(1);
    // Horizont
    this._horizonRect = this.add.rectangle(0, height * 0.6, width, height * 0.4, world0.horizon)
      .setOrigin(0, 0).setAlpha(0.7).setDepth(1);

    // ── Boden (unsichtbares Rechteck über volle Breite) ──────────────────────
    this._groundGroup = this.physics.add.staticGroup();
    const groundRect = this.add.rectangle(
      width / 2, this._groundY + this._groundH / 2, width, this._groundH, 0x000000, 0
    );
    this._groundGroup.add(groundRect);
    groundRect.body.setSize(width, this._groundH);
    groundRect.body.updateFromGameObject();

    // ── Decke (unsichtbares Rechteck über volle Breite) ──────────────────────
    this._ceilingGroup = this.physics.add.staticGroup();
    const ceilRect = this.add.rectangle(
      width / 2, this._ceilingH / 2, width, this._ceilingH, 0x000000, 0
    );
    this._ceilingGroup.add(ceilRect);
    ceilRect.body.setSize(width, this._ceilingH);
    ceilRect.body.updateFromGameObject();

    // ── Boden- und Decken-Kacheln (sichtbar) ─────────────────────────────────
    this._tiles = [];
    this._ceilTiles = [];
    for (let i = 0; i < 2; i++) {
      this._tiles.push(
        this.add.image(i * width, this._groundY, '__ground_tile__').setOrigin(0, 0).setDepth(5)
      );
      // Decke = gespiegelte Boden-Kachel, nur in Flip-Welten sichtbar
      const ct = this.add.image(i * width, 0, '__ground_tile__')
        .setOrigin(0, 0).setDepth(5).setFlipY(true).setVisible(false);
      this._ceilTiles.push(ct);
    }

    // ── Manager & Spawner ─────────────────────────────────────────────────────
    this._scoreManager  = new ScoreManager(this);
    this._effects       = new EffectManager(this);
    this._world         = new WorldManager(this);
    this._particles     = new ParticleService(this);

    this._player = new PlayerController(this, width * 0.2, this._groundY);
    this.physics.add.collider(this._player.getSprite(), this._groundGroup);
    this.physics.add.collider(this._player.getSprite(), this._ceilingGroup);

    this._obstacleSpawner = new ObstacleSpawner(this, this._scoreManager);
    this.physics.add.overlap(
      this._player.getSprite(), this._obstacleSpawner.getGroup(),
      this._onHitObstacle, null, this
    );

    this._coinSpawner = new CoinSpawner(this, this._scoreManager);
    this.physics.add.overlap(
      this._player.getSprite(), this._coinSpawner.getGroup(),
      this._onCollectCoin, null, this
    );

    this._powerUpSpawner = new PowerUpSpawner(this, this._scoreManager);
    this.physics.add.overlap(
      this._player.getSprite(), this._powerUpSpawner.getGroup(),
      this._onCollectPowerUp, null, this
    );

    // ── Flip-Portale (Gruppe) ─────────────────────────────────────────────────
    this._portalGroup = this.physics.add.group({ allowGravity: false });
    this.physics.add.overlap(
      this._player.getSprite(), this._portalGroup,
      this._onFlipPortal, null, this
    );

    // ── HUD ────────────────────────────────────────────────────────────────────
    this._buildHud(width);

    // Welt-Wechsel anwenden
    this.events.on('world-changed', this._onWorldChanged, this);
    this._applyWorld(world0, 0, true);

    // ── Mute-Button ────────────────────────────────────────────────────────────
    if (this.input.keyboard) {
      this.input.keyboard.on('keydown-M', () => this._toggleMute());
    }
    this._muteIcon = this.add.image(width - 14, 14, '__speaker_on__')
      .setOrigin(1, 0).setScale(1.2).setDepth(25)
      .setInteractive({ useHandCursor: false });
    this._muteHit = this.add.rectangle(width - 8, 8, 56, 56, 0x000000, 0)
      .setOrigin(1, 0).setDepth(25)
      .setInteractive({ useHandCursor: false });
    this._muteIcon.on('pointerdown', () => this._toggleMute());
    this._muteHit.on('pointerdown', () => this._toggleMute());
    this._updateMuteIcon(AudioService.isMuted());

    if (this.input.keyboard) {
      this.input.keyboard.once('keydown-ESC', () => {
        AudioService.stopBgm();
        this.scene.start('StartScene');
      });
    }

    this.events.once('shutdown', () => AudioService.stopBgm());
  }

  // ─── HUD ────────────────────────────────────────────────────────────────────

  _buildHud(width) {
    // Welt-Label oben mittig
    this._worldLabel = this.add.text(width / 2, 18, '', {
      fontFamily: 'monospace', fontSize: '13px', color: '#9aa0b5',
      stroke: '#000000', strokeThickness: 3,
    }).setOrigin(0.5, 0).setDepth(20);

    // Effekt-Slots: ein Icon + Balken je Effekt-Typ, anfangs versteckt.
    this._effectSlots = {};
    for (const type in EFFECT_META) {
      const icon = this.add.image(0, 0, EFFECT_META[type].icon)
        .setOrigin(0, 0.5).setDepth(22).setVisible(false).setScale(0.8);
      const barBg = this.add.rectangle(0, 0, 26, 4, 0x000000, 0.5)
        .setOrigin(0, 0.5).setDepth(22).setVisible(false);
      const bar = this.add.rectangle(0, 0, 26, 4, EFFECT_META[type].color, 1)
        .setOrigin(0, 0.5).setDepth(23).setVisible(false);
      this._effectSlots[type] = { icon, barBg, bar };
    }
  }

  _updateEffectHud() {
    const active = this._effects.getActive();
    const activeTypes = new Set(active.map(a => a.type));
    let x = 16;
    const y = 52;
    for (const type in this._effectSlots) {
      const slot = this._effectSlots[type];
      if (!activeTypes.has(type)) {
        slot.icon.setVisible(false); slot.barBg.setVisible(false); slot.bar.setVisible(false);
        continue;
      }
      const info = active.find(a => a.type === type);
      slot.icon.setVisible(true).setPosition(x, y);
      const iconW = slot.icon.displayWidth;
      const barX = x + iconW + 4;
      const barY = y + 12;
      if (info.remaining === Infinity || info.duration === 0) {
        // Schild: kein Timer -> kein Balken
        slot.barBg.setVisible(false); slot.bar.setVisible(false);
      } else {
        const frac = Phaser.Math.Clamp(info.remaining / info.duration, 0, 1);
        slot.barBg.setVisible(true).setPosition(barX, barY);
        slot.bar.setVisible(true).setPosition(barX, barY).setScale(frac, 1);
      }
      x += iconW + 34;
    }
  }

  _toggleMute() {
    const muted = AudioService.toggleMute();
    if (!muted) AudioService.startBgm(); else AudioService.stopBgm();
    this._updateMuteIcon(muted);
  }

  _updateMuteIcon(muted) {
    if (this._muteIcon) {
      this._muteIcon.setTexture(muted ? '__speaker_off__' : '__speaker_on__');
    }
  }

  // ─── Welten ────────────────────────────────────────────────────────────────

  _onWorldChanged({ world, index }) {
    this._applyWorld(world, index, false);
  }

  _applyWorld(world, index, silent) {
    // Palette
    this._worldTint.setFillStyle(world.bg, index === 0 ? 0.0 : 0.35);
    this._horizonRect.setFillStyle(world.horizon);
    for (const t of this._tiles)     t.setTint(world.accent);
    for (const t of this._ceilTiles) { t.setTint(world.accent); t.setVisible(world.gravityFlip); }

    // Decken-Hindernisse nur in Flip-Welten
    this._obstacleSpawner.setCeilingEnabled(world.gravityFlip);

    // In Nicht-Flip-Welten Schwerkraft zurück nach unten, Portale entfernen
    if (!world.gravityFlip) {
      this.physics.world.gravity.y = CONFIG.GRAVITY;
      this._portalGroup.clear(true, true);
    }

    this._worldLabel.setText(`WELT ${index + 1} · ${world.name}`);

    if (!silent) {
      this._showWorldBanner(world, index);
    }
  }

  _showWorldBanner(world, index) {
    const { width } = this.scale;
    const banner = this.add.text(width / 2, this._playMidY, `WELT ${index + 1}\n${world.name}`, {
      fontFamily: 'monospace', fontSize: '30px', color: '#ffffff',
      align: 'center', stroke: '#000000', strokeThickness: 5,
    }).setOrigin(0.5).setDepth(26).setScale(0.6).setAlpha(0);

    this.tweens.add({
      targets: banner, alpha: 1, scale: 1, duration: 350, ease: 'Back.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: banner, alpha: 0, delay: 900, duration: 400,
          onComplete: () => banner.destroy(),
        });
      },
    });
  }

  // ─── Flip-Portale ────────────────────────────────────────────────────────────

  _spawnPortal() {
    const { width } = this.scale;
    const portal = this._portalGroup.create(width + 30, this._playMidY, '__flip_portal__');
    portal.setOrigin(0.5, 0.5).setDepth(3).body.allowGravity = false;
    portal._used = false;
    this.tweens.add({
      targets: portal, alpha: 0.55, duration: 500, ease: 'Sine.easeInOut',
      yoyo: true, repeat: -1,
    });
  }

  _onFlipPortal(_playerSprite, portal) {
    if (this._gameOver || portal._used || this._flipCooldown > 0) return;
    portal._used = true;
    this._flipCooldown = 500;

    // Schwerkraft umkehren -> Spieler fällt zur anderen Oberfläche
    this.physics.world.gravity.y = -this.physics.world.gravity.y;

    AudioService.playJump();
    const s = this._player.getSprite();
    this._particles.emitJumpDust(s.x, s.y);
  }

  // ─── Kollisions-Callbacks ─────────────────────────────────────────────────

  _onHitObstacle(_playerSprite, obstacle) {
    if (this._gameOver) return;

    // Unbesiegbar: Hindernis zerstören, Bonus, weiterrennen
    if (this._effects.isActive('invincible')) {
      this._smashObstacle(obstacle);
      return;
    }

    // Schild: einen Treffer abfangen, Hindernis entfernen
    if (this._effects.consumeShield()) {
      const x = obstacle.x, y = obstacle.y;
      obstacle.destroy();
      this._particles.emitJumpDust(x, y);
      AudioService.playCoin();
      return;
    }

    // Sonst: Game Over
    this._gameOver = true;
    AudioService.stopBgm();
    AudioService.playGameOver();

    const sprite = this._player.getSprite();
    this._particles.emitExplosion(sprite.x, sprite.y);

    const score = this._scoreManager.getScore();
    StorageService.saveHighscore(score);
    const highscore = StorageService.getHighscore();

    this.time.delayedCall(500, () => {
      this.scene.start('GameOverScene', { score, highscore, world: this._world.getIndex() + 1 });
    });
  }

  _smashObstacle(obstacle) {
    const x = obstacle.x, y = obstacle.y;
    obstacle.destroy();
    this._scoreManager.addBonus(CONFIG.SCORE_PER_SMASH);
    this._particles.emitExplosion(x, y);
    AudioService.playCoin();
  }

  _onCollectCoin(_playerSprite, coin) {
    if (this._gameOver) return;
    const cx = coin.x, cy = coin.y;
    coin.destroy();
    this._scoreManager.addCoin();
    AudioService.playCoin();
    this._particles.emitCoinCollect(cx, cy);
  }

  _onCollectPowerUp(_playerSprite, item) {
    if (this._gameOver) return;
    const type = item.puType;
    const cx = item.x, cy = item.y;
    this.tweens.killTweensOf(item);
    item.destroy();
    this._effects.activate(type);
    AudioService.playCoin();
    this._particles.emitCoinCollect(cx, cy);
  }

  // ─── Update-Loop ─────────────────────────────────────────────────────────

  update(time, delta) {
    if (this._gameOver) return;

    const dt = delta / 1000;
    if (this._flipCooldown > 0) this._flipCooldown -= delta;

    // Effekte & Modifikatoren
    this._effects.update(delta);
    this._scoreManager.setModifiers(
      this._world.getSpeedMultiplier(),
      this._effects.speedFactor(),
      this._effects.scoreMultiplier()
    );

    // Score + Welt
    this._scoreManager.update(delta);
    this._world.update(this._scoreManager.getScore());

    const speed = this._scoreManager.getWorldSpeed();
    const { width } = this.scale;

    // Parallax-Sternenhimmel
    for (const bg of this._bgStars) {
      bg.x -= speed * 0.3 * dt;
      if (bg.x + width <= 0) bg.x += width * 2;
    }
    // Boden- + Decken-Kacheln scrollen
    for (const tile of this._tiles) {
      tile.x -= speed * dt;
      if (tile.x + width <= 0) tile.x += width * 2;
    }
    for (const tile of this._ceilTiles) {
      tile.x -= speed * dt;
      if (tile.x + width <= 0) tile.x += width * 2;
    }

    // Spieler
    this._player.update();
    const onSurface = this._player.isOnSurface();
    const s = this._player.getSprite();
    if (this._player.consumeJumped()) {
      AudioService.playJump();
      this._particles.emitJumpDust(s.x, s.y);
    }
    this._player.consumeDived();  // (Flag quittieren; eigener Dive-Sound optional)
    this._wasOnSurface = onSurface;

    // Effekt-abhängige Verdrahtung
    this._coinSpawner.setMagnetTarget(this._effects.isActive('magnet') ? s : null);
    this._player.setEffectVisuals(
      this._effects.isActive('shield'),
      this._effects.isActive('invincible')
    );

    // Spawner
    this._obstacleSpawner.update(delta);
    this._coinSpawner.update(delta);
    this._powerUpSpawner.update(delta);

    // Flip-Portale (nur in Flip-Welten spawnen) + Bewegung
    if (this._world.isGravityFlipWorld()) {
      this._portalTimer += dt;
      if (this._portalTimer >= this._portalNext) {
        this._portalTimer = 0;
        this._portalNext = 3.5 + Math.random() * 2.5;
        this._spawnPortal();
      }
    }
    const portals = this._portalGroup.getChildren();
    for (let i = portals.length - 1; i >= 0; i--) {
      const p = portals[i];
      p.x -= speed * dt;
      if (p.x < -40) p.destroy();
    }

    // HUD
    this._updateEffectHud();
  }
}
