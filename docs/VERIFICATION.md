# Verification record

## Automated (`npm test`, 25 tests)

- **Simulator:** deterministic X and |0⟩ results; H gives 50/50 with sampled (not fixed) counts; H·H = I and H·Z·H = X; Bell circuit gives only 00/11; q0 is the rightmost bit; Grover finds all four chests; invalid circuits throw; BB84 gives 0% errors without Eve and ≈25% with intercept-resend.
- **Labs:** every challenge's intended solution, built only from that challenge's palette, reaches its target probabilities; decoy circuits (H instead of X, X instead of H, H·H in the phase lab, two independent H gates in the link lab) do not; state naming (|0⟩, |1⟩, |+⟩, |−⟩, Φ⁺) and entanglement detection; Bloch angles ignore global phase.
- **World:** nothing overlaps or sits off-map; every building door, NPC, sign, lamp, quanta and town exit is reachable on foot (the tower guard is the one intentional blocker until five badges); every room's mentor and inspectable object is reachable from its door; one mentor per lab; nine unique facts.
- **Packaging:** `index.html` equals `dist/index.html`, contains one parseable script, inlines fonts/images/audio, loads nothing remote, and contains no FireRed asset references.

## Manual, in a browser

Played through in Chromium at 960×600, 1280×760, 375×812 (portrait phone) and 812×375 (landscape phone):

- New game → cottage → Schrödinger's lab → Orientation (coach marks) → Newton joins.
- All five labs and the tower completed through the real UI, including single-shot challenges, the Einstein bonus, the Feynman X ban, Grover with a random chest, and both BB84 channels.
- Roads unlock after the Wave and Phase badges; the guard steps aside at five badges; the ending returns to Hilbert Hollow and opens the recap.
- Menu, Dex, Gate Guide, How to Play, Town Map (fly) and Playground.
- No page scrolling at any tested size: the lab screen measured exactly the viewport height on both phone orientations.

Not verified: real iOS Safari and Android Chrome devices (only emulated sizes), screen readers, and audio playback (the test browser runs muted).
