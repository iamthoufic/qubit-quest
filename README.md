<div align="center">

# Qubit Quest

**A pixel-art adventure where you learn real quantum computing.**

Walk three towns with Newton, a very classical cat. Meet the physicists who shaped quantum mechanics, run real circuits to earn five badges, then use quantum keys to catch an eavesdropper.

No maths. No install. One HTML file.

![Qubit Quest title screen](docs/screenshots/title.png)

</div>

## Play

Open **`index.html`** in any modern browser, on desktop or phone. The file contains everything (code, pixel art, fonts, music) and works offline.

To run it locally with live rebuilds:

```sh
npm run build
npm run dev        # http://localhost:4173
```

## Android

An Android app lives in `android/`. It is a single small Activity that runs the web build in a full-screen WebView, straight from the APK, so it works **fully offline** with no internet permission at all.

- **Light:** no AndroidX or other libraries; the APK is mostly the game itself (≈0.4 MB) plus the two optional MP3s.
- **Robust:** saves live in the app's own storage, are written every 30 seconds and whenever the app goes to the background, and are included in Android backup. The game pauses and goes silent when you switch apps, and the app rebuilds itself if Android reclaims the page's memory.
- **Phone-friendly:** full screen, rotates freely, the Back button closes menus and panels (and leaves from the title screen), and *Export save* opens the share sheet.

Every push to `main` that touches the game builds the APK with GitHub Actions (`.github/workflows/android.yml`) and attaches it to a release named `android-1.0.<run>`. To build it yourself you need JDK 17+, the Android SDK (API 35) and Gradle 8.10:

```sh
npm run build                       # the app packages dist/
gradle -p android assembleRelease   # android/app/build/outputs/apk/release/
```

To sign releases with your own key, add the repository secrets `QQ_KEYSTORE_B64` (the keystore, base64), `QQ_KEYSTORE_PASSWORD`, `QQ_KEY_ALIAS` and `QQ_KEY_PASSWORD`. Without them the APK is signed with a throwaway debug key, which installs fine but cannot update over an APK from a different build.

## Screenshots

| | |
| --- | --- |
| ![Hilbert Hollow with Dr. Bloch at the Bloch-sphere fountain](docs/screenshots/town.png) | ![Entanglement Bay with the twin lighthouses](docs/screenshots/entanglement-bay.png) |
| **Hilbert Hollow.** Every townsperson explains one idea. | **Entanglement Bay.** The twin lighthouses always light the same random colour. |
| ![The Wave Lab: an H gate makes a 50/50 superposition](docs/screenshots/lab-superposition.png) | ![The Link Lab: H and CNOT make a Bell pair](docs/screenshots/lab-entanglement.png) |
| **Wave Lab.** The Bloch arrow and amplitude bars update before you measure; RUN samples 1,024 shots. | **Link Lab.** H + CNOT builds a Bell pair: only 00 and 11 ever appear. |
| ![The Secret Tower: BB84 with and without an eavesdropper](docs/screenshots/tower-bb84.png) | ![The Gate Guide with a live qubit](docs/screenshots/gate-guide.png) |
| **Secret Tower.** BB84: a clean line shows ~0% errors, Eve's line ~25%. | **Gate Guide.** Every gate, with a qubit to experiment on. |

<p align="center">
  <img src="docs/screenshots/lab-interior.png" width="100%" alt="Schrödinger's laboratory with a dilution refrigerator, chalkboard and the Playground terminal" />
  <br />
  <sub><b>Schrödinger's lab.</b> Every building has its own furnished interior and equipment.</sub>
</p>

### On phones

<table align="center">
  <tr>
    <td align="center"><img src="docs/screenshots/mobile-world.png" width="260" alt="Phone layout with touch controls" /></td>
    <td align="center"><img src="docs/screenshots/mobile-lab.png" width="260" alt="The Phase Lab on a phone" /></td>
  </tr>
  <tr>
    <td align="center"><sub>Handheld-style touch controls</sub></td>
    <td align="center"><sub>The lab fits the screen, no scrolling</sub></td>
  </tr>
</table>

## What players learn

| Lab | Mentor | Idea | Challenge |
| --- | --- | --- | --- |
| Orientation | Prof. Schrödinger | Qubits and measurement | Measure an untouched qubit: always 0 |
| Bit Lab | Max Planck | Measurement, X gate, shots | Flip to 1, then fire single shots |
| Wave Lab | Werner Heisenberg | Superposition, H gate | Make a 50/50 coin, then undo it with a second H |
| Link Lab | Albert Einstein | Entanglement, CNOT | Build a Bell pair; bonus: make it always disagree |
| Phase Institute | Richard Feynman | Phase and interference | Turn H→H (reads 0) into H→Z→H (reads 1) |
| Observatory | Lov Grover | Grover search | Mark + Mirror finds a random hidden chest at 100% |
| Secret Tower | Eve | BB84 and no-cloning | Prove someone is listening from the error rate |
| Reverse Lab ★ | Rolf Landauer | Reversibility | Untangle a Bell pair by running its gates backwards |
| Dense Code Lab ★ | Charles Bennett | Superdense coding | Send two bits (11, then 01) with a single qubit |

★ **Bonus chapter: Coherence Peaks.** Stopping Eve clears the snow on Route 3, opening a fourth, snowy town east of Amplitude Grove with two more labs, two bonus badges, Alice and Bob, Stephen Wiesner, a skater who explains tunnelling, a ranger who explains error correction, and a hiker who knows about the quantum Zeno effect.

