/* ============ كركبة — أيقونات SVG (بدل الإيموجي في الواجهة) ============ */
"use strict";
window.KarkabaIcons = (function () {
  // كل الأيقونات على شبكة 24×24، خطوط بس، بتاخد لون النص اللي حواليها.
  const P = {
    home: '<path d="M3.5 11.2 12 4l8.5 7.2"/><path d="M6 10v9.5h4.2V14h3.6v5.5H18V10"/>',
    replay: '<path d="M20.5 12a8.5 8.5 0 1 1-2.6-6.1"/><path d="M20.5 3.6v4.9h-4.9"/>',
    trophy: '<path d="M8 3.5h8v4.6a4 4 0 0 1-8 0z"/><path d="M8 5H5.2v1.6A3.2 3.2 0 0 0 8.4 9.8M16 5h2.8v1.6a3.2 3.2 0 0 1-3.2 3.2"/><path d="M12 12.2v3.9M8.6 20.5h6.8M9.6 16.1h4.8l.6 4.4H9z"/>',
    crown: '<path d="M3.6 17.4 5 7.6l4.3 3.2L12 5l2.7 5.8L19 7.6l1.4 9.8z"/><path d="M3.6 17.4h16.8"/>',
    flag: '<path d="M6.2 20.5V3.8"/><path d="M6.2 4.4h11.6l-2 3.6 2 3.6H6.2z"/>',
    check: '<path d="M4.6 12.6 9.3 17.3 19.6 6.6"/>',
    x: '<path d="M6.2 6.2 17.8 17.8M17.8 6.2 6.2 17.8"/>',
    target: '<circle cx="12" cy="12" r="8.2"/><circle cx="12" cy="12" r="4.4"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/>',
    rocket: '<path d="M12 3.2c2.9 2 4.3 4.9 4.3 8 0 1.7-.5 3.2-1.3 4.5H9c-.8-1.3-1.3-2.8-1.3-4.5 0-3.1 1.4-6 4.3-8z"/><circle cx="12" cy="9.4" r="1.6"/><path d="M9 15.7c-1.6.8-2.4 2-2.6 3.9 1.9-.2 3.1-1 3.9-2.6M15 15.7c1.6.8 2.4 2 2.6 3.9-1.9-.2-3.1-1-3.9-2.6M12 17v3.4"/>',
    arrow: '<path d="M4.5 12h14"/><path d="m13.6 7.1 4.9 4.9-4.9 4.9"/>',
    share: '<path d="M12 15.8V3.9"/><path d="m8.2 7.7 3.8-3.8 3.8 3.8"/><path d="M5.2 13.6v5.1a1.8 1.8 0 0 0 1.8 1.8h10a1.8 1.8 0 0 0 1.8-1.8v-5.1"/>',
    soundOn: '<path d="M4 9.6h3l4-3.4v11.6l-4-3.4H4z"/><path d="M15 9a4.2 4.2 0 0 1 0 6M17.6 6.6a7.6 7.6 0 0 1 0 10.8"/>',
    soundOff: '<path d="M4 9.6h3l4-3.4v11.6l-4-3.4H4z"/><path d="m15.2 9.6 4.6 4.8M19.8 9.6l-4.6 4.8"/>',
    wifi: '<path d="M4.2 9.2a12 12 0 0 1 15.6 0"/><path d="M7 12.6a8 8 0 0 1 10 0"/><path d="M9.8 16a4 4 0 0 1 4.4 0"/><circle cx="12" cy="19" r="1.1" fill="currentColor" stroke="none"/>',
    users: '<circle cx="9" cy="8.4" r="3.1"/><path d="M3.4 19.4c.5-3.2 2.8-5 5.6-5s5.1 1.8 5.6 5"/><path d="M16.2 5.9a3 3 0 0 1 0 5.6M17.6 14.8c1.7.6 2.8 2.2 3.1 4.6"/>',
    whatsapp: '<path d="M20.2 11.7a8.1 8.1 0 0 1-12 7.1L3.8 20.2l1.4-4.3a8.1 8.1 0 1 1 15-4.2z"/><path d="M9 8.4c.5-.2 1 0 1.2.5l.6 1.2c.1.3 0 .6-.2.8l-.6.5c.5 1.1 1.4 2 2.5 2.5l.5-.6c.2-.2.5-.3.8-.2l1.2.6c.5.2.7.7.5 1.2-.3.8-1.2 1.3-2 1.2-2.8-.3-5-2.5-5.3-5.3-.1-.8.4-1.7 1.2-2z"/>',
    android: '<path d="M5.4 10.6h13.2v6.2a2 2 0 0 1-2 2H7.4a2 2 0 0 1-2-2z"/><path d="m6.6 7.4-1.4-2M17.4 7.4l1.4-2"/><path d="M5.8 10.6a6.2 6.2 0 0 1 12.4 0"/><circle cx="9.4" cy="8.2" r=".9" fill="currentColor" stroke="none"/><circle cx="14.6" cy="8.2" r=".9" fill="currentColor" stroke="none"/><path d="M9.4 18.8v1.8M14.6 18.8v1.8"/>',
    download: '<path d="M12 3.8v10.6"/><path d="m7.6 10.2 4.4 4.4 4.4-4.4"/><path d="M4.6 16.4v2.4a1.6 1.6 0 0 0 1.6 1.6h11.6a1.6 1.6 0 0 0 1.6-1.6v-2.4"/>',
    dice: '<rect x="3.8" y="3.8" width="16.4" height="16.4" rx="4.4"/><circle cx="8.4" cy="8.4" r="1.5" fill="currentColor" stroke="none"/><circle cx="15.6" cy="8.4" r="1.5" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="8.4" cy="15.6" r="1.5" fill="currentColor" stroke="none"/><circle cx="15.6" cy="15.6" r="1.5" fill="currentColor" stroke="none"/>',
    party: '<path d="m3.4 20.6 4-10.4 6.4 6.4z"/><path d="M11.4 4.6c.6-1.4 1.8-2.2 3.4-2.2"/><path d="M13.4 9.4c1.4-.8 2.8-.8 4.2 0"/><circle cx="17.8" cy="4.4" r="1.1" fill="currentColor" stroke="none"/><circle cx="20.4" cy="9.4" r="1.1" fill="currentColor" stroke="none"/><circle cx="19.6" cy="14.6" r="1.1" fill="currentColor" stroke="none"/>',
    equals: '<path d="M5.6 9.4h12.8M5.6 14.6h12.8"/>',
    star: '<path d="m12 3.8 2.6 5.4 5.9.8-4.3 4.1 1.1 5.9L12 17.2l-5.3 2.8 1.1-5.9L3.5 10l5.9-.8z"/>',
    flame: '<path d="M12 3.4c3.4 3.4 5.4 6 5.4 9a5.4 5.4 0 0 1-10.8 0c0-1.4.5-2.6 1.5-3.9.4 1.2 1 2 1.9 2.4-.4-2.6.3-4.9 2-7.5z"/>',
    clock: '<circle cx="12" cy="12" r="8.2"/><path d="M12 7.4V12l3.2 2"/>',
    handshake: '<path d="M2.8 10.2h3.4l3 3.2"/><path d="M21.2 10.2h-3.4l-3 3.2"/><path d="m8.8 13.4 2.2 2.2a1.4 1.4 0 0 0 2 0l2.2-2.2"/><path d="m9.6 10.6 2.6 2.6M14.4 10.6 11.8 13.2"/>',
    vote: '<path d="M4.6 12.4h14.8v7.2H4.6z"/><path d="M4.6 12.4 8 6.4h8l3.4 6"/><path d="M9.6 9.4h4.8"/>',
    moon: '<path d="M19.4 14.8A8 8 0 0 1 9.2 4.6a8.2 8.2 0 1 0 10.2 10.2z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M18.4 5.6l-1.6 1.6M7.2 16.8l-1.6 1.6"/>',
    eye: '<path d="M2.8 12S6 6.6 12 6.6 21.2 12 21.2 12 18 17.4 12 17.4 2.8 12 2.8 12z"/><circle cx="12" cy="12" r="2.8"/>',
    eyeOff: '<path d="M4 4l16 16"/><path d="M9.6 5.2A9.9 9.9 0 0 1 12 5c6 0 9.2 7 9.2 7a17 17 0 0 1-3.3 4M6.4 7.4A16.4 16.4 0 0 0 2.8 12S6 19 12 19c1.5 0 2.8-.4 4-1"/>',
    magnifier: '<circle cx="10.6" cy="10.6" r="6.4"/><path d="m15.4 15.4 4.6 4.6"/>',
    question: '<circle cx="12" cy="12" r="8.4"/><path d="M9.6 9.6a2.6 2.6 0 1 1 3.4 2.5c-.7.3-1 .9-1 1.7v.4"/><circle cx="12" cy="17" r="1" fill="currentColor" stroke="none"/>',
    thought: '<path d="M4.4 12.6a3.6 3.6 0 0 1 1.4-6.9 4.6 4.6 0 0 1 8.6-1.2 3.7 3.7 0 0 1 4.9 4.6 3.4 3.4 0 0 1-1.6 6.1H7.4a3.2 3.2 0 0 1-3-2.6z"/><circle cx="8.2" cy="19" r="1.1"/><circle cx="5.4" cy="21.4" r=".8"/>',
    fork: '<path d="M6.4 20.4V13a4 4 0 0 1 4-4h6.2"/><path d="m13.8 6 3 3-3 3"/><path d="M6.4 13a4 4 0 0 1 4-4"/>',
    brain: '<path d="M12 5.4a3 3 0 0 0-5.6 1.4A3.2 3.2 0 0 0 4.6 12a3.4 3.4 0 0 0 1.8 5.2 3 3 0 0 0 5.6 1.2z"/><path d="M12 5.4a3 3 0 0 1 5.6 1.4A3.2 3.2 0 0 1 19.4 12a3.4 3.4 0 0 1-1.8 5.2 3 3 0 0 1-5.6 1.2z"/><path d="M12 5.4v13.2"/>',
    palette: '<path d="M12 3.6a8.4 8.4 0 0 0 0 16.8c1.4 0 2.2-.8 2.2-1.9 0-1.4-1.4-1.7-1.4-3 0-1 .8-1.7 1.9-1.7h1.7a3.9 3.9 0 0 0 4-4c0-3.6-3.6-6.2-8.4-6.2z"/><circle cx="8.2" cy="9" r="1.1" fill="currentColor" stroke="none"/><circle cx="12.4" cy="7.4" r="1.1" fill="currentColor" stroke="none"/><circle cx="7.4" cy="13.4" r="1.1" fill="currentColor" stroke="none"/>',
    wheel: '<circle cx="12" cy="12" r="8.2"/><path d="M12 3.8v16.4M4.4 9.6l15.2 4.8M4.4 14.4l15.2-4.8"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/>',
    ban: '<circle cx="12" cy="12" r="8.2"/><path d="m6.4 17.6 11.2-11.2"/>',
    knife: '<path d="M4.6 19.4 15.2 8.8"/><path d="m13.8 7.4 2.8 2.8 1.8-1.8a2 2 0 0 0-2.8-2.8z"/><path d="m4.6 19.4 1.6-3.4 1.8 1.8z"/>',
    bomb: '<circle cx="10.6" cy="14.6" r="6.6" fill="currentColor" stroke="none"/><rect x="13.2" y="5.6" width="4.8" height="3.4" rx="1.1" transform="rotate(45 15.6 7.3)" fill="currentColor" stroke="none"/><path d="M16.9 6.2c1.2-1.2 2.5-1.2 3.7 0"/><path d="m21 2.6.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6z" fill="currentColor" stroke="none"/>',
    masks: '<path d="M3.6 6.4h7.2v3.2a3.6 3.6 0 0 1-7.2 0z"/><circle cx="5.8" cy="9" r=".9" fill="currentColor" stroke="none"/><circle cx="8.6" cy="9" r=".9" fill="currentColor" stroke="none"/><path d="M13.2 11.2h7.2v3.2a3.6 3.6 0 0 1-7.2 0z"/><circle cx="15.4" cy="13.8" r=".9" fill="currentColor" stroke="none"/><circle cx="18.2" cy="13.8" r=".9" fill="currentColor" stroke="none"/><path d="M7.2 16.4c1.6 1.2 3.2 1.4 4.8.4"/>',
    spy: '<path d="M3.4 9.4h17.2l-1.6-3H5z"/><path d="M5 9.4h14v2.2H5z"/><circle cx="9" cy="13.6" r="2.4"/><circle cx="15" cy="13.6" r="2.4"/><path d="M11.4 13.6h1.2M6.6 13.6H5v1.6M17.4 13.6H19v1.6"/><path d="M8.4 18.6c2.4 1.2 4.8 1.2 7.2 0"/>',
    zipper: '<path d="M4.6 7.4c1.8-1.6 3.6-1.6 5.4 0s3.6 1.6 5.4 0 3.6-1.6 5.4 0"/><path d="M4.6 12c1.8-1.6 3.6-1.6 5.4 0s3.6 1.6 5.4 0 3.6-1.6 5.4 0"/><rect x="10.4" y="10.2" width="3.2" height="4" rx="1.1"/><path d="M12 14.2v6"/>',
    forehead: '<circle cx="12" cy="14.6" r="5.6"/><rect x="9.4" y="2.6" width="5.2" height="4.4" rx="1.2"/><path d="M10.2 12.6h.01M13.8 12.6h.01"/><path d="M9.8 16.8c1.4 1 3 1 4.4 0"/>',
    wink: '<path d="M3 12s3.4-5.4 9-5.4S21 12 21 12s-3.4 5.4-9 5.4S3 12 3 12z"/><path d="M9 12.4c.8-.8 1.8-.8 2.6 0"/><circle cx="15.4" cy="11.6" r="1.4" fill="currentColor" stroke="none"/>',
    puzzle: '<path d="M9.6 4.4a2 2 0 0 1 4 0v1.2h2.8a1.4 1.4 0 0 1 1.4 1.4v2.8h1.2a2 2 0 0 1 0 4h-1.2V18a1.4 1.4 0 0 1-1.4 1.4h-2.8v-1.2a2 2 0 0 0-4 0v1.2H6.8A1.4 1.4 0 0 1 5.4 18v-2.8h1.2a2 2 0 0 0 0-4H5.4V7a1.4 1.4 0 0 1 1.4-1.4h2.8z"/>',
    letters: '<rect x="3.6" y="7" width="7.2" height="10" rx="1.6"/><rect x="13.2" y="7" width="7.2" height="10" rx="1.6"/><path d="M5.6 14.4 7.2 9.6l1.6 4.8M6.1 13h2.2M15.4 9.6v4.8M15.4 9.6h1.6a1.2 1.2 0 0 1 0 2.4h-1.6"/>',
    board: '<rect x="3.6" y="4.4" width="16.8" height="15.2" rx="2"/><path d="M3.6 9.4h16.8M9.2 9.4v10.2M14.8 9.4v10.2"/>',
    gavel: '<path d="m5 19.4 6.4-6.4"/><path d="m9.6 7.4 7 7"/><path d="m12.4 4.6 3.2 3.2-2.6 2.6-3.2-3.2z"/><path d="m16.6 8.8 2.8 2.8-2.6 2.6-2.8-2.8z"/><path d="M3.6 21.4h8"/>',
    scales: '<path d="M12 4v15.4M8 20.4h8"/><path d="M4.4 8.6h15.2"/><path d="M7.2 8.6 4.4 15h5.6z"/><path d="M16.8 8.6 14 15h5.6z"/><circle cx="12" cy="4.6" r="1.2"/>',
    clapper: '<path d="M4 10h16v9.4a1.8 1.8 0 0 1-1.8 1.8H5.8A1.8 1.8 0 0 1 4 19.4z"/><path d="m4.4 10 1.2-4.4 15 3.2-.4 1.2z"/><path d="m8.8 6.6 2 3.2M13.4 7.6l2 3.2"/>',
    puppet: '<path d="M12 3.4a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4z"/><path d="M12 7.8v4.6M8.4 8.6 12 10.6l3.6-2"/><path d="M9 12.4h6l1.6 6.4a1.6 1.6 0 0 1-1.6 2H9a1.6 1.6 0 0 1-1.6-2z"/><path d="M10.4 15.4h3.2"/>',
    threes: '<circle cx="7.4" cy="6.6" r="1.4" fill="currentColor" stroke="none"/><circle cx="7.4" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="7.4" cy="17.4" r="1.4" fill="currentColor" stroke="none"/><circle cx="16.6" cy="6.6" r="1.4" fill="currentColor" stroke="none"/><circle cx="16.6" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="16.6" cy="17.4" r="1.4" fill="currentColor" stroke="none"/>',
    swap: '<path d="M4.6 8.6h11.2"/><path d="m12.6 5.4 3.2 3.2-3.2 3.2"/><path d="M19.4 15.4H8.2"/><path d="m11.4 12.2-3.2 3.2 3.2 3.2"/>',
    skull: '<path d="M6 12.4a6 6 0 1 1 12 0v1.8a2.6 2.6 0 0 1-1.2 2.2v1.8a1.6 1.6 0 0 1-1.6 1.6H8.8a1.6 1.6 0 0 1-1.6-1.6v-1.8A2.6 2.6 0 0 1 6 14.2z"/><circle cx="9.6" cy="12.2" r="1.6"/><circle cx="14.4" cy="12.2" r="1.6"/><path d="M10.6 17.4v2M13.4 17.4v2"/>',
    heart: '<path d="M12 20.2S3.8 15.4 3.8 9.8A4.4 4.4 0 0 1 12 7.2a4.4 4.4 0 0 1 8.2 2.6c0 5.6-8.2 10.4-8.2 10.4z"/>',
    heartBroken: '<path d="M12 20.2S3.8 15.4 3.8 9.8A4.4 4.4 0 0 1 12 7.2a4.4 4.4 0 0 1 8.2 2.6c0 5.6-8.2 10.4-8.2 10.4z"/><path d="m12 7.2-1.6 3.4 2.6 1.4-2 3.2"/>',
    smile: '<circle cx="12" cy="12" r="8.4"/><circle cx="9.2" cy="10" r="1" fill="currentColor" stroke="none"/><circle cx="14.8" cy="10" r="1" fill="currentColor" stroke="none"/><path d="M8.4 14.4c1 1.4 2.2 2 3.6 2s2.6-.6 3.6-2"/>',
    devil: '<path d="M6.4 6.6 4.4 3.4l3.6 1.2M17.6 6.6l2-3.2-3.6 1.2"/><circle cx="12" cy="13" r="6.6"/><path d="m9.4 11.6 1.6 1.6M14.6 11.6 13 13.2"/><path d="M9.4 16.4c1.6-.8 3.6-.8 5.2 0"/>',
    shh: '<circle cx="12" cy="12" r="8.4"/><circle cx="9.2" cy="10.4" r="1" fill="currentColor" stroke="none"/><circle cx="14.8" cy="10.4" r="1" fill="currentColor" stroke="none"/><path d="M9.6 15.4h4.8"/>',
    pointDown: '<path d="M9.6 3.6h4.8l-.6 7.2h4.2c1 0 1.6.8 1.4 1.7l-1.2 5.6a2 2 0 0 1-2 1.6H9.6z"/><path d="M9.6 3.6H5.4v9.4h4.2"/>',
    globe: '<circle cx="12" cy="12" r="8.4"/><path d="M3.6 12h16.8"/><path d="M12 3.6c2.4 2.2 3.6 5 3.6 8.4s-1.2 6.2-3.6 8.4c-2.4-2.2-3.6-5-3.6-8.4S9.6 5.8 12 3.6z"/>',
    book: '<path d="M4.4 5.4A2 2 0 0 1 6.4 3.4H19v15.2H6.4a2 2 0 0 0-2 2z"/><path d="M4.4 5.4v15.2"/><path d="M8 7.4h7"/>',
    mic: '<rect x="9.2" y="3.4" width="5.6" height="9.6" rx="2.8"/><path d="M6.4 11.6a5.6 5.6 0 0 0 11.2 0M12 17.2v3.4M9.2 20.6h5.6"/>',
    pencil: '<path d="m5 19 1-4 9.6-9.6a2 2 0 0 1 2.8 0l.2.2a2 2 0 0 1 0 2.8L9 18z"/><path d="M14.4 6.4 17.6 9.6"/>',
    key: '<circle cx="8" cy="8.4" r="4.2"/><path d="m11 11.4 8 8M16 16.4l1.8-1.8M18.6 19l1.8-1.8"/>',
    lock: '<rect x="4.6" y="10.4" width="14.8" height="9.6" rx="2"/><path d="M8.2 10.4V8a3.8 3.8 0 0 1 7.6 0v2.4"/>',
    phone: '<rect x="6.4" y="2.6" width="11.2" height="18.8" rx="2.6"/><rect x="8.6" y="5" width="6.8" height="10.8" rx="1.2"/><path d="M10.4 18.4h3.2"/>',
    bolt: '<path d="M13.4 3 6 13.4h5.2L10.6 21l7.4-10.4h-5.2z"/>',
    medal: '<circle cx="12" cy="14.6" r="5"/><path d="m8.6 9.6-2.4-6h4.2l1.6 4 1.6-4h4.2l-2.4 6"/>',
    chess: '<path d="M9 3.8h6l-.8 3.4c1.6 1 2.4 2.6 2.4 4.4H7.4c0-1.8.8-3.4 2.4-4.4z"/><path d="M6.6 11.6h10.8l-.8 5.2H7.4z"/><path d="M5.4 16.8h13.2v3.4H5.4z"/>',
    diceLie: '<rect x="3.8" y="3.8" width="16.4" height="16.4" rx="4"/><circle cx="8.6" cy="8.6" r="1.3" fill="currentColor" stroke="none"/><circle cx="15.4" cy="8.6" r="1.3" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="8.6" cy="15.4" r="1.3" fill="currentColor" stroke="none"/><circle cx="15.4" cy="15.4" r="1.3" fill="currentColor" stroke="none"/>'
  };

  // أيقونة اللعبة في الصفحة الرئيسية (بدل الإيموجي)
  const GAME = {
    akbar: "globe", ana: "question", aqrab: "target", bakas: "spy", bara: "zipper", bomb: "bomb",
    dice: "diceLie", emoji: "clapper", fawazir: "puzzle", fina: "pointDown", gabein: "forehead",
    gawabghalat: "swap", ghamza: "wink", ghorfa: "wifi", mink: "magnifier", beit: "home",
    khayarak: "fork", bmeen: "thought", nazrat: "eye", qadi: "scales", maham: "board",
    omri: "eyeOff", hakem: "gavel", hokaya: "puppet", kelma: "letters", lawha: "board",
    mafia: "knife", mamnooa: "ban", mumathil: "masks", quiz: "question", rassam: "palette",
    roulette: "wheel", tlatla: "threes", trivia: "brain"
  };

  // الإيموجي اللي بيشتغل كأيقونة أو زرار في الواجهة (مش محتوى لعبة)
  const EMOJI = {
    "🏠": "home", "🔁": "replay", "🏆": "trophy", "👑": "crown", "🚀": "rocket", "▶": "arrow", "➡": "arrow",
    "✅": "check", "❌": "x", "🎯": "target", "🎲": "dice", "📤": "share", "🔊": "soundOn", "🔇": "soundOff",
    "🛜": "wifi", "👥": "users", "💚": "whatsapp", "📲": "android", "⬇": "download", "🏁": "flag",
    "🤝": "equals", "🗳": "vote", "🌙": "moon", "☀": "sun", "🎉": "party", "🤫": "shh", "😈": "devil",
    "🔪": "knife", "🕵": "spy", "👀": "eye", "🔍": "magnifier", "🧩": "puzzle", "🚫": "ban", "🎨": "palette",
    "🎡": "wheel", "⚖": "scales", "🎭": "masks", "🧠": "brain", "❓": "question", "💣": "bomb", "😉": "wink",
    "🤐": "zipper", "🙃": "swap", "🔤": "letters", "🥷": "spy", "😵": "skull", "💔": "heartBroken",
    "❤": "heart", "🖤": "heartBroken", "📱": "phone", "🌍": "globe", "⭐": "star", "🔥": "flame",
    "⏱": "clock", "🔒": "lock", "🔑": "key", "🎤": "mic", "✍": "pencil", "✏": "pencil", "💡": "bolt",
    "⚡": "bolt", "🏃": "rocket", "💥": "bolt", "🤦": "forehead", "🙈": "eyeOff", "💭": "thought",
    "🤔": "thought", "🤥": "threes", "🤪": "devil", "😌": "smile", "👉": "pointDown", "👇": "pointDown", "🏅": "medal", "🎬": "clapper", "🎁": "party"
  };

  function ico(name, cls) {
    const body = P[name];
    if (!body) return "";
    return '<svg class="ic' + (cls ? " " + cls : "") + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + body + "</svg>";
  }
  function game(id, fallback) { return ico(GAME[id]) || (fallback || ""); }
  function forEmoji(ch, fallback) { return ico(EMOJI[ch]) || fallback || ""; }
  function has(name) { return !!P[name]; }
  return { P, GAME, EMOJI, ico, game, forEmoji, has };
})();
