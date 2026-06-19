/**
 * StorageService — Story 4
 *
 * localStorage-Wrapper fuer den Highscore.
 * Faengt Fehler im Safari-Privat-Modus ab (QuotaExceededError).
 */

const KEY = 'endless_runner_hs';

export const StorageService = {
  /**
   * Liest den gespeicherten Highscore.
   * @returns {number} Highscore oder 0 falls kein Eintrag vorhanden
   */
  getHighscore() {
    try {
      return parseInt(localStorage.getItem(KEY) || '0', 10);
    } catch (_) {
      return 0;
    }
  },

  /**
   * Speichert den Score als Highscore, aber nur wenn er groesser als der aktuelle HS ist.
   * @param {number} score
   */
  saveHighscore(score) {
    try {
      const current = this.getHighscore();
      if (score > current) {
        localStorage.setItem(KEY, String(score));
      }
    } catch (_) {
      // Privat-Modus auf Safari: localStorage kann voll sein — kein Absturz
    }
  },
};
