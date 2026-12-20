const paths = {
  wheel: 'M12 4a8 8 0 1 0 .01 0M8 22l4-10 4 10M12 4v8M4 12h16M6 6l12 12M18 6 6 18',
  race: 'M9 3h6M12 3v3M17 7l2-2M12 6a8 8 0 1 0 .01 0M12 14l4-4',
  bolt: 'M14 2 4 14h7l-1 8 10-13h-7z',
  star: 'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z',
  shirt: 'M8 3a4 4 0 0 0 8 0l6 4-3 5-2-1v10H7V11l-2 1-3-5Z',
  camera: 'M3 7h4l2-3h6l2 3h4v13H3ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  play: 'M7 4L20 12L7 20Z',
  pause: 'M7 5H10V19H7ZM15 5H18V19H15Z',
  gamepad:
    'M8 6h8c4 0 5 4 6 11 0 3-2 4-4 2l-3-3H9l-3 3c-2 2-4 1-4-2C3 10 4 6 8 6ZM6 11h4m-2-2v4m7-1h.2m2-2h.2',
  settings:
    'M10 2h4l.8 2.6 2.1.9L19.4 4l2.2 3.5-1.7 2.1.2 2.4 2 1.7-1.6 3.9-2.7-.2-1.8 1.7-.1 2.7H9l-.3-2.7-2-1.6-2.6.3-1.8-3.9 2-1.8V9.7L2.6 7.5 5 4l2.5 1.5 1.9-.9ZM15.7 12a3.7 3.7 0 1 1-7.4 0 3.7 3.7 0 1 1 7.4 0',
  sound: 'M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8M19 5q7 7 0 14',
  mute: 'M3 9h4l5-5v16l-5-5H3ZM17 9l6 6m0-6-6 6',
  full: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  pin: 'M20 10q0 5-8 12Q4 15 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  flag: 'M5 22V4c5-5 9 5 15 0v10c-5 5-10-5-15 0',
  enter: 'M9 4h11v16H9M2 12h12m-5-5 5 5-5 5',
  close: 'M6 6l12 12M6 18 18 6',
  jump: 'M12 19V4m-7 7 7-7 7 7M5 21h14',
  left: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7',
  run: 'M17 5a2 2 0 1 1-4 0 2 2 0 0 1 4 0M5 11l4-4 4 2 3 4h5M13 9l-4 5 5 2-2 6M9 14l-3 4H2',
  stop: 'M12 3a9 9 0 1 1 0 18 9 9 0 1 1 0-18M10 17V7h3a3 3 0 0 1 0 6h-3',
  brake: 'M3 6h18v12H3Zm5 4v4m4-4v4m4-4v4',
  gas: 'M7 2h10v20H7Zm4 4v12m2-12v12',
  map: 'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3ZM9 2v17m6-14v17',
  home: 'M3 11l9-8 9 8v10h-6v-7H9v7H3Z',
  garage: 'M2 21V8L12 3l10 5v13M6 21V10h12v11M7 14h10M7 18h10',
  cup: 'M3 8h14v7a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5zM17 9h2a3 3 0 0 1 0 6h-2M7 3v2m5-2v2',
  anchor: 'M12 7a2.5 2.5 0 1 0 0-5 2.5 2.5 0 1 0 0 5V22M6 10h12M2 14c1 10 19 10 20 0M2 14l4 2m16-2-4 2',
  leaf: 'M20 3C19 9 3 1 5 15c5 10 18 5 15-12M3 22l11-11',
  tower: 'M3 21h18M6 21V5l10-3v19M9 8h3m-3 4h3m-3 4h3',
  shop: 'M4 10v11h16V10M5 4h14l3 6H2ZM9 21v-6h6v6',
  sun: 'M12 6a6 6 0 1 1 0 12 6 6 0 0 1 0-12M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.4 1.4M19 19l1 1M4 20l1-1M19 5l1-1',
  reset: 'M4 9a9 9 0 1 1 1 9M4 3v6h6',
  check: 'M4 12l5 5L20 6',
}
export const icon = (name) =>
  `<svg width="24" height="24" viewBox="0 0 24 24" fill="${['play', 'pause'].includes(name) ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`
export const $ = (s) => document.querySelector(s)
document
  .querySelectorAll('[data-icon]')
  .forEach((el) => el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon)))
