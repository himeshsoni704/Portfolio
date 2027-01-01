// ───────────────────────────────────────────────────────────
// PHOTOGRAPHY (shown in the Vista desktop)
// No real photographs in the repo yet. Every slot below is an
// EMPTY slot (src: '') — the gallery renders it as a clearly
// marked "Your photo here" frame. No stock imagery is passed
// off as Himesh's work.
//
// To fill a slot: drop the file in frontend/public/photos/
// and set src to '/photos/<file>', alt to a description, and
// caption to a short label. Original aspect ratio is kept.
// ───────────────────────────────────────────────────────────

export type Photo = {
  src: string;
  alt: string;
  caption: string;
};

export const PHOTOS: Photo[] = [
  { src: '', alt: 'Empty photo slot 01', caption: 'Your photo here — 01' },
  { src: '', alt: 'Empty photo slot 02', caption: 'Your photo here — 02' },
  { src: '', alt: 'Empty photo slot 03', caption: 'Your photo here — 03' },
  { src: '', alt: 'Empty photo slot 04', caption: 'Your photo here — 04' },
  { src: '', alt: 'Empty photo slot 05', caption: 'Your photo here — 05' },
  { src: '', alt: 'Empty photo slot 06', caption: 'Your photo here — 06' },
];
