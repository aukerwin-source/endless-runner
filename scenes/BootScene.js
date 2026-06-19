/**
 * BootScene — Story 7
 *
 * Generiert alle Pixel-Art-Texturen programmatisch via Phaser Graphics.
 * Kein externes Asset noetig — Zero-Build, kein Netzwerk-Request.
 *
 * Alle Grafiken folgen einem konsistenten 8-Bit-Stil:
 *   - Begrenzte Palette (6-8 Farben pro Element)
 *   - Harte Pixel-Kanten (kein Anti-Aliasing)
 *   - Schwarze Kontur-Pixel (1-2 px)
 *
 * Texturen werden einmalig erzeugt und von Phaser gecacht. Beim Neustart
 * der GameScene (scene.start) bleiben sie im Texture-Cache erhalten.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  preload() {
    const { width, height } = this.scale;

    const loadingText = this.add.text(width / 2, height / 2 - 30, 'Laden...', {
      fontFamily: 'monospace',
      fontSize: '24px',
      color: '#ffffff',
    }).setOrigin(0.5);

    const progressBar = this.add.graphics();
    const progressBox = this.add.graphics();
    progressBox.fillStyle(0x222222, 0.8);
    progressBox.fillRect(width / 2 - 160, height / 2, 320, 20);

    this.load.on('progress', (value) => {
      progressBar.clear();
      progressBar.fillStyle(0x00d9ff, 1);
      progressBar.fillRect(width / 2 - 158, height / 2 + 2, 316 * value, 16);
    });

    this.load.on('complete', () => {
      progressBar.destroy();
      progressBox.destroy();
      loadingText.destroy();
    });

    // Pixel-Art-Texturen werden in create() generiert — kein Netzwerk-Load noetig
  }

  create() {
    // Pixel-Art-Texturen generieren
    this._generatePlayer();
    this._generateObstacleSpike();
    this._generateObstacleBlock();
    this._generateCoin();
    this._generateGroundTile();
    this._generateStarfield();
    this._generateHudPanel();
    this._generateSpeakerOn();
    this._generateSpeakerOff();

    // Power-up-Items + Flip-Portal (Variety-Update)
    this._generatePowerupShield();
    this._generatePowerupMagnet();
    this._generatePowerupDouble();
    this._generatePowerupSlowmo();
    this._generatePowerupInvincible();
    this._generateFlipPortal();

    this.scene.start('StartScene');
  }

  // ─── Pixel-Art-Generatoren ─────────────────────────────────────────────────

  /**
   * Spieler: 40x60 px Cyan-Roboter im 8-Bit-Stil.
   * Aufbau (von oben nach unten):
   *   0-4  px  Kopf-Antenne
   *   4-20 px  Kopf (Helm)
   *   20-44 px Koerper mit Brust-Panel
   *   44-60 px Beine
   */
  _generatePlayer() {
    const KEY = '__player_placeholder__';
    if (this.textures.exists(KEY)) return;

    const W = 40, H = 60;
    const g = this.make.graphics({ x: 0, y: 0, add: false });

    // Outline
    g.fillStyle(0x003344, 1);
    g.fillRect(2, 0, W - 4, H);

    // Beine
    g.fillStyle(0x0099bb, 1);
    g.fillRect(6, 44, 10, 14);
    g.fillRect(24, 44, 10, 14);
    g.fillStyle(0x007799, 1);
    g.fillRect(6, 54, 10, 6);
    g.fillRect(24, 54, 10, 6);

    // Koerper
    g.fillStyle(0x00ccee, 1);
    g.fillRect(4, 22, W - 8, 22);
    // Brust-Panel
    g.fillStyle(0x00ffff, 1);
    g.fillRect(10, 26, 8, 6);
    g.fillStyle(0xff4444, 1);
    g.fillRect(10, 26, 4, 3);

    // Arme
    g.fillStyle(0x0099bb, 1);
    g.fillRect(0, 24, 4, 12);
    g.fillRect(W - 4, 24, 4, 12);

    // Kopf (Helm)
    g.fillStyle(0x00d9ff, 1);
    g.fillRect(6, 4, W - 12, 18);
    g.fillStyle(0xaaffff, 1);
    g.fillRect(8, 6, 6, 2);
    g.fillRect(8, 9, 2, 2);

    // Visier
    g.fillStyle(0x001a33, 1);
    g.fillRect(8, 10, W - 16, 10);
    g.fillStyle(0x00ffcc, 1);
    g.fillRect(10, 13, 5, 4);
    g.fillRect(25, 13, 5, 4);
    g.fillStyle(0xffffff, 1);
    g.fillRect(11, 14, 2, 1);
    g.fillRect(26, 14, 2, 1);

    // Antenne
    g.fillStyle(0x00ccee, 1);
    g.fillRect(18, 0, 4, 6);
    g.fillStyle(0xff4444, 1);
    g.fillRect(17, 0, 6, 3);

    g.generateTexture(KEY, W, H);
    g.destroy();
  }

  /**
   * Hindernis Stachel: 36x48 px roter Kristall-Stachel.
   */
  _generateObstacleSpike() {
    const KEY = '__obstacle_spike__';
    if (this.textures.exists(KEY)) return;

    const W = 36, H = 48;
    const g = this.make.graphics({ x: 0, y: 0, add: false });

    // Outline
    g.fillStyle(0x880000, 1);
    g.fillTriangle(W / 2, 0, 0, H, W, H);

    // Haupt-Farbe
    g.fillStyle(0xdd2222, 1);
    g.fillTriangle(W / 2, 3, 2, H - 2, W - 2, H - 2);

    // Mittlerer Highlight
    g.fillStyle(0xff6666, 1);
    g.fillTriangle(W / 2, 8, W / 2 - 6, H - 6, W / 2 + 6, H - 6);

    // Glaenzende Spitze
    g.fillStyle(0xffcccc, 1);
    g.fillTriangle(W / 2, 8, W / 2 - 2, 20, W / 2 + 2, 20);

    // Basis
    g.fillStyle(0xaa1111, 1);
    g.fillRect(0, H - 4, W, 4);

    g.generateTexture(KEY, W, H);
    g.destroy();
  }

  /**
   * Hindernis Block: 44x44 px gruener Stein-Block mit 8-Bit-Textur.
   */
  _generateObstacleBlock() {
    const KEY = '__obstacle_block__';
    if (this.textures.exists(KEY)) return;

    const W = 44, H = 44;
    const g = this.make.graphics({ x: 0, y: 0, add: false });

    g.fillStyle(0x115533, 1);
    g.fillRect(0, 0, W, H);

    g.fillStyle(0x22aa55, 1);
    g.fillRect(2, 2, W - 4, H - 4);

    // Top-Highlight
    g.fillStyle(0x44cc77, 1);
    g.fillRect(2, 2, W - 4, 6);
    g.fillStyle(0x33bb66, 1);
    g.fillRect(2, 2, 6, H - 4);

    // Riss-Details
    g.fillStyle(0x115533, 1);
    g.fillRect(12, 8,  2, 10);
    g.fillRect(14, 16, 8, 2);
    g.fillRect(28, 20, 2, 14);
    g.fillRect(20, 30, 8, 2);

    // Moos-Punkte
    g.fillStyle(0x88ffaa, 1);
    g.fillRect(6,  6,  3, 3);
    g.fillRect(34, 10, 3, 3);
    g.fillRect(10, 32, 3, 3);
    g.fillRect(30, 36, 3, 3);

    g.generateTexture(KEY, W, H);
    g.destroy();
  }

  /**
   * Muenze: 28x28 px goldene Pixel-Art-Muenze.
   */
  _generateCoin() {
    const KEY = '__coin__';
    if (this.textures.exists(KEY)) return;

    const D = 28;
    const R = D / 2;
    const g = this.make.graphics({ x: 0, y: 0, add: false });

    g.fillStyle(0x885500, 1);
    g.fillCircle(R, R + 1, R - 2);

    g.fillStyle(0xf5a623, 1);
    g.fillCircle(R, R, R - 2);

    g.fillStyle(0xfde68a, 1);
    g.fillCircle(R, R, R - 5);

    g.fillStyle(0xc87000, 1);
    g.fillRect(R - 4, R - 5, 8, 2);
    g.fillRect(R - 4, R + 3, 8, 2);
    g.fillRect(R - 1, R - 7, 2, 14);

    g.fillStyle(0xffffff, 1);
    g.fillRect(R - 5, R - 6, 3, 2);

    g.generateTexture(KEY, D, D);
    g.destroy();
  }

  /**
   * Boden-Kachel: 390x60 px scrollbarer Boden-Streifen mit Pflastermuster.
   */
  _generateGroundTile() {
    const KEY = '__ground_tile__';
    if (this.textures.exists(KEY)) return;

    const W = 390, H = 60;
    const g = this.make.graphics({ x: 0, y: 0, add: false });

    g.fillStyle(0x0d1a30, 1);
    g.fillRect(0, 0, W, H);

    // Leuchtende Oberlinie
    g.fillStyle(0x00d9ff, 1);
    g.fillRect(0, 0, W, 3);

    // Pflaster-Muster
    const TILE_W = 48, TILE_H = 28;
    for (let row = 0; row < 2; row++) {
      const offsetX = row % 2 === 0 ? 0 : TILE_W / 2;
      for (let col = -1; col < Math.ceil(W / TILE_W) + 1; col++) {
        const tx = col * TILE_W + offsetX;
        const ty = 4 + row * TILE_H;

        g.fillStyle(0x16213e, 1);
        g.fillRect(tx + 1, ty + 1, TILE_W - 2, TILE_H - 2);

        g.fillStyle(0x1e2d4a, 1);
        g.fillRect(tx + 2, ty + 2, TILE_W - 4, 4);
        g.fillRect(tx + 2, ty + 2, 4, TILE_H - 4);

        g.fillStyle(0x0a1020, 1);
        g.fillRect(tx, ty, TILE_W, 1);
        g.fillRect(tx, ty, 1, TILE_H);
      }
    }

    g.generateTexture(KEY, W, H);
    g.destroy();
  }

  /**
   * Sternenhimmel-Textur: 390x200 px mit deterministischen Sternen.
   */
  _generateStarfield() {
    const KEY = '__starfield__';
    if (this.textures.exists(KEY)) return;

    const W = 390, H = 200;
    const g = this.make.graphics({ x: 0, y: 0, add: false });

    g.fillStyle(0x0a0a1a, 1);
    g.fillRect(0, 0, W, H);
    g.fillStyle(0x0d0d22, 1);
    g.fillRect(0, H * 0.4, W, H * 0.6);
    g.fillStyle(0x10102a, 1);
    g.fillRect(0, H * 0.7, W, H * 0.3);

    // Deterministische Sterne (x, y, groesse)
    const stars = [
      [20,15,2],[65,40,1],[110,10,2],[155,55,1],[200,25,2],
      [245,8,1],[290,45,2],[335,18,1],[375,38,2],[15,80,1],
      [80,95,2],[140,70,1],[190,90,2],[230,60,1],[270,85,2],
      [310,75,1],[360,65,2],[40,130,1],[100,120,2],[170,140,1],
      [220,110,2],[260,135,1],[300,115,2],[350,125,1],[385,105,2],
      [55,30,1],[125,85,1],[180,15,2],[240,100,1],[320,50,1],
    ];

    for (const [sx, sy, sz] of stars) {
      g.fillStyle(sz === 2 ? 0xeeeeff : 0x8888bb, 1);
      g.fillRect(sx, sy, sz, sz);
      if (sz === 2) {
        g.fillStyle(0xffffff, 0.5);
        g.fillRect(sx - 1, sy, 1, sz);
        g.fillRect(sx + sz, sy, 1, sz);
      }
    }

    g.generateTexture(KEY, W, H);
    g.destroy();
  }

  /**
   * HUD-Panel-Hintergrund fuer Score-Anzeige.
   */
  _generateHudPanel() {
    const KEY = '__hud_panel__';
    if (this.textures.exists(KEY)) return;

    const W = 160, H = 36;
    const g = this.make.graphics({ x: 0, y: 0, add: false });

    g.fillStyle(0x000000, 0.6);
    g.fillRect(0, 0, W, H);
    g.lineStyle(2, 0x00d9ff, 0.8);
    g.strokeRect(0, 0, W, H);
    // Pixel-Art-Ecken abschneiden
    g.fillStyle(0x000000, 1);
    g.fillRect(0, 0, 2, 2);
    g.fillRect(W - 2, 0, 2, 2);
    g.fillRect(0, H - 2, 2, 2);
    g.fillRect(W - 2, H - 2, 2, 2);

    g.generateTexture(KEY, W, H);
    g.destroy();
  }

  /**
   * Lautsprecher-Icon "Ton an": 28x28 px 8-Bit-Pixel-Art.
   * Ersetzt das frueher genutzte Lautsprecher-Emoji (renderte je nach
   * iOS-Version unterschiedlich und brach den 8-Bit-Look). Aufbau: cyan Box
   * + Konus, daneben drei aufsteigende Schallwellen-Striche.
   */
  _generateSpeakerOn() {
    const KEY = '__speaker_on__';
    if (this.textures.exists(KEY)) return;

    const W = 28, H = 28;
    const g = this.make.graphics({ x: 0, y: 0, add: false });

    const C = 0x00d9ff;       // Haupt-Cyan
    const CD = 0x007799;      // dunkleres Cyan (Schatten)
    const WAVE = 0xaaffff;    // helle Schallwellen

    // Lautsprecher-Box (Korpus)
    g.fillStyle(CD, 1);
    g.fillRect(3, 10, 6, 8);
    g.fillStyle(C, 1);
    g.fillRect(4, 11, 5, 6);

    // Konus (Trichter) — gestufte Pixel-Treppe nach rechts groesser
    g.fillStyle(CD, 1);
    g.fillRect(9, 7, 2, 14);
    g.fillRect(11, 5, 2, 18);
    g.fillStyle(C, 1);
    g.fillRect(9, 9, 2, 10);
    g.fillRect(11, 7, 2, 14);

    // Schallwellen (drei aufsteigende Striche)
    g.fillStyle(WAVE, 1);
    g.fillRect(16, 12, 2, 4);
    g.fillRect(19, 9, 2, 10);
    g.fillRect(22, 6, 2, 16);

    g.generateTexture(KEY, W, H);
    g.destroy();
  }

  /**
   * Lautsprecher-Icon "Ton aus": 28x28 px 8-Bit-Pixel-Art.
   * Ersetzt das frueher genutzte Mute-Emoji. Gleicher Lautsprecher-Korpus in
   * gedaempftem Grau, Schallwellen ersetzt durch ein rotes Kreuz (X).
   */
  _generateSpeakerOff() {
    const KEY = '__speaker_off__';
    if (this.textures.exists(KEY)) return;

    const W = 28, H = 28;
    const g = this.make.graphics({ x: 0, y: 0, add: false });

    const GR = 0x707088;      // gedaempftes Grau
    const GRD = 0x40405a;     // dunkleres Grau (Schatten)
    const X = 0xe94560;       // rotes Mute-Kreuz

    // Lautsprecher-Box (Korpus, grau)
    g.fillStyle(GRD, 1);
    g.fillRect(3, 10, 6, 8);
    g.fillStyle(GR, 1);
    g.fillRect(4, 11, 5, 6);

    // Konus (grau)
    g.fillStyle(GRD, 1);
    g.fillRect(9, 7, 2, 14);
    g.fillRect(11, 5, 2, 18);
    g.fillStyle(GR, 1);
    g.fillRect(9, 9, 2, 10);
    g.fillRect(11, 7, 2, 14);

    // Rotes Kreuz (X) — zwei diagonale Pixel-Linien
    g.fillStyle(X, 1);
    for (let i = 0; i < 9; i++) {
      g.fillRect(16 + i, 6 + i, 2, 2);   // Diagonale  \
      g.fillRect(16 + i, 22 - i, 2, 2);  // Diagonale  /
    }

    g.generateTexture(KEY, W, H);
    g.destroy();
  }

  // ─── Power-up-Items (Variety-Update) ────────────────────────────────────────
  // Alle 30x30 px, dunkles Badge + farbiges Symbol im 8-Bit-Stil.

  /** Schild-Item: cyan Schild auf dunklem Badge. */
  _generatePowerupShield() {
    const KEY = '__pu_shield__';
    if (this.textures.exists(KEY)) return;
    const D = 30, g = this.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0x0a1a2a, 1); g.fillCircle(15, 15, 15);
    g.fillStyle(0x0a4a7a, 1); g.fillRect(7, 6, 16, 10); g.fillTriangle(7, 16, 23, 16, 15, 27);
    g.fillStyle(0x3ab0ff, 1); g.fillRect(9, 8, 12, 8);  g.fillTriangle(9, 16, 21, 16, 15, 24);
    g.fillStyle(0xbfeaff, 1); g.fillRect(11, 9, 3, 9);
    g.generateTexture(KEY, D, D); g.destroy();
  }

  /** Magnet-Item: roter U-Magnet mit grauen Polen. */
  _generatePowerupMagnet() {
    const KEY = '__pu_magnet__';
    if (this.textures.exists(KEY)) return;
    const D = 30, g = this.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0x0a1a2a, 1); g.fillCircle(15, 15, 15);
    g.fillStyle(0xe94560, 1);
    g.fillRect(7, 8, 5, 13); g.fillRect(18, 8, 5, 13); g.fillRect(7, 17, 16, 4);
    g.fillStyle(0xcfd6e0, 1); g.fillRect(7, 8, 5, 4); g.fillRect(18, 8, 5, 4);
    g.generateTexture(KEY, D, D); g.destroy();
  }

  /** Doppelpunkte-Item: zwei goldene Münzen (= ×2 Punkte). */
  _generatePowerupDouble() {
    const KEY = '__pu_double__';
    if (this.textures.exists(KEY)) return;
    const D = 30, g = this.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0x0a1a2a, 1); g.fillCircle(15, 15, 15);
    const coin = (cx, cy) => {
      g.fillStyle(0xc87000, 1); g.fillCircle(cx, cy + 1, 7);
      g.fillStyle(0xf5a623, 1); g.fillCircle(cx, cy, 7);
      g.fillStyle(0xfde68a, 1); g.fillCircle(cx, cy, 3);
    };
    coin(11, 17); coin(20, 12);
    g.generateTexture(KEY, D, D); g.destroy();
  }

  /** Zeitlupe-Item: hellblaue Uhr. */
  _generatePowerupSlowmo() {
    const KEY = '__pu_slowmo__';
    if (this.textures.exists(KEY)) return;
    const D = 30, g = this.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0x0a1a2a, 1); g.fillCircle(15, 15, 15);
    g.fillStyle(0xbfeaff, 1); g.fillCircle(15, 15, 10);
    g.fillStyle(0x0a1a2a, 1); g.fillCircle(15, 15, 8);
    g.fillStyle(0xbfeaff, 1);
    g.fillRect(14, 9, 2, 7);   // Zeiger nach oben
    g.fillRect(15, 14, 6, 2);  // Zeiger nach rechts
    g.fillCircle(15, 15, 2);
    g.generateTexture(KEY, D, D); g.destroy();
  }

  /** Unbesiegbar-Item: leuchtender Funkel-Stern. */
  _generatePowerupInvincible() {
    const KEY = '__pu_invincible__';
    if (this.textures.exists(KEY)) return;
    const D = 30, g = this.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0x2a1a05, 1); g.fillCircle(15, 15, 15);
    g.fillStyle(0xffe14d, 1);
    g.fillTriangle(15, 2, 11, 15, 19, 15);    // oben
    g.fillTriangle(15, 28, 11, 15, 19, 15);   // unten
    g.fillTriangle(2, 15, 15, 11, 15, 19);    // links
    g.fillTriangle(28, 15, 15, 11, 15, 19);   // rechts
    g.fillStyle(0xfff7c0, 1); g.fillCircle(15, 15, 3);
    g.generateTexture(KEY, D, D); g.destroy();
  }

  /**
   * Flip-Portal: hohes vertikales Tor (zwei leuchtende Säulen + Flip-Chevrons),
   * Mitte transparent. Wird in der GameScene auf die Spielfeldhöhe skaliert,
   * damit der Spieler es auf Boden ODER Decke durchläuft.
   */
  _generateFlipPortal() {
    const KEY = '__flip_portal__';
    if (this.textures.exists(KEY)) return;
    const W = 44, H = 700, g = this.make.graphics({ x: 0, y: 0, add: false });
    // Säulen
    g.fillStyle(0x9b5cff, 1); g.fillRect(0, 0, 6, H); g.fillRect(W - 6, 0, 6, H);
    g.fillStyle(0xc9a3ff, 1); g.fillRect(6, 0, 2, H); g.fillRect(W - 8, 0, 2, H);
    // Flip-Chevrons (Doppelpfeil hoch/runter), gleichmäßig verteilt
    g.fillStyle(0x00e5ff, 1);
    for (let i = 1; i <= 5; i++) {
      const cy = (H / 6) * i;
      g.fillTriangle(W / 2, cy - 12, W / 2 - 9, cy, W / 2 + 9, cy);     // ▲
      g.fillTriangle(W / 2, cy + 12, W / 2 - 9, cy, W / 2 + 9, cy);     // ▼
    }
    g.generateTexture(KEY, W, H); g.destroy();
  }
}
