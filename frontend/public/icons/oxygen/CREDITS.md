# Icon credits — KDE Oxygen

The `.svg` files in this directory are from the **KDE Oxygen icon theme**,
used under the **GNU Lesser General Public License, version 3 or later
(LGPL-3.0-or-later)**.

- Upstream project: https://invent.kde.org/frameworks/oxygen-icons
  (KDE: https://kde.org/)
- Pinned upstream commit:
  `b99bfc926e6735a085423ade4e66a9eaf99c8f71`
- Licence verified from the upstream repository files `COPYING`,
  `REUSE.toml` (SPDX-License-Identifier: LGPL-3.0-or-later for the icon
  artwork) and `LICENSES/LGPL-3.0-or-later.txt` at that commit.
- Copyright holders named upstream (see `COPYING` in this directory):
  Nuno Pinheiro, David Vignoni, David Miller, Johann Ollivier Lapeyre,
  Kenneth Wimer, Riccardo Iaconelli (2007) and others.
- Licence texts included here: `COPYING` (upstream notice),
  `LICENSES/LGPL-3.0-or-later.txt`, and `LICENSES/GPL-3.0.txt`
  (the LGPLv3 incorporates the GPLv3 by reference).

## How the icons are used here

Each icon is kept as a **separate `.svg` file** in this directory and loaded
at runtime with an `<img>` element (`frontend/src/win/icons.tsx`). They are
not embedded into the JavaScript bundle or any binary. Anyone may copy,
modify and redistribute these files under the LGPL-3.0-or-later; the SVG
files in this directory are the preferred modifiable form.

## Modifications

None to the artwork. Upstream ships these icons gzip-compressed as
`.svgz`; the files here are the same SVG documents decompressed to plain
`.svg` so static hosting serves them correctly. No paths, colours or
metadata were edited, and files were renamed only to their upstream
basename (dropping the category directory).

## Files and upstream source paths

All paths are under `scalable/` in the upstream repository at the pinned
commit, e.g.
`https://invent.kde.org/frameworks/oxygen-icons/-/raw/b99bfc926e6735a085423ade4e66a9eaf99c8f71/scalable/places/folder.svgz`

| File here | Upstream path |
| --- | --- |
| computer.svg | scalable/devices/computer.svgz |
| camera-photo.svg | scalable/devices/camera-photo.svgz |
| folder.svg | scalable/places/folder.svgz |
| folder-documents.svg | scalable/places/folder-documents.svgz |
| folder-downloads.svg | scalable/places/folder-downloads.svgz |
| folder-development.svg | scalable/places/folder-development.svgz |
| folder-image.svg | scalable/places/folder-image.svgz |
| folder-sound.svg | scalable/places/folder-sound.svgz |
| folder-video.svg | scalable/places/folder-video.svgz |
| folder-activities.svg | scalable/places/folder-activities.svgz |
| folder-favorites.svg | scalable/places/folder-favorites.svgz |
| user-home.svg | scalable/places/user-home.svgz |
| user-identity.svg | scalable/places/user-identity.svgz |
| document-multiple.svg | scalable/places/document-multiple.svgz |
| applications-science.svg | scalable/categories/applications-science.svgz |
| applications-utilities.svg | scalable/categories/applications-utilities.svgz |
| applications-engineering.svg | scalable/categories/applications-engineering.svgz |
| applications-graphics.svg | scalable/categories/applications-graphics.svgz |
| preferences-system.svg | scalable/categories/preferences-system.svgz |
| office-address-book.svg | scalable/apps/office-address-book.svgz |
| office-calendar.svg | scalable/apps/office-calendar.svgz |
| preferences-desktop-user.svg | scalable/apps/preferences-desktop-user.svgz |
| x-office-document.svg | scalable/mimetypes/x-office-document.svgz |
| application-vnd.oasis.opendocument.text.svg | scalable/mimetypes/application-vnd.oasis.opendocument.text.svgz |
| image-x-generic.svg | scalable/mimetypes/image-x-generic.svgz |
| configure.svg | scalable/actions/configure.svgz |
| media-playback-start.svg | scalable/actions/media-playback-start.svgz |
| view-calendar-timeline.svg | scalable/actions/view-calendar-timeline.svgz |

## Not from Oxygen

Three icons on this site are original artwork drawn for this portfolio
(no legally reusable equivalent exists): the Rocky character, the
Pixelator app glyph and the water-bottle simulation glyph, all in
`frontend/src/win/icons.tsx`. No Microsoft/Windows icon artwork is used
anywhere on this site.
