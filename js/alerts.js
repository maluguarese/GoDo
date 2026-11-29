/*
 * Sons, vibração e notificação do sistema do GoDo.
 *
 * Resposta ao teste de usabilidade (P3: "um alerta sonoro iria ajudar bastante"):
 * o alerta "Foco interrompido!" agora toca um som, vibra (Android) e, se a pessoa
 * permitir, mostra uma notificação do sistema enquanto ela está fora do app.
 *
 * - Os sons são gerados na hora com a Web Audio API (sem arquivos de áudio).
 * - Navegadores só liberam áudio depois de um toque na página; o primeiro toque
 *   em qualquer lugar do app "destrava" o som (ver unlock()).
 * - Tudo respeita a tela Configurações: som, volume, vibração e notificação.
 * - Limitação conhecida: com o app em segundo plano, o iPhone pode silenciar o som
 *   da página. Por isso o alerta toca de novo assim que a pessoa volta.
 */
window.GoDo = window.GoDo || {};

GoDo.alerts = (function () {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  let ctx = null;
  let swRegistration = null;

  /* Áudio -------------------------------------------------------------------- */

  function context() {
    if (!AudioCtx) return null;
    if (!ctx) {
      try {
        ctx = new AudioCtx();
      } catch (err) {
        return null;
      }
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  // O primeiro toque/tecla na página libera o áudio (exigência do iOS e do Chrome)
  function unlock() {
    const audio = context();
    if (!audio) return;
    try {
      const buffer = audio.createBuffer(1, 1, 22050);
      const source = audio.createBufferSource();
      source.buffer = buffer;
      source.connect(audio.destination);
      source.start(0);
    } catch (err) { /* sem áudio: segue sem som */ }
  }

  ['pointerdown', 'keydown', 'touchend'].forEach((type) => {
    document.addEventListener(type, unlock, { passive: true });
  });

  function settings() {
    return GoDo.state.getSettings();
  }

  /** Uma nota com ataque e queda suaves (evita estalos). */
  function note(audio, master, freq, start, duration, type, peak) {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type || 'triangle';
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(peak || 1, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  // [frequência em Hz, início em s, duração em s, forma de onda]
  const SOUNDS = {
    // Alerta de foco interrompido: dois tons alternados, chamativo mas não estridente
    alert: [[880, 0, 0.16, 'square'], [1175, 0.2, 0.16, 'square'], [880, 0.4, 0.16, 'square'], [1175, 0.6, 0.22, 'square']],
    // Contagem regressiva dos últimos 5 segundos
    tick: [[1320, 0, 0.08, 'sine']],
    // Voltou ao foco a tempo
    back: [[784, 0, 0.12, 'triangle'], [1047, 0.11, 0.2, 'triangle']],
    // Sessão concluída: arpejo de comemoração (pico da experiência)
    success: [[523, 0, 0.22, 'triangle'], [659, 0.12, 0.22, 'triangle'], [784, 0.24, 0.22, 'triangle'], [1047, 0.36, 0.42, 'triangle']],
    // Sessão encerrada antes do fim: neutro
    ended: [[659, 0, 0.2, 'triangle'], [523, 0.16, 0.32, 'triangle']],
    // Não voltou a tempo: penalidade
    penalty: [[392, 0, 0.26, 'sawtooth'], [262, 0.24, 0.46, 'sawtooth']]
  };

  /**
   * Toca um som. options.force ignora as chaves de som (usado em "Testar alerta").
   * kind 'alert' | 'tick' | 'back' | 'penalty' seguem "Som do alerta";
   * 'success' | 'ended' seguem "Som ao terminar a sessão".
   */
  function play(name, options) {
    const s = settings();
    const isAlert = ['alert', 'tick', 'back', 'penalty'].indexOf(name) !== -1;
    if (!(options && options.force)) {
      if (isAlert && !s.alertSound) return false;
      if (!isAlert && !s.completionSound) return false;
    }
    const volume = Math.max(0, Math.min(100, s.volume)) / 100;
    if (volume === 0) return false;
    const audio = context();
    const notes = SOUNDS[name];
    if (!audio || !notes) return false;
    try {
      const master = audio.createGain();
      // Ondas quadradas e dente de serra soam mais alto: compensamos no ganho
      master.gain.value = 0.22 * volume;
      const filter = audio.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 3200;
      master.connect(filter);
      filter.connect(audio.destination);
      const t0 = audio.currentTime + 0.02;
      notes.forEach((n) => {
        const peak = n[3] === 'square' || n[3] === 'sawtooth' ? 0.55 : 1;
        note(audio, master, n[0], t0 + n[1], n[2], n[3], peak);
      });
      // Evento para testes automatizados e depuração
      document.dispatchEvent(new CustomEvent('godo:sound', { detail: name }));
      return true;
    } catch (err) {
      return false;
    }
  }

  /* Vibração ------------------------------------------------------------------ */

  const PATTERNS = {
    alert: [320, 140, 320, 140, 320],
    tick: [60],
    back: [40],
    penalty: [500],
    success: [80, 60, 140]
  };

  function canVibrate() {
    return typeof navigator.vibrate === 'function';
  }

  function vibrate(name, options) {
    if (!canVibrate()) return false;
    if (!(options && options.force) && !settings().vibration) return false;
    try {
      return navigator.vibrate(PATTERNS[name] || [100]);
    } catch (err) {
      return false;
    }
  }

  /* Notificação do sistema ------------------------------------------------------ */

  function notificationsSupported() {
    return 'Notification' in window;
  }

  function notificationPermission() {
    return notificationsSupported() ? Notification.permission : 'unsupported';
  }

  // No Android, notificações de página precisam de um service worker (só em https)
  function registerWorker() {
    if (!('serviceWorker' in navigator)) return;
    const secure = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    if (!secure) return;
    navigator.serviceWorker.register('sw.js').then((reg) => {
      swRegistration = reg;
    }).catch(() => { /* hospedagem sem suporte: usa new Notification */ });
  }

  /** Pede permissão (chamado pelo interruptor em Configurações). Devolve o estado final. */
  function requestNotificationPermission() {
    if (!notificationsSupported()) return Promise.resolve('unsupported');
    if (Notification.permission !== 'default') return Promise.resolve(Notification.permission);
    try {
      const result = Notification.requestPermission();
      return result && result.then ? result : Promise.resolve(Notification.permission);
    } catch (err) {
      return Promise.resolve('denied');
    }
  }

  function showSystemNotification(title, body) {
    if (!settings().systemNotification || notificationPermission() !== 'granted') return false;
    const options = {
      body: body,
      icon: 'assets/images/mascote.png',
      badge: 'assets/images/mascote.png',
      tag: 'godo-foco',
      renotify: true,
      requireInteraction: true,
      vibrate: settings().vibration ? PATTERNS.alert : undefined
    };
    try {
      if (swRegistration && swRegistration.showNotification) {
        swRegistration.showNotification(title, options);
      } else {
        const n = new Notification(title, options);
        n.onclick = () => {
          window.focus();
          n.close();
        };
      }
      return true;
    } catch (err) {
      return false;
    }
  }

  function closeSystemNotification() {
    if (swRegistration && swRegistration.getNotifications) {
      swRegistration.getNotifications({ tag: 'godo-foco' }).then((list) => list.forEach((n) => n.close())).catch(() => {});
    }
  }

  /* Alerta de foco interrompido ------------------------------------------------- */

  const REPEAT_EVERY = 5; // repete o alerta a cada 5 s; nos últimos 5 s vira contagem
  let lastSecond = null;

  /** Chamado uma vez quando a sessão é interrompida. */
  function interruptStart() {
    lastSecond = GoDo.xp.RULES.interruptGraceSeconds;
    play('alert');
    vibrate('alert');
    if (document.visibilityState === 'hidden') {
      showSystemNotification('Foco interrompido!',
        'Volte ao GoDo em ' + GoDo.xp.RULES.interruptGraceSeconds + ' s para não perder 50% do XP da sessão.');
    }
  }

  /** Chamado a cada tique enquanto a interrupção dura. */
  function interruptTick(secondsLeft) {
    if (lastSecond === null || secondsLeft === lastSecond || secondsLeft <= 0) return;
    lastSecond = secondsLeft;
    if (secondsLeft <= 5) {
      play('tick');
      vibrate('tick');
    } else if (secondsLeft % REPEAT_EVERY === 0) {
      play('alert');
      vibrate('alert');
    }
  }

  /** Pessoa voltou ao app com a contagem ainda correndo: toca de novo para chamar atenção. */
  function interruptSeen() {
    if (lastSecond !== null) play('alert');
  }

  /** outcome: 'resumed' | 'abandoned' | 'none' */
  function interruptEnd(outcome) {
    if (lastSecond === null) return;
    lastSecond = null;
    closeSystemNotification();
    if (canVibrate()) navigator.vibrate(0);
    if (outcome === 'resumed') {
      play('back');
      vibrate('back');
    } else if (outcome === 'abandoned') {
      play('penalty');
      vibrate('penalty');
    }
  }

  /** Som do fim da sessão: comemoração ao concluir, tom neutro ao encerrar antes. */
  function sessionEnd(outcome) {
    if (outcome === 'completed') {
      play('success');
      vibrate('success');
    } else if (outcome === 'ended') {
      play('ended');
    }
  }

  /** "Testar alerta" em Configurações: toca o alerta com o volume e as chaves atuais. */
  function test() {
    const s = settings();
    const sound = s.alertSound ? play('alert') : false;
    const vib = s.vibration ? vibrate('alert') : false;
    return { sound: sound, vibration: vib };
  }

  registerWorker();

  return {
    unlock: unlock,
    play: play,
    vibrate: vibrate,
    canVibrate: canVibrate,
    audioSupported: () => !!AudioCtx,
    notificationsSupported: notificationsSupported,
    notificationPermission: notificationPermission,
    requestNotificationPermission: requestNotificationPermission,
    showSystemNotification: showSystemNotification,
    interruptStart: interruptStart,
    interruptTick: interruptTick,
    interruptSeen: interruptSeen,
    interruptEnd: interruptEnd,
    sessionEnd: sessionEnd,
    test: test
  };
})();
