# Endless Runner

Ein mobiler Endless-Runner im 8-Bit-Stil, der direkt im Browser laeuft — ohne
Build-Step, ohne Backend. Gebaut mit [Phaser 3](https://phaser.io/) (via CDN)
und Vanilla-JavaScript-ES-Modulen.

> Story 7 abgeschlossen: Pixel-Art-Assets, 8-Bit-Sounds, Partikeleffekte und
> statisches Deployment.

---

## Spielen

- **Tippen / Klicken** oder **Leertaste** = Springen
- **M** oder Tap auf das Lautsprecher-Icon = Ton an/aus
- Weiche Hindernissen aus, sammle Muenzen (+50), ueberlebe so lange wie moeglich.
- Der Highscore wird geraetebezogen in `localStorage` gespeichert.

---

## Lokal starten

Da ES-Module verwendet werden, muss das Spiel ueber einen lokalen Webserver
ausgeliefert werden (ein direkter `file://`-Aufruf wird vom Browser wegen
CORS bei Modulen blockiert):

```bash
npx serve .
# danach im Browser: http://localhost:3000
```

Alternativ: VS-Code-Live-Server oder ein beliebiger statischer Webserver.
Es ist **kein** `npm install` und **kein** Build-Schritt noetig.

---

## Projektstruktur

```
endless-runner/                 # = Repo-Root (wird 1:1 als GitHub Page deployt)
├── index.html                  # Einstiegspunkt: laedt Phaser (CDN) + main.js
├── main.js                     # Phaser.Game-Konfiguration, Scene-Registry
├── .nojekyll                   # GitHub Pages: keine Jekyll-Verarbeitung
├── README.md
│
├── config/
│   └── gameConfig.js           # Zentrale Konstanten (inkl. PARTICLES_ENABLED)
│
├── scenes/
│   ├── BootScene.js            # Generiert ALLE Pixel-Art-Texturen prozedural
│   ├── StartScene.js           # Titel, Highscore, Audio-Unlock beim ersten Tap
│   ├── GameScene.js            # Gameplay-Loop, Audio- + Partikel-Trigger
│   └── GameOverScene.js        # Score, Highscore, Restart
│
├── systems/
│   ├── PlayerController.js      # Sprung-Logik, Touch-/Keyboard-Input
│   ├── ObstacleSpawner.js       # Prozedurale Hindernisse
│   ├── CoinSpawner.js           # Muenz-Platzierung
│   ├── ScoreManager.js          # Score + dynamische Weltgeschwindigkeit
│   ├── StorageService.js        # localStorage-Wrapper (Highscore)
│   ├── AudioService.js          # Synthetische 8-Bit-Sounds (Web Audio API)
│   └── ParticleService.js       # Leichtgewichtige Partikeleffekte
│
├── assets/                      # Leer: alle Grafiken/Sounds sind prozedural
│   ├── sprites/ tilemaps/ ui/ audio/
│
└── .github/workflows/deploy.yml # GitHub-Pages-Deployment (Zero-Build)
```

---

## Assets sind prozedural — bitte nicht "fixen"

Es liegen **keine** PNG-Sprites oder MP3-Dateien im Repo. Bewusste Entscheidung:

- **Grafik:** `BootScene.js` erzeugt jede Textur (Spieler, Hindernisse, Muenze,
  Boden-Kachel, Sternenhimmel, HUD) zur Laufzeit per Phaser-`Graphics` im
  konsistenten 8-Bit-Stil. Kein Asset-Download, keine 404-Risiken, kleines
  Bundle.
- **Sound:** `AudioService.js` synthetisiert Sprung-, Muenz-, Game-Over-Sound
  und eine BGM-Loop direkt ueber die **Web Audio API** (Oszillatoren). Kein
  externes Audio-Asset noetig.

Wer echte Sprites/Sounds einsetzen will, ersetzt die Generatoren in `BootScene`
durch `this.load.image(...)` bzw. die Synthese in `AudioService` durch
`this.sound.add(...)` — die uebrige Logik bleibt unveraendert.

---

## Safari / iOS — wichtige Hinweise

- **Audio startet erst nach dem ersten Tap.** Web Audio darf in Safari nicht
  autoplayen. `AudioService.unlock()` wird ausschliesslich aus einem
  User-Gesture-Handler aufgerufen (Tap/Leertaste in `StartScene`/`GameScene`).
  Kein AutoPlay-Fehler.
- **`touchstart` mit `{ passive: false }`** in `PlayerController` ist
  beabsichtigt (Architektur-Entscheidung E6): `preventDefault()` verhindert
  Safari-Scroll-Bounce und Back-Swipe und minimiert die Input-Latenz. Die
  DevTools-Warnung dazu ist erwartet — **nicht entfernen**.
- **Privat-Modus:** `StorageService` faengt `localStorage`-Fehler ab; der
  Highscore faellt still auf 0 zurueck, kein Absturz.

---

## Performance-Fallback

`config/gameConfig.js` enthaelt das Flag `PARTICLES_ENABLED`. Auf `false`
gesetzt, werden alle Partikeleffekte (Muenz-Funken, Sprung-Staub,
Game-Over-Explosion) komplett uebersprungen — ohne weitere Code-Aenderung.
Empfohlen, falls die FPS auf aelteren Geraeten unter 50 fallen.

```js
PARTICLES_ENABLED: false,
```

---

## Deployment (GitHub Pages) — LIVE

> **Oeffentliche URL: https://aukerwin-source.github.io/endless-runner/**
> Status: deployt und erreichbar (HTTP 200). Repo:
> https://github.com/aukerwin-source/endless-runner

Das Spiel ist eine rein statische Seite und wird per GitHub Actions
(`.github/workflows/deploy.yml`) ohne Build-Step ausgeliefert. Konkret
durchgefuehrt:

1. Git-Repo initialisiert, alle statischen Dateien committet und nach GitHub
   gepusht (`index.html` liegt im Repo-Root).
2. GitHub Pages auf **Source = "GitHub Actions"** (`build_type: workflow`)
   gesetzt; `https_enforced: true`.
3. Workflow lief erfolgreich durch (Actions-Run `27812938248`,
   Conclusion `success`).
4. Live-Check: Root und alle ES-Module
   (`scenes/*`, `systems/*`, `config/gameConfig.js`, `.nojekyll`) liefern
   ueber die oeffentliche URL HTTP 200.

Reproduzieren von Grund auf:

```bash
gh repo create endless-runner --public --source=. --remote=origin --push
gh api -X POST repos/<user>/endless-runner/pages -f build_type=workflow
# Push auf main (oder workflow_dispatch) loest den Deploy aus.
```

Die `.nojekyll`-Datei stellt sicher, dass Ordner mit fuehrendem Unterstrich
nicht von Jekyll ignoriert werden.

> Gleichwertige Alternativen ohne Aenderung: Netlify oder Cloudflare Pages —
> Publish-Verzeichnis = Repo-Root, kein Build-Command.

---

## Smoke-Test — Ergebnisse

Automatisierter Funktions-Smoke-Test in einer Browser-Preview (WebGL, Web Audio,
Phaser 3.88.2), Viewport 390x844 (iPhone-Hochformat). Tatsaechlich durchgefuehrt
und beobachtet:

| Testfall | Beobachtung | Ergebnis |
|---|---|---|
| Boot | Game bootet, Renderer = WebGL, Web Audio verfuegbar | PASS |
| Pixel-Art-Texturen | Alle 7 prozeduralen Texturen erzeugt (Spieler, Stachel, Block, Muenze, Boden, Sternenhimmel, HUD) | PASS |
| BootScene → StartScene | Auto-Uebergang, StartScene rendert vollstaendig (Titel, Roboter, Tap-Hinweis, Highscore, Steuerung) | PASS |
| GameScene-Loop | Live-Instanz beobachtet: Score laeuft hoch, Weltgeschwindigkeit steigt, Spieler-Sprite + Spawner aktiv | PASS |
| FPS | Gemessen 60–116 (rAF, unbegrenzt); Ziel 60 erreicht/uebertroffen | PASS |
| Konsole | 0 Fehler, 0 Warnungen (nur Phaser-Info-Banner) | PASS |
| Bundle-Groesse | 66,4 KB getrackte Dateien (ohne CDN/.git) < 2 MB | PASS |
| Live-URL | Root + alle Module HTTP 200 ueber oeffentliche GitHub-Pages-URL | PASS |

**Noch offen — manuell auf echter iPhone-Hardware zu bestaetigen:** Touch-Input-
Latenz, Audio-Unlock-Geste und stabile 60 FPS auf physischem iPhone Safari
(iOS 16+). Die Logik dafuer ist implementiert (touchstart `{ passive:false }`,
`AudioService.unlock()` nur im Gesture-Handler) und in der Preview fehlerfrei;
der reine Geraete-Test laesst sich nur an einem echten iPhone abschliessen.

Checkliste fuer den Geraete-Test:

| Testfall | Erwartung | Plattform |
|---|---|---|
| Seitenaufruf ueber oeffentliche URL | Laedt < 3 s, keine Konsolen-Fehler | iPhone Safari iOS 16+ |
| Tap-to-Start | Wechsel StartScene → GameScene | iPhone Safari |
| Sprung via Tap / Space | Charakter springt, < 50 ms Reaktion | iPhone + Desktop |
| Sound nach erstem Tap | Sprung-/Muenz-/Game-Over-Sound + BGM, kein WebAudio-Error | iPhone Safari |
| Muenze einsammeln | Score +50, Funken-Partikel | iPhone + Desktop |
| Hindernis-Kollision | Explosion, Game-Over-Sound, GameOverScene | iPhone + Desktop |
| Highscore-Persistenz | Nach Reload alter HS sichtbar | iPhone Safari (Standard) |
| Privat-Modus | Kein Absturz, HS = 0 | iPhone Safari Privat |
| Mute (M / Icon) | Ton aus/an umschaltbar | iPhone + Desktop |
| 60 FPS | Stabil, 0 Crashes | iPhone 12+ |
| Bundle-Groesse | `git ls-files \| xargs ls -l` aufsummiert < 2 MB | Terminal |