<p align="center">
  <img src="docs/screenshots/coherence-peaks.jpg" width="80%" alt="Coherence Peaks: a snowy town with a frozen lake, pines and a snowman" />
</p>

Each lab runs **Learn → Experiment → Check**. The Learn step demonstrates the idea on the same live visualiser the player then uses, and every challenge ends with a one-tap question whose first answer is recorded for the final recap.

The world teaches too:

- **Superposition fireflies** shimmer between blue and orange, and collapse to 0 or 1 when you walk up to them.
- **Twin lamps and lighthouses** always match, but nobody chooses the colour, so no message is sent.
- **Ripple ponds** show bright and still stripes where two waves add and cancel.
- **Twelve quanta** hidden around the map unlock Quantum Dex fact cards.
- **Living towns:** drifting cloud shadows, falling petals, sea glints, glowing spores and snowfall; footprints in snow and sand; townsfolk breathe, turn to look at you and react with a "!" when you walk up; confetti and a fanfare for every badge.
- **An original score**, composed in code and played live by a small Web Audio synthesiser: a theme for each town, the labs, Eve’s tower and the cosy interiors, with crossfades between areas. The supplied MP3 soundtrack is still available under Options → Soundtrack.
- **Synthesised sound effects** for every action, with separate music and effects volume settings.
- **Townsfolk** including Bloch, Dirac, Bell, Shor and Mr. Bertlmann (and his famous socks) each explain one concept.

The menu adds a **Quantum Dex**, a **Gate Guide**, a free two-qubit **Playground**, a **How to Play** manual, a **Town Map** with fast travel, and accessibility **Options** (text speed, large text, reduced motion, save export).

## Controls

| Action | Keyboard | Touch / mouse |
| --- | --- | --- |
| Walk | Arrow keys / WASD (hold Shift to run) | D-pad, or tap the ground |
| Talk, read, confirm | E, Space or Enter | A button, or tap a person |
| Menu / back | Esc | ☰ / B |
| Shortcuts | Q Dex · G Gate Guide · M Map · H Help | |
| In a lab | X, H, Z, C add gates · R run · U undo | Tap a move; tap a placed gate to remove it |

## Quantum accuracy

Every result is computed in the browser by an exact state-vector simulator (`src/quantum.js`) with real random sampling. Nothing is pre-scripted: a correct 50/50 circuit really does give 497/527 one time and 515/509 the next.

- Gates: H, X, Z, CNOT, a Grover phase oracle and diffusion. All amplitudes are real, so the Bloch view is the X–Z great circle.
- Bit order matches Qiskit: qubit 0 is the right-hand digit.
- Grover with four items is presented as a toy case; entanglement never sends messages; BB84 is a noiseless teaching model.
- An optional **Qiskit Aer backend** (`backend/`) exposes `/run` and `/bb84` with the same gate set, for demos that need a real Qiskit circuit.

See [docs/QUANTUM-ACCURACY.md](docs/QUANTUM-ACCURACY.md) for every claim and its limits.

## Tests

```sh
npm test
```

30 tests check the simulator against textbook results, confirm each lab's intended solution reaches its goal (and decoy circuits don't), run Grover for all four hidden chests, decode all four superdense-coding messages, verify every door, character and collectable is reachable on foot, and confirm the download build is fully self-contained and the web build stays small. The backend has its own Qiskit tests (`backend/test_backend.py`).

## Deploy

The repository is ready for **Vercel**: import it, keep the framework preset as **Other**, and deploy. `vercel.json` already sets the build command (`npm run build`) and output folder (`dist`). No environment variables are required. Any static host works too, since `dist/index.html` is a single file.

## Project structure

```text
index.html             Playable game (single self-contained file)
dist/                  Web build served by Vercel (small page; optional MP3s as cached files)
src/
  shell.html           Page structure
  style.css            World UI, menus, dialogue, touch controls, responsive layout
  labs.css             Laboratory screen
  art.js               Pixel art drawn in code: tiles, buildings, characters, lab equipment
  world.js             Towns, interiors, characters, signs, quantum objects, facts
  audio.js             Synthesised sound effects and the composed score
  game.js              Engine: movement, camera, dialogue, story, HUD, menus, saves, audio
  labs.js              Labs, Playground and the qubit visualiser
  quantum.js           State-vector simulator and BB84 model
assets/                Fonts, Newton sprites and music
android/               Android app (WebView shell around dist/)
backend/               Optional Flask + Qiskit Aer service
docs/                  Accuracy notes, verification record, screenshots
tests/                 Node test suite
tools/                 Build script, dev server, screenshot generator
```

Built with plain JavaScript, Canvas and CSS. No frameworks and no runtime dependencies. Requires Node.js 22+ only for building and testing.

## Team

- **UI design + game inspiration:** Ramakrishna
- **Quantum concepts + backend:** Thoufic + Claude

## Credits

Fonts: [Pixelify Sans](https://fonts.google.com/specimen/Pixelify+Sans), [Press Start 2P](https://fonts.google.com/specimen/Press+Start+2P) and [Jersey 10](https://fonts.google.com/specimen/Jersey+10), all under the SIL Open Font License. Physicists appear as friendly, fictionalised mentors; their lines are not real quotes. Newton is a classical cat, and no animals take part in any experiment, thought or otherwise.

See [LICENSE.md](LICENSE.md).
