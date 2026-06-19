import { StorageService } from '../systems/StorageService.js';

/**
 * GameOverScene — Story 7
 *
 * Neu gegenueber Story 6:
 * - Sternenhimmel-Hintergrund (konsistent mit StartScene und GameScene)
 * - Sternenhimmel-Textur aus BootScene, Fallback auf einfaches Rechteck
 *
 * Unveraendert aus Story 6:
 * - Neuer-Highscore-Banner wenn finalScore >= gespeicherter HS
 * - Highscore-Label mit gerätebezogenem Hinweis
 * - StorageService.saveHighscore() wird NICHT erneut aufgerufen (geschah in GameScene)
 */
export class GameOverScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameOverScene' });
  }

  init(data) {
    this.finalScore = data.score ?? 0;
    // GameScene uebergibt den HS nach dem saveHighscore()-Aufruf,
    // d.h. this.highscore enthaelt bereits den neuen Beststand.
    this.highscore  = data.highscore ?? 0;
    this.worldReached = data.world ?? 1;
    // Neuer HS wenn Score gleich dem Highscore ist (= gerade aktualisiert)
    this.isNewHighscore = this.finalScore > 0 && this.finalScore >= this.highscore;
  }

  create() {
    const { width, height } = this.scale;

    // Hintergrund: Sternenhimmel (Textur aus BootScene), Fallback auf Farbe
    if (this.textures.exists('__starfield__')) {
      this.add.image(0, 0, '__starfield__').setOrigin(0, 0).setDepth(0);
      this.add.rectangle(0, 0, width, height, 0x0a0a1a)
        .setOrigin(0, 0).setAlpha(0.55).setDepth(1);
    } else {
      this.add.rectangle(0, 0, width, height, 0x1a1a2e).setOrigin(0, 0);
    }

    this.add.text(width / 2, height * 0.20, 'GAME OVER', {
      fontFamily: 'monospace',
      fontSize: '36px',
      color: '#e94560',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    // Neuer-Highscore-Banner
    if (this.isNewHighscore) {
      const banner = this.add.text(width / 2, height * 0.32, 'NEUER REKORD!', {
        fontFamily: 'monospace',
        fontSize: '22px',
        color: '#f5a623',
        fontStyle: 'bold',
      }).setOrigin(0.5);

      // Blink-Tween fuer den Banner
      this.tweens.add({
        targets: banner,
        alpha: 0.2,
        duration: 400,
        ease: 'Linear',
        yoyo: true,
        repeat: -1,
      });
    }

    this.add.text(width / 2, height * 0.42, `Score: ${this.finalScore}`, {
      fontFamily: 'monospace',
      fontSize: '24px',
      color: '#ffffff',
    }).setOrigin(0.5);

    // Erreichte Welt (Variety-Update)
    this.add.text(width / 2, height * 0.465, `Welt ${this.worldReached} erreicht`, {
      fontFamily: 'monospace',
      fontSize: '13px',
      color: '#9aa0b5',
    }).setOrigin(0.5);

    // Highscore-Wert
    this.add.text(width / 2, height * 0.52, `Bestpunktstand: ${this.highscore}`, {
      fontFamily: 'monospace',
      fontSize: '20px',
      color: this.isNewHighscore ? '#f5a623' : '#a0a0a0',
      fontStyle: this.isNewHighscore ? 'bold' : 'normal',
    }).setOrigin(0.5);

    // AC: gerätebezogener Hinweis
    this.add.text(width / 2, height * 0.59, 'Dein Bestpunktstand auf diesem Gerät', {
      fontFamily: 'monospace',
      fontSize: '13px',
      color: '#505070',
    }).setOrigin(0.5);

    const restartText = this.add.text(width / 2, height * 0.72, 'Tippen zum Neustart', {
      fontFamily: 'monospace',
      fontSize: '20px',
      color: '#ffffff',
    }).setOrigin(0.5);

    this.tweens.add({
      targets: restartText,
      alpha: 0,
      duration: 600,
      ease: 'Linear',
      yoyo: true,
      repeat: -1,
    });

    this.input.once('pointerdown', () => this.scene.start('GameScene'));
    // Null-Check fuer input.keyboard: auf iOS ohne Tastatur kann das Plugin fehlen
    if (this.input.keyboard) {
      this.input.keyboard.once('keydown-SPACE', () => this.scene.start('GameScene'));
    }
  }
}
