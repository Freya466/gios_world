# Gio's World

A paper pop-up golf world in the browser. Walk Gio round a nine-hole course with the joystick, drive his cart, open the map to travel, and visit his home, Bistro 9 and Mr.Tree's Studio.

Play it at the GitHub Pages address for this repository. On a phone or iPad, tap Share → **Add to Home Screen** to open it full screen and offline.

## Controls
- Joystick (bottom right): walk; push to the rim to run. Keyboard: WASD / arrows, Shift to run.
- Drag the page to swing the camera; double-tap to reset. Pinch, the wheel or + / − to zoom.
- Map (top left): tap a spot, a place's name or the cart pin to go there.
- ⚙ (top right): picture quality and help.
- Golf: at any tee, **Play golf**. By the ball, tap **Hit**, pull the joystick back (the ball goes the opposite way; the pull sets the power on the meter) and let go. **End game** (bottom left) stops the round. Best scores, the cart's spot and Gio's last spot are kept on the device; ⚙ → Reset progress clears them.
- Day and night: the sun / moon button (top right, or **N**) turns day to night through a 7-second sunset, and back through a sunrise. At night the windows light up, the carts put their headlights on, fireflies come out by the lakes and the family mostly sleeps or watches TV.
- Music: an original music-box tune for each place (a waltz on the course, a lullaby at home, a gentle swing at Bistro 9, a bouncy tune at the gym), cross-fading as Gio walks between them.
- Photo mode: the camera button (top right, or **P**) hides the controls; swing the camera and zoom to frame the shot, turn the paper frame and Gio on or off, press the shutter, then **Save photo** (the share sheet on iPhone / iPad, a download elsewhere).

## Working on it
It is a static site: serve the folder with any web server, for example `python3 -m http.server`, and open `http://localhost:8000`.

After changing any art (the `*-art.js` files, the paint code in `scene.js` or `town.js`):
1. `node tools/bake.js` pre-draws every paper cutout into `bake/` (needs Node and Playwright).
2. `node tools/build-sw.js` refreshes the offline file list and version in `sw.js`.

Add `?debug` to the address for a frame-rate counter, `?q=low|medium|high` to force a quality level, and `?nobake` to draw everything live.

three.js is included under `lib/three/` (MIT licence, see `lib/three/LICENSE`).
