# Assets

The build (`tools/build.mjs`) inlines everything here into `index.html` as data URIs.

| File | Source | Used for |
| --- | --- | --- |
| `provided/music/*.mp3` | Supplied by the project owner (from `quantum_quest_v2.zip`) | Town theme, lab theme, badge jingle |
| `provided/sprites/newton_*.png` | Supplied by the project owner | Originals of Newton's large sprite |
| `newton-awake.png`, `newton-asleep.png` | Downsampled 1:16 from the supplied sprites (pixel-centre sampling, no recolouring) | Title screen, lab circuit, reward medal |
| `provided/character_sheet_v2.png` | Supplied by the project owner | Colour and costume reference for the in-code character sprites |
| `fonts/pixelify.woff2` | Pixelify Sans, latin subset, Google Fonts (SIL OFL 1.1) | Body text |
| `fonts/pressstart.woff2` | Press Start 2P, latin subset, renamed "QQ Pixel Title" because the original has a Reserved Font Name (SIL OFL 1.1) | Titles and labels |
| `fonts/OFL.txt` | Copyright notices and the SIL Open Font License text for all three fonts | |
| `fonts/jersey10-digits.woff2` | Jersey 10, digits-only subset, Google Fonts (SIL OFL 1.1) | Numbers (clearer than Pixelify's digits) |

Everything else you see in the game (terrain, trees, buildings, every character, the lab equipment, badges) is drawn procedurally in `src/art.js`. No third-party game sprites are included.
