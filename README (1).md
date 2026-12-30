# HALLOW.SINGLE

Multiplayer VR horror game in Three.js and WebXR, for the Meta Quest browser and desktop.

## Where every file goes

    index.html            start page
    css/style.css         start page styling
    js/config.js          colours, server address, TURN servers, saved settings
    js/main.js            game loop, controllers, desktop mode
    js/physics.js         arm locomotion, climbing, sliding, collision
    js/world.js           forest layout and colliders
    js/map.js             forest rendering and lighting
    js/avatar.js          monkey character, three-finger hands
    js/monster.js         the Hollow Warden's model and animation
    js/monsterAI.js       patrol, alert, chase, search, retreat
    js/horror.js          random scares
    js/audio.js           synthesised and spatial sound
    js/computer.js        lobby computer, keyboard, pause panel
    js/screens.js         all menus
    js/net.js             room client
    js/voice.js           WebRTC voice chat
    server/server.js      room server (runs on Render, NOT on GitHub Pages)
    server/package.json   server dependencies
    tests/                automated tests (optional to upload)
    package.json          only needed for the tests

## 1. Put the game on GitHub Pages (works from a phone)

1. Unzip the download in your phone's Files app.
2. On github.com (switch your browser to "Desktop site"), create a **public** repository, e.g. `hallow-single`.
3. **Add file > Upload files**: choose `index.html`, `README.md`, `package.json`. Commit.
4. Make the folders. **Add file > Create new file**, name it `js/keep.txt`, commit. Repeat for `css/keep.txt` and `server/keep.txt`.
5. Open the `js` folder, **Add file > Upload files**, choose all the `.js` files from your `js` folder. Commit. Do the same for `css` and `server`.
6. **Settings > Pages > Deploy from a branch > main / (root) > Save.**
7. After a minute or two the game is at `https://YOURNAME.github.io/hallow-single/`.

## 2. Deploy the room server (Render)

GitHub Pages only serves files, so rooms need a separate server.

1. Sign up at render.com with your GitHub account.
2. **New > Web Service**, pick the `hallow-single` repository.
3. Root Directory: `server`. Build Command: `npm install`. Start Command: `npm start`. Instance type: Free.
4. Recommended: add environment variable `ALLOWED_ORIGIN` = `https://YOURNAME.github.io` (no path, no trailing slash).
5. Deploy. Your address is shown at the top, like `https://hallow-abc.onrender.com`.
6. The game needs it as `wss://hallow-abc.onrender.com`. Either edit `js/config.js`
   (`DEFAULT_SERVER = 'wss://...'`), so friends need not type anything, or type it on the start page.

A free server sleeps after 15 minutes without traffic and takes about a minute to wake.
Rooms live in memory, so they disappear when it restarts.

## 3. Play

Open the Pages address in the Quest browser. Press **Enable microphone** first if you want voice,
then **Enter VR**.

| Action | Quest | Desktop / phone |
|---|---|---|
| Move | push hands against surfaces | WASD / ▲ |
| Jump | push down hard and let go | Space / Jump |
| Climb | hold grip against a surface and pull | hold E near a surface |
| Turn | right stick | drag |
| Press buttons | point and pull trigger, or touch with hand | click |
| Pause menu | Y | P / Menu |
| Mute | X | microphone menu |

The lobby inside the lamp posts is safe. The Warden cannot reach the tunnel or high places.
Join codes can be entered on the screen or the 3D keyboard.

## 4. Test checklist (do this before trusting it)

- [ ] Forest, monster and your hands (three fingers) appear in the headset
- [ ] Walking, jumping and climbing feel right
- [ ] Frame rate is smooth near the lobby and in the trees
- [ ] A second device joins with the code and you see each other move and change colour
- [ ] You hear each other; mute works
- [ ] Try voice with the two devices on different networks

If voice connects on the same Wi-Fi but not across networks, you need a TURN server:
add its details to `ICE_SERVERS` in `js/config.js`.

## What has been tested so far

Passed automatically: movement physics, monster behaviour, menu logic, and the room server with real
WebSocket clients (codes, bad codes, sync, disconnects, host change, full room).
In two headless Chrome browsers on one machine with fake microphones: room join and two-way WebRTC audio.

**Not tested:** anything you see in 3D (the 3D library could not be downloaded, so a non-drawing
stand-in was used), a real Quest, real controllers, a deployed server, or voice between two networks.

Developers: `cd server && npm install`, then from the root
`NODE_PATH=server/node_modules node --test tests/*.test.mjs`. To run locally use `npx serve .` and `npm start` in `server`.

## Limits

One map. Rooms hold up to 10. Player positions are trusted from each device, so it is meant for friends,
not for stopping cheaters. After a dropped connection, rejoin with the code.
