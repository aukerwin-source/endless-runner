import { StorageService } from '../systems/StorageService.js';
import { AudioService } from '../systems/AudioService.js';

/**
 * StartScene — Story 7
 *
 * Neu gegenueber Story 6:
 * - AudioService.unlock() beim ersten User-Gesture (Safari WebAudio-Anforderung)
 *   Der AudioContext darf erst nach einem Touch/Click erstellt werden.
 *   Durch den unlock()-Aufruf hier ist Audio in GameScene sofort bereit.
 * - Sternenhimmel-Hintergrund via __starfield__-Textur aus BootScene
 */
export class StartScene extends Phaser.Scene {
  constructor() {
    super({ key: 'StartScene' });
  }

  create() {
    const { width, height } = this.scale;

    // Hintergrund: Sternenhimmel (Textur aus BootScene)
    if (this.textures.exists('__starfield__')) {
      this.add.image(0, 0, '__starfield__').setOrigin(0, 0).setDepth(0);
      // Unterer Bereich abdunkeln
      this.add.rectangle(0, height * 0.5, width, height * 0.5, 0x0a0a1a)
        .setOrigin(0, 0).setAlpha(0.8).setDepth(1);
    } else {
      this.add.rectangle(0, 0, width, height, 0x0a0a1a).setOrigin(0, 0);
    }

    // Titel mit Glow-Effekt (Stroke simuliert Glow)
    this.add.text(width / 2, height * 0.28, 'ENDLESS', {
      fontFamily: 'monospace',
      fontSize: '38px',
      color: '#00d9ff',
      fontStyle: 'bold',
      stroke: '#003344',
      strokeThickness: 4,
    }).setOrigin(0.5).setDepth(2);

    this.add.text(width / 2, height * 0.36, 'RUNNER', {
      fontFamily: 'monospace',
      fontSize: '38px',
      color: '#e94560',
      fontStyle: 'bold',
      stroke: '#330011',
      strokeThickness: 4,
    }).setOrigin(0.5).setDepth(2);

    // Pixel-Art-Dekoration: der echte Spieler-Roboter (prozedurale Textur aus
    // BootScene) statt eines Emojis — konsistenter 8-Bit-Look, identisches
    // Rendering auf allen iOS-Versionen. Leichter "Idle"-Bob-Tween.
    if (this.textures.exists('__player_placeholder__')) {
      const hero = this.add.image(width / 2, height * 0.47, '__player_placeholder__')
        .setOrigin(0.5)
        .setScale(1.4)
        .setDepth(2);
      this.tweens.add({
        targets: hero,
        y: height * 0.47 - 8,
        duration: 700,
        ease: 'Sine.easeInOut',
        yoyo: true,
        repeat: -1,
      });
    }

    // Start-Hinweis
    const tapText = this.add.text(width / 2, height * 0.57, '► Tippen zum Starten ◄', {
      fontFamily: 'monospace',
      fontSize: '18px',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 2,
    }).setOrigin(0.5).setDepth(2);

    this.tweens.add({
      targets: tapText,
      alpha: 0.2,
      duration: 600,
      ease: 'Linear',
      yoyo: true,
      repeat: -1,
    });

    // Highscore
    const hs = StorageService.getHighscore();
    this.add.text(width / 2, height * 0.70, `Bestpunktstand: ${hs}`, {
      fontFamily: 'monospace',
      fontSize: '20px',
      color: hs > 0 ? '#f5a623' : '#606080',
      fontStyle: hs > 0 ? 'bold' : 'normal',
      stroke: '#000000',
      strokeThickness: 2,
    }).setOrigin(0.5).setDepth(2);

    this.add.text(width / 2, height * 0.77, 'Dein Bestpunktstand auf diesem Geraet', {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: '#505070',
    }).setOrigin(0.5).setDepth(2);

    // Steuerung-Hinweis
    this.add.text(width / 2, height * 0.88, 'SPACE / Tippen = Springen  |  M = Ton', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: '#404060',
    }).setOrigin(0.5).setDepth(2);

    // Eingabe: Touch oder Leertaste
    // AudioService.unlock() MUSS innerhalb des Event-Handlers liegen (Safari-Anforderung)
    this.input.once('pointerdown', () => {
      AudioService.unlock();
      this.scene.start('GameScene');
    });
    if (this.input.keyboard) {
      this.input.keyboard.once('keydown-SPACE', () => {
        AudioService.unlock();
        this.scene.start('GameScene');
      });
    }
  }
}
