/**
 * Film généré par IA d'après la Végétarienne d'AZZO (mêmes fichiers que le site actuel).
 * Plans : 0 → 4,38 s la pizza, la caméra s'approche ; 4,38 → 9,4 s une part soulevée, le fromage file ;
 * 9,4 → 13,37 s gros plan sur la croûte.
 */

export type FilmSource = { w: number; h: number; codec: 'av1' | 'hevc' | 'h264'; type: string; src: string; bytes: number }

const wide: FilmSource[] = [
  { w: 2016, h: 1152, codec: 'av1', type: 'video/mp4; codecs="av01.0.12M.10"', src: '/film/film-wide-2016-av1-f19a9b41.mp4', bytes: 5540222 },
  { w: 2016, h: 1152, codec: 'hevc', type: 'video/mp4; codecs="hvc1.2.4.L150.B0"', src: '/film/film-wide-2016-hevc-006e886c.mp4', bytes: 6292277 },
  { w: 2016, h: 1152, codec: 'h264', type: 'video/mp4; codecs="avc1.640032"', src: '/film/film-wide-2016-h264-4cb42544.mp4', bytes: 9529670 },
]

const square: FilmSource[] = [
  { w: 1152, h: 1152, codec: 'av1', type: 'video/mp4; codecs="av01.0.09M.10"', src: '/film/film-square-1152-av1-0feae24a.mp4', bytes: 3423843 },
  { w: 1152, h: 1152, codec: 'hevc', type: 'video/mp4; codecs="hvc1.2.4.L123.B0"', src: '/film/film-square-1152-hevc-eb608fd5.mp4', bytes: 3346487 },
  { w: 1152, h: 1152, codec: 'h264', type: 'video/mp4; codecs="avc1.64002A"', src: '/film/film-square-1152-h264-822097b9.mp4', bytes: 5587844 },
]

export const FILM = {
  fps: 60,
  duration: 13.367,
  shots: [
    { start: 0, end: 4.3833 },
    { start: 4.3833, end: 9.4 },
    { start: 9.4, end: 13.367 },
  ],
  wide,
  square,
  /** horizontal crop of the square variant per shot (px in the 2016 frame) — for reference */
  squareCropX: [432, 225, 144],
  disclosure: 'Vidéo générée par IA d’après notre Végétarienne · visuel non contractuel',
  posters: {
    wide: { avif: '/img/film-poster-2016.avif', webp: '/img/film-poster-2016.webp', jpg: '/img/film-poster.jpg' },
    wideSet: [672, 1008, 1344, 2016],
    square: [384, 576, 768, 1152],
  },
  still: { jpg: '/img/film-still.jpg', set: [672, 1008, 1344, 2016] },
} as const

/** Quantize a time to the middle of its frame, so seeks always land on a real frame. */
export const frameTime = (t: number) => (Math.floor(t * FILM.fps) + 0.5) / FILM.fps
