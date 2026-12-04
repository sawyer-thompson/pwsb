# PWSB interface

Current direction comes directly from the user's UI requests; do not run Impeccable for this project.

- The supplied Comic Sans MS Bold TTF is self-hosted as PWSB Comic Sans through @font-face, with no local() or OS Comic Sans dependency. All interface text uses the supplied bold font.
- Pure black page background; opaque #202020 sound boxes.
- Centered, lowercase, one-line top heading: purdue's worst soundboard.
- Each sound box contains its image and one centered white title, without secondary labels.
- No favorites, hero slogans, footer, now-playing bar, or volume slider. Master volume is 100%.
- The main view contains only the title and sound cards, plus the MIDI toggle on desktop. No Add sounds button, divider, counts, search, overlap, or stop controls. Escape still stops playback; new triggers layer over existing sounds.
- Six desktop columns, four at intermediate widths, three on phones (two on very narrow screens).
- MIDI assignments include complete image cards above the piano keys. The regular grid is hidden in MIDI mode. MIDI playback is always full volume regardless of key velocity; clips layer. Mobile never offers MIDI mode.
- Keep keyboard focus rings, screen-reader announcements, and reduced-motion support.
