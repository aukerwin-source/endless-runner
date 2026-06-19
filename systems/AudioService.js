/**
 * AudioService — Story 7
 *
 * Synthetische 8-Bit-Sounds via Web Audio API.
 * Kein AutoPlay: Audio-Context wird erst nach erstem User-Gesture entsperrt.
 * Kein externes Asset noetig — kein Netzwerk-Request, kein Datei-Download.
 *
 * Architektur-Entscheidung (Safari-Kompatibilitaet):
 *   Web Audio darf erst nach einem User-Gesture starten. Wir erstellen den
 *   AudioContext on-demand beim ersten play()-Aufruf. Da der erste Aufruf
 *   immer aus einem Event-Handler (Touch / Click) stammt, ist die Geste
 *   garantiert vorhanden.
 *
 *   Alternative Phaser-Audio (this.sound.add) schlaegt auf Safari fehl,
 *   wenn kein echtes Datei-Asset vorhanden ist. Daher direkte Web-Audio-API.
 */

export const AudioService = {
  _ctx: null,
  _unlocked: false,
  _muted: false,

  /**
   * Muss beim ersten User-Gesture aufgerufen werden (z.B. in StartScene
   * beim Tap-Handler). Danach laeuft der AudioContext dauerhaft.
   */
  unlock() {
    if (this._unlocked) return;
    try {
      // eslint-disable-next-line no-undef
      this._ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (this._ctx.state === 'suspended') {
        this._ctx.resume();
      }
      this._unlocked = true;
    } catch (_) {
      // Kein Web-Audio-Support: stille Degradierung
    }
  },

  /**
   * Schaltet den Ton stummm / wieder an.
   */
  toggleMute() {
    this._muted = !this._muted;
    return this._muted;
  },

  isMuted() {
    return this._muted;
  },

  // ─── Private Hilfsmethode ──────────────────────────────────────────────────

  /**
   * Erzeugt einen einfachen Synthese-Sound.
   * @param {object} opts
   * @param {string}   opts.type       - 'square'|'sine'|'sawtooth'|'triangle'
   * @param {number}   opts.freq       - Startfrequenz in Hz
   * @param {number}   [opts.freqEnd]  - Endfrequenz (Pitch-Sweep); standard = freq
   * @param {number}   opts.duration   - Laenge in Sekunden
   * @param {number}   [opts.gain]     - Lautstaerke 0–1 (default 0.25)
   * @param {number}   [opts.decay]    - Ausklingang-Exponent (default 2)
   */
  _play({ type = 'square', freq, freqEnd, duration, gain = 0.25, decay = 2 }) {
    if (!this._unlocked || this._muted || !this._ctx) return;
    try {
      const ctx   = this._ctx;
      const now   = ctx.currentTime;

      const osc   = ctx.createOscillator();
      const gainN = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (freqEnd !== undefined) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(freqEnd, 1), now + duration);
      }

      gainN.gain.setValueAtTime(gain, now);
      gainN.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(gainN);
      gainN.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + duration + 0.01);
    } catch (_) {
      // AudioContext moeglicherweise geschlossen — keine Aktion
    }
  },

  // ─── Oeffentliche Sound-Events ─────────────────────────────────────────────

  /**
   * Sprung-Sound: kurzer aufsteigender Ton (8-Bit-Feeling).
   */
  playJump() {
    this._play({ type: 'square', freq: 220, freqEnd: 440, duration: 0.12, gain: 0.22 });
  },

  /**
   * Muenz-Collect: heller Pling-Ton.
   */
  playCoin() {
    // Zwei Noten kurz hintereinander fuer "pling" Feeling
    this._play({ type: 'square', freq: 660, freqEnd: 880, duration: 0.08, gain: 0.18 });
    setTimeout(() => {
      this._play({ type: 'square', freq: 880, freqEnd: 1320, duration: 0.10, gain: 0.14 });
    }, 60);
  },

  /**
   * Game-Over-Sound: absteigender Ton-Sweep.
   */
  playGameOver() {
    this._play({ type: 'sawtooth', freq: 440, freqEnd: 110, duration: 0.6, gain: 0.28 });
  },

  /**
   * Hintergrundmusik: einfache 8-Bit-Loop-Melodie.
   * Laeuft in einem rekursiven setTimeout-Loop.
   * Wird mit stopBgm() gestoppt.
   */
  startBgm() {
    if (!this._unlocked || this._muted || !this._ctx || this._bgmRunning) return;
    this._bgmRunning = true;

    // Einfache Pentatonik-Sequenz (C-Moll-Pentatonik)
    const notes = [261, 311, 349, 415, 466, 523, 466, 415, 349, 311];
    let idx = 0;
    const step = 160; // ms pro Note

    const tick = () => {
      if (!this._bgmRunning || !this._unlocked) return;
      const freq = notes[idx % notes.length];
      this._play({ type: 'square', freq, freqEnd: freq, duration: step / 1000 * 0.85, gain: 0.07 });
      idx++;
      this._bgmTimer = setTimeout(tick, step);
    };

    tick();
  },

  stopBgm() {
    this._bgmRunning = false;
    if (this._bgmTimer) {
      clearTimeout(this._bgmTimer);
      this._bgmTimer = null;
    }
  },
};
