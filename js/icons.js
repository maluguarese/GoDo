/*
 * Ícones em SVG inline (traço herda a cor do texto via currentColor).
 * Ficam em JS, e não em arquivo .svg externo, para funcionar também ao abrir o
 * index.html direto do disco (file://), onde <use href="arquivo.svg#id"> é bloqueado.
 */
window.GoDo = window.GoDo || {};

GoDo.icons = (function () {
  const PATHS = {
    home: '<path d="M4 10.4 12 4l8 6.4V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z"/>',
    user: '<circle cx="12" cy="8.2" r="3.7"/><path d="M4.8 20c.9-3.7 3.7-5.6 7.2-5.6s6.3 1.9 7.2 5.6"/>',
    bell: '<path d="M6 16.5V11a6 6 0 1 1 12 0v5.5l1.6 2H4.4z"/><path d="M10 20.6a2.1 2.1 0 0 0 4 0"/>',
    flame: '<path d="M12 21c-3.8 0-6.5-2.6-6.5-6.2 0-2.6 1.4-4.4 2.9-5.9.4 1.5 1.2 2.5 2.3 3-.3-3.4 1-6.3 3.4-8 0 2.7 1.3 4.3 2.7 5.9 1.2 1.4 2.2 2.9 2.2 5 0 3.6-2.9 6.2-7 6.2z"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
    camera: '<path d="M4 8.6A1.6 1.6 0 0 1 5.6 7h2.1l1.5-2h5.6l1.5 2h2.1A1.6 1.6 0 0 1 20 8.6v8.8a1.6 1.6 0 0 1-1.6 1.6H5.6A1.6 1.6 0 0 1 4 17.4z"/><circle cx="12" cy="12.6" r="3.4"/>',
    chevronRight: '<path d="m9.5 6 6 6-6 6"/>',
    chevronLeft: '<path d="m14.5 6-6 6 6 6"/>',
    chevronDown: '<path d="m6 9.5 6 6 6-6"/>',
    minus: '<path d="M5 12h14"/>',
    heart: '<path d="M12 20s-7.5-4.5-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.5 12 20 12 20z"/>',
    trophy: '<path d="M8 4h8v5.2a4 4 0 0 1-8 0z"/><path d="M8 6H5.6a2.6 2.6 0 0 0 2.7 4M16 6h2.4a2.6 2.6 0 0 1-2.7 4"/><path d="M12 13.2V17M8.5 20h7M10 17h4"/>',
    trendingUp: '<path d="m4 16 5-5 4 4 7-7"/><path d="M15 8h5v5"/>',
    clock: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4.3l2.8 1.8"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    check: '<path d="m5 12.5 4.2 4.2L19 7"/>',
    share: '<path d="M12 15V4.5"/><path d="m7.8 8.4 4.2-4.2 4.2 4.2"/><path d="M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/>',
    close: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
    star: '<path d="m12 4 2.4 4.9 5.4.8-3.9 3.8.9 5.4L12 16.4l-4.8 2.5.9-5.4-3.9-3.8 5.4-.8z"/>',
    trash: '<path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4.5A1.5 1.5 0 0 1 3 13.5v-9A1.5 1.5 0 0 1 4.5 3h9A1.5 1.5 0 0 1 15 4.5V5"/>',
    idCard: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><circle cx="9" cy="11" r="2.2"/><path d="M5.8 16.2c.6-1.6 1.8-2.4 3.2-2.4s2.6.8 3.2 2.4M14.5 10h4M14.5 13.5h3"/>',
    volume: '<path d="M4.5 9.5h3l4-3.5v12l-4-3.5h-3z"/><path d="M15 9a4 4 0 0 1 0 6M17.6 6.5a7.5 7.5 0 0 1 0 11"/>',
    volumeOff: '<path d="M4.5 9.5h3l4-3.5v12l-4-3.5h-3z"/><path d="m15.5 9.5 5 5M20.5 9.5l-5 5"/>',
    bellOff: '<path d="M8.2 6.4A6 6 0 0 1 18 11v4M6 11v5.5l-1.6 2h12.8"/><path d="M10 20.6a2.1 2.1 0 0 0 4 0M4 4l16 16"/>',
    vibrate: '<rect x="8" y="4" width="8" height="16" rx="1.8"/><path d="M4.5 9v6M19.5 9v6"/>',
    pause: '<path d="M9 6.5v11M15 6.5v11"/>',
    logout: '<path d="M14 5H6.5A1.5 1.5 0 0 0 5 6.5v11A1.5 1.5 0 0 0 6.5 19H14"/><path d="M10.5 12H20M16.5 8.5 20 12l-3.5 3.5"/>',
    edit: '<path d="m14.5 6 3.5 3.5M5 19l1-4.2L16 4.8a1.6 1.6 0 0 1 2.3 0l1 1a1.6 1.6 0 0 1 0 2.3L9.2 18z"/>',
    help: '<circle cx="12" cy="12" r="8"/><path d="M9.8 9.6a2.3 2.3 0 0 1 4.4.9c0 1.6-2.2 2-2.2 3.4M12 16.6v.1"/>',
    info: '<circle cx="12" cy="12" r="8"/><path d="M12 11v5M12 8v.1"/>',
    refresh: '<path d="M19 12a7 7 0 1 1-2.1-5"/><path d="M19 4.5V9h-4.5"/>',
    users: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3.5 19c.7-3.2 2.8-4.8 5.5-4.8s4.8 1.6 5.5 4.8"/><path d="M15.5 5.6a3.2 3.2 0 0 1 0 5.8M17.4 14.6c1.6.6 2.7 2 3.1 4.4"/>',
    text: '<path d="M5 7V5h10v2M10 5v14M8 19h4"/><path d="M14 12v-1.5h6V12M17 10.5V19M15.5 19h3"/>',
    motion: '<path d="M4 12h3l2-5 4 10 2-5h5"/>',
    timer: '<circle cx="12" cy="13" r="7"/><path d="M12 9.5V13l2.2 1.6M9.5 3.5h5"/>',
    zap: '<path d="M13 3.5 5.5 13.5H12l-1 7 7.5-10H12z"/>',
    sparkles: '<path d="M10 4 11.4 8.6 16 10l-4.6 1.4L10 16l-1.4-4.6L4 10l4.6-1.4zM17.5 14.5l.7 2.3 2.3.7-2.3.7-.7 2.3-.7-2.3-2.3-.7 2.3-.7z"/>'
  };

  // Ícones preenchidos (sem traço)
  const FILLED = {
    play: '<path d="M9 7.1v9.8c0 .8.9 1.3 1.6.9l7.6-4.9c.6-.4.6-1.3 0-1.7L10.6 6.3C9.9 5.8 9 6.3 9 7.1z"/>',
    heartFilled: '<path d="M12 20s-7.5-4.5-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.5 12 20 12 20z"/>',
    flameFilled: '<path d="M12 21c-3.8 0-6.5-2.6-6.5-6.2 0-2.6 1.4-4.4 2.9-5.9.4 1.5 1.2 2.5 2.3 3-.3-3.4 1-6.3 3.4-8 0 2.7 1.3 4.3 2.7 5.9 1.2 1.4 2.2 2.9 2.2 5 0 3.6-2.9 6.2-7 6.2z"/>',
    starFilled: '<path d="m12 4 2.4 4.9 5.4.8-3.9 3.8.9 5.4L12 16.4l-4.8 2.5.9-5.4-3.9-3.8 5.4-.8z"/>',
    sparkle: '<path d="M12 3.5 13.7 9l5.3 1.7-5.3 1.7L12 17.9l-1.7-5.5L5 10.7 10.3 9z"/>',
    stop: '<rect x="7" y="7" width="10" height="10" rx="2"/>',
    fastForward: '<path d="M4.5 7.2v9.6c0 .8.9 1.2 1.5.7l5.6-4.8c.5-.4.5-1.1 0-1.5L6 6.5c-.6-.5-1.5-.1-1.5.7zM12.5 7.2v9.6c0 .8.9 1.2 1.5.7l5.6-4.8c.5-.4.5-1.1 0-1.5L14 6.5c-.6-.5-1.5-.1-1.5.7z"/>'
  };

  /** Devolve o SVG do ícone. Sempre decorativo: o rótulo acessível fica no controle. */
  function icon(name, className) {
    const cls = 'icon' + (className ? ' ' + className : '');
    if (FILLED[name]) {
      return '<svg class="' + cls + '" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">' + FILLED[name] + '</svg>';
    }
    return '<svg class="' + cls + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + (PATHS[name] || '') + '</svg>';
  }

  return { icon: icon };
})();
