/**
 * ParticleService — Story 7
 *
 * Leichtgewichtige Partikeleffekte via Phaser Graphics-Objekte.
 * Aktivierung gesteuert durch CONFIG.PARTICLES_ENABLED (Performance-Fallback).
 *
 * Kein Phaser-Particle-Manager noetig — direkte Tweens auf kleinen Rechtecken
 * sind auf alteren iPhones zuverlaessiger als Emitter-basierte Systeme.
 */
import { CONFIG } from '../config/gameConfig.js';

export class ParticleService {
  /**
   * @param {Phaser.Scene} scene
   */
  constructor(scene) {
    this._scene = scene;
  }

  /**
   * Muenz-Collect-Effekt: goldene Partikel spruehen nach oben.
   * @param {number} x
   * @param {number} y
   */
  emitCoinCollect(x, y) {
    if (!CONFIG.PARTICLES_ENABLED) return;
    const COUNT = 6;
    for (let i = 0; i < COUNT; i++) {
      this._emitParticle(x, y, {
        color: 0xf5a623,
        size: 4,
        angle: -90 + (Math.random() - 0.5) * 120,
        speed: 60 + Math.random() * 80,
        life: 400,
      });
    }
  }

  /**
   * Sprung-Staubwolke: weiße/graue Partikel am Boden nach unten/seitlich.
   * @param {number} x
   * @param {number} y
   */
  emitJumpDust(x, y) {
    if (!CONFIG.PARTICLES_ENABLED) return;
    const COUNT = 4;
    for (let i = 0; i < COUNT; i++) {
      this._emitParticle(x, y, {
        color: 0xaaddff,
        size: 3,
        angle: 150 + Math.random() * 60,
        speed: 30 + Math.random() * 50,
        life: 250,
      });
    }
  }

  /**
   * Game-Over-Explosion: rote Partikel in alle Richtungen.
   * @param {number} x
   * @param {number} y
   */
  emitExplosion(x, y) {
    if (!CONFIG.PARTICLES_ENABLED) return;
    const COUNT = 12;
    for (let i = 0; i < COUNT; i++) {
      this._emitParticle(x, y, {
        color: i % 2 === 0 ? 0xe94560 : 0xffaa00,
        size: 5 + Math.random() * 4,
        angle: (i / COUNT) * 360,
        speed: 80 + Math.random() * 120,
        life: 600,
      });
    }
  }

  // ─── Private ────────────────────────────────────────────────────────────────

  _emitParticle(x, y, { color, size, angle, speed, life }) {
    const scene = this._scene;
    // Kleines Rechteck als Partikel-Proxy.
    // Texturschluessel enthaelt Farbe UND Groesse, damit die in emitExplosion()
    // pro Partikel variierende Groesse (5-9 px) erhalten bleibt. Wuerde der
    // Schluessel nur die Farbe enthalten, faenden alle weiteren Partikel
    // derselben Farbe die zuerst gebackene Groesse vor (kein Groessen-Variation).
    // size kann ein Float sein (Math.random()) — auf ganze Pixel runden, damit
    // der Cache nicht mit faktisch identischen Texturen ueberfuellt wird.
    const sizePx = Math.max(1, Math.round(size));
    const KEY = `__particle_${color}_${sizePx}__`;
    if (!scene.textures.exists(KEY)) {
      const g = scene.make.graphics({ x: 0, y: 0, add: false });
      g.fillStyle(color, 1);
      g.fillRect(0, 0, sizePx, sizePx);
      g.generateTexture(KEY, sizePx, sizePx);
      g.destroy();
    }
    const p = scene.add.image(x, y, KEY).setDepth(30);

    const rad = Phaser.Math.DegToRad(angle);
    const vx  = Math.cos(rad) * speed;
    const vy  = Math.sin(rad) * speed;

    scene.tweens.add({
      targets: p,
      x: x + vx * (life / 1000),
      y: y + vy * (life / 1000) + 40,   // leichte Gravitation durch y-Offset
      alpha: 0,
      scaleX: 0.1,
      scaleY: 0.1,
      duration: life,
      ease: 'Quad.easeOut',
      onComplete: () => p.destroy(),
    });
  }
}
