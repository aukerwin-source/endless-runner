# Endless Runner

Ein mobiler Endless-Runner im 8-Bit-Stil, der direkt im Browser laeuft — ohne
Build-Step, ohne Backend. Gebaut mit [Phaser 3](https://phaser.io/) (via CDN)
und Vanilla-JavaScript-ES-Modulen.

> Story 7: Pixel-Art-Assets (vollstaendig prozedural, kein Emoji), 8-Bit-Sounds
> mit iOS-gehaertetem Audio-Unlock, Partikeleffekte und statisches Deployment.
> Code-seitig fertig und in einer Browser-Engine fehlerfrei verifiziert; der
> finale Smoke-Test auf physischer iPhone-Hardware (AC 7) ist als Protokoll
> vorbereitet und vom Nutzer auszufuehren (siehe Abschnitt "Smoke-Test").

---

## Spielen

- **Tippen / Klicken** oder **Leertaste** = Springen (am Boden/an der Decke)
- **Nochmal tippen in der Luft** = Schnellfall ("Dive") zurueck zur Oberflaeche
- **M** oder Tap auf das Lautsprecher-Icon = Ton an/aus
- Weiche Hindernissen aus, sammle Muenzen (+50), ueberlebe so lange wie moeglich.
- Der Highscore wird geraetebezogen in `localStorage` gespeichert.

### Power-ups

Schwebende Items aktivieren zeitlich begrenzte Effekte:

| Item | Effekt |
|------|--------|
| 💥 **Unbesiegbar** | Rennt durch Hindernisse, zerstoert sie fuer Bonuspunkte (+30) statt Game Over |
| 🛡️ **Schild** | Faengt genau einen Treffer ab |
| 🧲 **Magnet** | Zieht Muenzen in der Naehe automatisch an |
| ✨ **x2** | Verdoppelt kurzzeitig den Score-Zuwachs |
| ⏱️ **Zeitlupe** | Verlangsamt die Welt fuer knappe Stellen |

Das HUD oben links zeigt aktive Effekte mit Restlaufzeit-Balken.

### Welten & Gravity-Flip

Mit steigendem Score wechselt die Welt (Palette + Tempo). Ab **Welt 2** erscheinen
**Flip-Portale**: durchlaeuft man eines, dreht sich die Schwerkraft um — man rennt
auf der **Decke** weiter. Hindernisse haengen dann auch von oben herab. Sprung
und Dive richten sich automatisch nach der aktuellen Oberflaeche.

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
  Boden-Kachel, Sternenhimmel, HUD **sowie die beiden Lautsprecher-Icons
  `__speaker_on__`/`__speaker_off__`**) zur Laufzeit per Phaser-`Graphics` im
  konsistenten 8-Bit-Stil. Kein Asset-Download, keine 404-Risiken, kleines
  Bundle.
- **Kein Emoji mehr im Spiel-UI:** Frueher nutzten StartScene (Roboter) und der
  Mute-Button (Lautsprecher) Unicode-Emojis. Diese rendern je nach iOS-Version
  unterschiedlich und brachen den 8-Bit-Look. Sie sind jetzt durch prozedurale
  Pixel-Art-Texturen ersetzt — der Titel-Roboter ist das echte Spieler-Sprite
  (`__player_placeholder__`), das Mute-Icon nutzt die neuen Speaker-Texturen.
  Dadurch identisches Rendering auf allen Geraeten.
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
- **Defensives Audio-Unlock (iOS-Haertung).** `AudioContext.resume()` ist
  asynchron und kann auf manchem iOS-Safari erst verzoegert nach `running`
  wechseln. Damit der allererste `playJump()` direkt nach `scene.start` nicht an
  einen noch `suspended` Context gehaengt und verschluckt wird, prueft `_play()`
  vor jedem Ton `ctx.state !== 'running'` und ruft `resume()` defensiv nach
  (`_tryResume()`). Toene, die in den seltenen Frames vor dem Aufloesen fallen,
  werden uebersprungen statt verschluckt; der naechste Ton spielt auf dem
  laufenden Context. `unlock()` ist idempotent und re-resumed bei erneutem
  Aufruf (z.B. nach Tab-Wechsel/Audio-Interrupt).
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

### A) Automatisiert in einer echten Browser-Engine verifiziert

Ausgefuehrt gegen einen lokalen Server (`npx serve .`) in einer echten
Browser-Engine (WebGL, Web Audio, Phaser 3.88.2). **Tatsaechlich beobachtet,
nicht nur behauptet** — die Werte stammen aus Laufzeit-Probes des
`window.__game`-Objekts und des `AudioService`-Moduls:

