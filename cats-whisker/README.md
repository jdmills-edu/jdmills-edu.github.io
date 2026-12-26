# Cat's Whisker

Learn Morse code by ear. Alien cats are landing, and each saucer is sending a word. Copy it before it touches down.

Play: **https://jdmills-edu.github.io/cats-whisker/** (on an iPhone: Share, then Add to Home Screen)

Designed by Tuko. The interface follows his games Cosmic Ollie and Farm Hop; the pixel world is JD's, starring Loaf, the cat from his TV, and a receiver that looks like his Flipper's screen.

## How it teaches
- Twelve sectors add letters in the order CW Academy uses, so there are real words from the first four letters.
- Letters are always sent at full speed. Only the gaps between them stretch (Farnsworth spacing), and they close up as you get faster.
- Dits and dahs are never drawn unless you turn that on. New letters are shown the way they sound: "di-dah".
- A missed word is sent again with its letters lit up. Letters you confuse come round more often.

## Files
Plain HTML, CSS and JavaScript, no build step.
- `morse.js`: the sound. Signals are computed sample by sample; the start-page tune spells WHISKER in Morse.
- `words.js`: sectors, words and the Emperor's messages.
- `sprites.js`: all the pixel art, as text.
- `game.js`, `style.css`, `index.html`: the game and its interface.
- `sw.js`: lets it open without a signal.

After changing a script or the styles, bump `?v=` everywhere in `index.html` and `V` in `sw.js`.

Fonts: Fredoka and Jersey 10, both under the SIL Open Font License (`fonts/OFL.txt`).
