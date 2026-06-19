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

## Deployment (GitHub Pages)

Das Spiel ist eine rein statische Seite und wird per GitHub Actions
(`.github/workflows/deploy.yml`) ohne Build-Step ausgeliefert.

1. Repository auf GitHub anlegen, dieses Verzeichnis als **Repo-Root** pushen
   (d. h. `index.html` liegt direkt im Root).
2. **Settings → Pages → Build and deployment → Source: "GitHub Actions"**.
3. Push auf `main` loest den Workflow aus (oder manuell ueber den Actions-Tab,
   `workflow_dispatch`).
4. Nach erfolgreichem Run ist das Spiel unter
   `https://<user>.github.io/<repo>/` erreichbar.

Die `.nojekyll`-Datei stellt sicher, dass Ordner mit fuehrendem Unterstrich
nicht von Jekyll ignoriert werden.

> Gleichwertige Alternativen ohne Aenderung: Netlify oder Cloudflare Pages —
> Publish-Verzeichnis = Repo-Root, kein Build-Command.

---

## Manueller Smoke-Test (vor jedem Deploy)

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
| Bundle-Groesse | `du -sh .` (ohne `.git`) < 2 MB | Terminal |
