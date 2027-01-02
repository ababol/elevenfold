<p align="center">
  <a href="https://elevenfoldgame.com"><img src="docs/media/cover.jpg" alt="ElevenFold: Sella the archer leaps over a sea of clouds, an airship and the floating castle behind her" width="100%"></a>
</p>

<h3 align="center">Build by day, hold by night</h3>

<p align="center">
  A town to build, walls to hold, giants to wake, a band to free.<br>
  An archery game in 3D that runs in the browser.
</p>

<p align="center">
  <a href="https://ababol.itch.io/elevenfold"><b>▶ Play online</b></a> ·
  <a href="https://elevenfoldgame.com"><b>Website</b></a> ·
  <a href="docs/media/trailer.mp4"><b>Trailer with sound</b></a> ·
  <a href="#run-it-from-the-code"><b>Run it from the code</b></a> ·
  <a href="docs/how-it-works.md"><b>How it works</b></a>
</p>

<p align="center">
  <a href="docs/media/trailer.mp4"><img src="docs/media/trailer.webp" alt="The trailer: farm, build, raise an army, hold by night, wake the giants, free the band" width="100%"></a>
</p>

## The game

A castle floats above the garden, eleven floors high. A dragon wanted the music for itself and locked the band in it, one musician on every floor. You are Sella, an archer with a handful of arrows, a small town to look after and a band to bring back together.

- **Build by day.** Farms bring in coins. Coins pay for walls, archer towers, a catapult and mounted knights.
- **Hold by night.** Monsters come out of the portals. Shoot in eight directions, dodge, double jump, and fetch your arrows back before the next wave.
- **Wake the giant.** The Eye on your last wall closes the portals and wakes the boss of the floor.
- **Free the band.** Every musician you free joins the song. The more of them, the fuller the music.
- **Play as two.** Online with a friend, or both on one screen: a controller and the keyboard, or two controllers.

| | |
|---|---|
| ![Archers and walls hold off a night attack](docs/media/night-siege.jpg) | ![A giant made of clouds looks down at the archer](docs/media/giant.jpg) |
| ![A serpent winds through two hoops that send arrows somewhere else](docs/media/hoops.jpg) | ![A black whale under a red bridge, drawn in ink](docs/media/ink.jpg) |
| ![A town on the water at dusk](docs/media/town.jpg) | ![A wooden hydra in a misty forest](docs/media/hydra.jpg) |

## Run it from the code

Only want to play? [Play online on itch.io](https://ababol.itch.io/elevenfold), free, nothing to install.

You need [Node.js](https://nodejs.org) and a browser. There is nothing else to install.

```sh
git clone --single-branch https://github.com/ababol/elevenfold.git
cd elevenfold
node tests/play.js
```

This puts all floors together and serves them at http://localhost:8470, with a page to choose a floor from. Your game is saved in the browser.

| | Keyboard |
|---|---|
| Move | `A` `D` |
| Dodge | `Space`, or tap `A` or `D` twice |
| Jump, and again in the air | `W` |
| Aim and shoot | arrow keys, two at once for a diagonal |
| Catch or parry | `S` |
| Build, hire, pick up | `E` |
| Pause, and all commands | `Esc` |

A game controller works too, and so do phones and tablets.

## What is where

| Folder | What is in it |
|---|---|
| [`core/`](core) | what all floors share: rules, picture, sound, controls, menu, two players |
| [`levels/`](levels) | one folder for each floor: its land, monsters, boss, music and models |
| [`server/saves/`](server/saves) | the small service for online saves and the leaderboard |
| [`server/relay/`](server/relay) | hands out short-lived keys for two-player's backup route |
| [`website/`](website) | the website, [elevenfoldgame.com](https://elevenfoldgame.com) |
| [`tools/`](tools) | puts a floor together from `core/` and its own folder |
| [`tests/`](tests) | plays the floors by itself and checks them |
| [`docs/`](docs) | how everything works, and the pictures on this page |

The folders in `levels/` keep the number they were made with. This is their place in the castle, from the top down:

| Floor | Name | Folder |
|---|---|---|
| 11 | Night Meridian | [`levels/12`](levels/12) |
| 10 | Aurora Works | [`levels/09`](levels/09) |
| 9 | The Library of Silk | [`levels/10`](levels/10) |
| 8 | The Last Hunt | [`levels/11`](levels/11) |
| 7 | Bubble Trench | [`levels/08`](levels/08) |
| 6 | Cormorant Night | [`levels/06`](levels/06) |
| 5 | Canyon of Twins | [`levels/07`](levels/07) |
| 4 | Pearl Lowlands | [`levels/05`](levels/05) |
| 3 | The Breathing Wood | [`levels/03`](levels/03) |
| 2 | The Sleeping Hills | [`levels/sky`](levels/sky) |
| 1 | The Threshing Plain | [`levels/02`](levels/02) |
| Ground | Glasshouse gardens | [`levels/01`](levels/01) |

To build a single floor: `node tools/build.js 01 --site`, then serve `build/01` with any web server.

[How it works](docs/how-it-works.md) explains the rest: what a floor brings, how two players stay in step, how the tests run. It tells the whole story, so play first if you want to be surprised.

## Music, art and code

ElevenFold is made by [Arnaud Babol](https://github.com/ababol) with [three.js](https://threejs.org). Two people meet online through [PeerJS](https://peerjs.com).

- **Code:** free to use under the [MIT licence](LICENSE).
- **Models and pictures:** free to use with credit, under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- **Music, sounds and voices, and the name ElevenFold:** not free to use. They are here so that the game runs.

[LICENSES.md](LICENSES.md) says it in detail, with an example of a credit.