| Testfall | Beobachtung | Ergebnis |
|---|---|---|
| Boot | `window.__game` vorhanden, Renderer = **WebGL**, Web Audio verfuegbar | PASS |
| Pixel-Art-Texturen | Alle **9** prozeduralen Texturen im Cache: Spieler, Stachel, Block, Muenze, Boden, Sternenhimmel, HUD, `__speaker_on__`, `__speaker_off__` (0 fehlend) | PASS |
| StartScene | Rendert vollstaendig; **Titel-Roboter ist das prozedurale Spieler-Sprite (kein Emoji mehr)** — per Screenshot bestaetigt | PASS |
| GameScene-Loop | Live: Score laeuft hoch (z.B. 171 → 177 ueber ~0,6 s), Spieler + Spawner aktiv | PASS |
| Mute-Icon | Ist ein `Image` mit Textur `__speaker_on__`/`__speaker_off__` (**kein Text/Emoji**); Toggle wechselt die Textur korrekt | PASS |
| Audio-Unlock-Haertung | `AudioService._tryResume` vorhanden; `unlock()` idempotent; nach Unlock `ctx.state === 'running'`; `playJump()` wirft nicht bei suspendiertem/gemutetem Context | PASS |
| Konsole | **0 Fehler, 0 Warnungen** waehrend Boot + Szenenwechsel + Mute-Toggle | PASS |
| Bundle-Groesse | Getrackte Dateien (`git ls-files`) aufsummiert **68,3 KB** (ohne CDN/.git) < 2 MB | PASS |
| Live-URL | Root + Module (`main.js`, `scenes/BootScene.js`, `config/gameConfig.js`) HTTP **200** ueber oeffentliche GitHub-Pages-URL | PASS |

### B) AC 7 — Test auf physischem iPhone: NOCH OFFEN (Nutzer-Aktion)

> **Ehrlicher Status:** Das Akzeptanzkriterium "Manueller Smoke-Test auf iPhone
> Safari (iOS 16+): 0 Crashes, stabile 60 FPS, Touch-Input funktioniert" verlangt
> einen Lauf auf **echter iPhone-Hardware**. Dieser Lauf kann aus der
> Entwicklungsumgebung heraus **nicht** durchgefuehrt werden (kein physisches
> iPhone angebunden) und ist daher **noch nicht abgeschlossen**. Die unter A)
> dokumentierte Browser-Verifikation ersetzt den Geraete-Test ausdruecklich
> **nicht** — sie reduziert nur das Risiko.

Alle Voraussetzungen sind code-seitig erfuellt und automatisiert geprueft:
`touchstart`/`touchmove` mit `{ passive:false }` + `preventDefault()`
(`PlayerController`), `AudioService.unlock()` ausschliesslich im
Gesture-Handler plus defensives `_tryResume()`, prozedurale Assets (kein
Emoji-Rendering-Drift), `PARTICLES_ENABLED`-Fallback fuer schwache Geraete.

**Durchfuehrungs-Protokoll fuer den Geraete-Test** (vom Nutzer auf einem
iPhone 12+ / iOS 16+ auszufuehren; Ergebnisse hier eintragen):

| # | Schritt | Erwartung | Ergebnis | FPS / Notiz |
|---|---|---|---|---|
| 1 | URL `https://aukerwin-source.github.io/endless-runner/` in Safari oeffnen | Laedt < 3 s, keine Konsolen-Fehler (Web Inspector) | ⬜ | |
| 2 | Tap auf den Startscreen | Wechsel StartScene → GameScene, BGM startet (Audio-Unlock) | ⬜ | |
| 3 | Tap zum Springen (mehrfach) | Charakter springt, gefuehlt < 50 ms Latenz, Sprung-Sound + Staub | ⬜ | |
| 4 | Muenze einsammeln | Score +50, Pling-Sound, Funken-Partikel | ⬜ | |
| 5 | In Hindernis laufen | Explosion, Game-Over-Sound, Wechsel zu GameOverScene | ⬜ | |
| 6 | Neustart per Tap | Score zurueck auf 0, sauberer Restart | ⬜ | |
| 7 | Mute-Icon (oben rechts) antippen | Icon wechselt zu `__speaker_off__`, Ton aus | ⬜ | |
| 8 | App neu laden | Alter Highscore sichtbar (Standard-Tab) | ⬜ | |
| 9 | Privat-Tab erneut spielen | Kein Absturz, HS = 0 | ⬜ | |
| 10 | Web Inspector → Timelines/Frames ~60 s | **Stabile 60 FPS, 0 Crashes** | ⬜ | FPS: ___ |
| 11 | Geraet rotieren | Bleibt im Hochformat, kein horizontales Scrollen | ⬜ | |

**FPS messen (Safari Web Inspector):** iPhone via USB an Mac, in
Safari → Entwickeln → [Geraet] → Web Inspector → Tab *Timelines* → *JavaScript &
Events* / *Rendering Frames* aufzeichnen waehrend ~60 s Spielzeit. Faellt die
FPS unter 50: in `config/gameConfig.js` `PARTICLES_ENABLED: false` setzen und
erneut messen.

### Bundle-Groesse selbst pruefen

```bash
git ls-files | xargs ls -l | awk '{sum+=$5} END {printf "%.1f KB\n", sum/1024}'
# -> 68.3 KB  (< 2 MB)  — Phaser kommt zusaetzlich per CDN, nicht im Bundle
```
