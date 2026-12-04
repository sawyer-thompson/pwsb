# PWSB — Purdue's Worst Soundboard

A static soundboard for the friends. Comic Sans, a black background, boxed image pads with centered white titles, instant playback at full master volume, and a desktop-only MIDI keyboard view. No backend, accounts, paid services, or runtime dependencies.

## Run locally

Install Node.js 22 or later, then run:

```sh
npm start
```

Open **http://localhost:4173**. The audio index is generated when the server starts. Restart it after adding files. Opening index.html directly with a file:// URL does not support loading the sound catalog; use the server.

## Add sounds

1. Drop MP3s into **audio/**. For example, `audio/vine-boom.mp3`.
2. Add a matching image, such as `images/vine-boom.jpg`. PNG, JPG, JPEG, WebP, GIF, AVIF, and SVG are supported. A waveform image is used when none is provided.
3. Commit and push. The deployment workflow regenerates the catalog automatically.

File names become display names. Nested folders work: `audio/friends/oh-no.mp3` can pair with `images/friends/oh-no.png`.

For custom labels, categories, or image paths, edit **sounds.config.json**:

```json
{
  "sounds": [
    {
      "file": "vine-boom.mp3",
      "name": "Vine Boom",
      "image": "images/vine-boom.jpg",
      "category": "Group classics"
    }
  ]
}
```

Optional per-sound `gain` in sounds.config.json adjusts playback level. A gain of `1.4` boosts that sound by 40% in both the regular and MIDI views.

Image paths are relative to this repository. Audio file names can include spaces and Unicode. Renaming an audio file changes its identity. MIDI starting-note preferences are stored in each browser.

The board contains the supplied MP3s and their matching images. No demo sounds are included; an empty audio folder produces an empty board.

## Deploy to GitHub Pages

Repository: [sawyer-thompson/pwsb](https://github.com/sawyer-thompson/pwsb).

Live soundboard: [purdue's worst soundboard](https://sawyer-thompson.github.io/pwsb/).

1. Push changes to the repository's `main` branch.
2. Open the repository's **Settings → Pages** and set **Source → GitHub Actions**.
3. The included **Deploy PWSB to GitHub Pages** workflow builds and publishes the site. If the first push ran before you selected the source, run it again from the Actions tab.
4. The published address will be `https://sawyer-thompson.github.io/pwsb/`.

All site assets use relative URLs, including encoded audio paths, so the repository subpath works. The workflow uploads only **dist/**; development scripts and project documentation are excluded.

The workflow follows [GitHub's custom Pages workflow guidance](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).

To build the static output yourself:

```sh
npm run check
npm test
npm run build
```

No npm install is required. The output in **dist/** is ordinary HTML, CSS, JavaScript, audio, images, and locally hosted fonts.

## MIDI mode

MIDI mode appears only at desktop widths (1024px+) on devices with a fine pointer and hover support. It is suppressed on phones and tablets. There is no mobile MIDI switch.

1. Plug in a MIDI keyboard and use a supporting desktop browser such as Chrome or Edge.
2. Click the **keyboard icon in the top-right of the title bar**, then **Connect keyboard** and allow the browser's MIDI permission.
3. Choose the input and starting note, or choose **Learn first note** and press the first key you want to use.
4. Twelve consecutive MIDI notes trigger twelve sounds. Switch sound banks for larger boards. The assignments follow the catalog order.

The visible piano previews the same assignments, with complete sound images and titles above the keys. The separate sound grid is hidden while MIDI mode is open. Note-on messages with positive velocity trigger the complete sample; note-off messages and velocity-zero note-ons do not retrigger it. All positive-velocity key presses play at full volume, regardless of velocity. Clips overlap: triggering a new sound leaves existing clips playing. **Escape** silences everything, including pending loads.

MIDI requires HTTPS (provided by GitHub Pages) or localhost and browser permission. [Web MIDI browser requirements](https://developer.mozilla.org/en-US/docs/Web/API/Web_MIDI_API). Physical keyboard testing requires your hardware; the on-screen keys can be tested without one.

## Shortcuts and accessibility

- `Escape` stops all sounds.
- `Tab` navigates controls; `Enter` or `Space` plays a focused pad.
- Visible focus rings, labeled buttons, playback announcements, and reduced-motion support are included.

The interface uses the supplied Comic Sans MS Bold TTF, served locally from fonts/comic-sans-ms-bold.ttf through a custom font family. It does not depend on Comic Sans being installed on the visitor’s device. The site is unofficial and not affiliated with Purdue University.
