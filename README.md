<div align="center">

<img src="public/favicon.svg" width="72" height="72" alt="">

# Neon

Draw on an old wall and your lines become neon tubes that buzz and flicker on.

[![Play it now](https://img.shields.io/badge/Play_it_now-neon.beniamindan.com-ff3caa?style=for-the-badge&labelColor=140d10)](https://neon.beniamindan.com)
[![More toys](https://img.shields.io/badge/More_toys-Playground-f4efe6?style=for-the-badge&labelColor=140d10)](https://beniamindan.com/playground)

<a href="https://neon.beniamindan.com"><img src=".github/demo.webp" width="800" alt="A pink hello sign on a brick wall, then a yellow zigzag and a blue wave drawn beside it strike on, and it starts to rain"></a>

</div>

## How to play

- **Draw on the wall** with your finger or the mouse. Let go and the line turns into a glass tube that strikes on.
- **Tap a tube** to switch it off or on, and **drag it** to move it.
- **Write** puts up your own words in one of six hand-lettered styles. **Signs** has ready-made ones: a heart, a moon, a cocktail, an OPEN sign and more.
- Pick a colour for the next tube, or **Mixed** for a different one each time.
- **Light show** makes the sign chase, blink, breathe or sparkle. **Rain** wets the wall and the pavement, and **Wall** changes the wall, the tubes and how often the old ones flicker.

Your sign is kept for next time, and the share button gives you a link to it. A few words and signs hide a little surprise.

## How it works

Every line you draw is smoothed and kept as a tube of one colour. Its glass and brackets are painted once onto the wall, and its glow is painted once into a small picture, so most frames only copy those and draw the tubes that are changing. The letters are single-stroke fonts, so each one is a tube you could really bend. All the sounds, from the hum to the rain, are made in the browser as it plays, and change a little each time.

## Run it on your computer

You need [Node.js](https://nodejs.org). There's no build step. `npm install` only copies the shared toolbar into `public/`.

```sh
npm install
npm start   # serves public/ at http://localhost:3000
npm test
```

The lettering uses the EMS single-line fonts by Sheldon B. Michaels, made from fonts under the [SIL Open Font License](public/src/fonts/OFL.txt).

## License

[MIT](LICENSE). Feel free to fork it.
