/*
 * Cronômetro da sessão de foco.
 * Um único intervalo para o app inteiro (nunca dois cronômetros ativos).
 * O tempo é sempre calculado a partir de timestamps, então não acumula atraso
 * e continua correto se o navegador suspender a aba (comum no iOS).
 */
window.GoDo = window.GoDo || {};

GoDo.timer = (function () {
  const TICK_MS = 250;
  const listeners = new Set();
  let intervalId = null;

  /**
   * Fotografia do estado de uma sessão em um instante.
   * - interruption: a pessoa saiu do app (conta os 15 s de tolerância; o foco fica pausado).
   * - hold: a pessoa abriu "Encerrar sessão?" e está decidindo. O cronômetro congela, então a
   *   sessão nunca é concluída sozinha enquanto a confirmação está aberta (correção do teste P2).
   */
  function snapshot(session, now) {
    const totalMs = session.durationMin * 60000;
    const graceMs = GoDo.xp.RULES.interruptGraceSeconds * 1000;
    const interruptedForMs = session.interruption ? Math.max(0, now - session.interruption.startedAt) : 0;
    const heldForMs = session.hold ? Math.max(0, now - session.hold.startedAt) : 0;
    const elapsedMs = Math.min(totalMs, Math.max(0, now - session.startedAt - session.pausedMs - interruptedForMs - heldForMs));
    const remainingMs = totalMs - elapsedMs;
    return {
      totalMs: totalMs,
      elapsedMs: elapsedMs,
      remainingMs: remainingMs,
      interrupted: !!session.interruption,
      held: !!session.hold,
      interruptRemainingMs: Math.max(0, graceMs - interruptedForMs),
      graceMs: graceMs,
      completed: !session.interruption && !session.hold && remainingMs <= 0,
      abandoned: !!session.interruption && interruptedForMs >= graceMs
    };
  }

  function tick() {
    const now = Date.now();
    listeners.forEach((fn) => fn(now));
  }

  function start() {
    if (intervalId === null) intervalId = window.setInterval(tick, TICK_MS);
  }

  function stop() {
    if (intervalId !== null) {
      window.clearInterval(intervalId);
      intervalId = null;
    }
  }

  /** Registra um ouvinte do tique; devolve a função que cancela o registro. */
  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  return {
    snapshot: snapshot,
    start: start,
    stop: stop,
    subscribe: subscribe,
    tickNow: tick
  };
})();
