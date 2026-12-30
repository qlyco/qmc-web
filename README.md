# qmc

A small virtual computer that you program in Lua, with a 320x240 screen, 32 colors and a command line.
Its disk is a normal folder on your computer.

## Build and run

You need Rust, CMake and a C++ compiler. On Linux, also the development packages for X11 or Wayland, and for PulseAudio or ALSA to have sound.

| Command | |
|---|---|
| `make run` | Build and start qmc, with `./disk` as its disk |
| `make build` | Build qmc for your system, in `target/release` |
| `make linux` | Build `qmc` for Linux, in `dist-linux` |
| `make windows` | Build `qmc.exe` for Windows, in `dist-windows`. Needs MinGW |
| `make serve` | Build for the browser and serve it on port 8080. Needs Emscripten |

## Use

Type `help` to see all commands, `help circle` to see how a function works, and `exit` to close qmc. F11 or Alt+Enter is fullscreen, Ctrl+C stops a program. Many games also work with a gamepad.
Drop files or folders on the qmc window to copy them into the current folder.
In the browser, phones and tablets in portrait show extra keys below the screen. `Abc` opens the keyboard, `Ctrl` is for the next key, and `Menu` makes the next tap a right click.

| Folder | |
|---|---|
| `/home` | Your files |
| `/usr` | Your programs and installed packages. They replace the ones in `/sys` with the same name |
| `/sys` | The programs that come with qmc, read-only |
| `/boot` | Starts qmc, read-only |
| `/mnt` | The folders from `mount.txt`, read-only. They replace all other packages with the same name |

The shell shows `/home/welcome.txt` when it starts, and then runs `/home/autorun.lua`, for example to change its colors with `palette(0, 20, 30, 60)`.

## Packages

| Command | |
|---|---|
| `pkg list` | Show your installed packages |
| `pkg list example.com/games` | Show the packages of a website |
| `pkg install example.com/games/chess` | Install one package |
| `pkg install example.com/games` | Install all of them |
| `pkg update example.com/games` | Update the ones that are installed |
| `pkg remove chess` | Delete a package |

Try [qlycoworks.com/qmc-apps](https://github.com/qlyco/qmc-apps) for apps and games, [qlycoworks.com/qmc-tools](https://github.com/qlyco/qmc-tools) for tools like a text editor, [qlycoworks.com/qmc-demos](https://github.com/qlyco/qmc-demos) for examples, and [qlycoworks.com/qmc-libs](https://github.com/qlyco/qmc-libs) for libraries like buttons.

`pkg install qlycoworks.com/qmc-extras/shell` replaces the command line with a file manager after a `reboot`. Any package named `shell` can do this, and `pkg remove shell` brings the command line back.

Packages can read and change everything on the qmc disk and use the internet, so only install what you trust.

### Make your own

A program has a `main.lua` and goes to `/usr/bin`. A library has a `lib.lua` and goes to `/usr/lib`.
Describe it in a `manifest.json`. `needs` are the addresses of packages that are installed with it:

```json
{
  "description": "Draw pictures",
  "needs": ["qlycoworks.com/qmc-libs/libui"]
}
```

Run `pkg pack <folder>` to add the list of files, and put the folder on any web host, like GitHub Pages.
To share many packages, pack each one, put them into one folder and pack that folder too.

`games/chess` runs `/usr/bin/games/chess`, or `games/chess` in the current folder. `./chess` only looks in the current folder.

## Write a program

Save this as `/usr/bin/ball.lua` on the disk with any text editor, then type `ball` to run it.
qmc has its own editor too: `pkg install qlycoworks.com/qmc-tools/edit`.

```lua
local x = 160

function _update()
  if btn(0) then x -= 2 end
  if btn(1) then x += 2 end
  if keyp("escape") then exit() end
end

function _draw()
  clear()
  fillcircle(x, 120, 20, 26)
end
```

`_update` and `_draw` run 60 times per second. If they take too long, the program slows down. Big programs can use `framerate(30)`.
Without `_update` or `_draw`, a program runs from top to bottom and ends.

Type `help api` in qmc for the API groups, `help draw` for the functions of a group, and `help fillcircle` for one function. Luau's own functions, like `math`, `string` and `table`, also work.

| File | |
|---|---|
| `.png` | Sprites. The image has to be indexed, with a palette like `assets/palette.png`. Transparent colors and colors above 31 are invisible |
| `.obj` | 3D meshes with colors and indexed PNG textures from their `.mtl` file. They use the closest colors of the palette, which has groups of 4 shades from dark to light |
| `.wav` | Sounds. They play as 8 bit, mono and 11025 Hz |
| `.mod` | Songs with 4 channels, in the MOD format. Create them with `tracker` from [qmc-tools](https://github.com/qlyco/qmc-tools) |
| `.qmap` | Maps. Create them with `map2d` from qmc-tools |

## Build packages with an external editor

Any editor with the [Lua language server](https://luals.github.io) works, like VS Code with the `Lua` extension.
Unzip the `editor` zip from the [latest release](https://github.com/qlyco/qmc/releases/latest) into the qmc disk folder, or into the folder that your packages are in, and open that folder in the editor. It then knows all functions of qmc. The zip also has `palette.png`, with the colors for a drawing program.

## Share a game

Put its folder next to qmc, with two text files:

```
qmc.exe
mount.txt         contains: chess
launch.txt        contains: chess
chess/main.lua
```

`mount.txt` has one folder per line, and they are in `/mnt` then. Without `launch.txt`, qmc starts the shell as usual.
`launch.txt` has one command per line, like in the shell. qmc closes after the last one, but with `shell` as the last line it stays open.

It can also install packages, and skips the ones that are already there:

```
pkg install qlycoworks.com/qmc-tools/edit -y
shell
```

Run `pkg pack chess` before. qmc then installs what the game `needs` at the first start, and the web version knows its files.
For the web, put everything next to `index.html`. To work without internet, also put the libraries from `/usr/lib` next to the game and add them to `mount.txt`.

Start the game with `chdir(appdir())`, so `loadspr("hero.png")` finds its files from everywhere. Save to `/home`.
