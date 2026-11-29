/*
 * Tela 11 — Sessão concluída
 * Mostra o resultado já creditado (state.lastResult); abrir esta tela de novo
 * não credita XP outra vez. Daqui a pessoa pode compartilhar a sessão no feed.
 */
window.GoDo = window.GoDo || {};
GoDo.screens = GoDo.screens || {};

GoDo.screens.result = {
  id: 'result',
  title: () => {
    const result = GoDo.state.lastResult();
    return result && result.outcome === 'completed' ? 'Sessão concluída' : 'Sessão encerrada';
  },
  theme: 'cream',
  tab: null,
  auth: true,

  redirect() {
    return GoDo.state.lastResult() ? null : '/feed';
  },

  render(section) {
    const ui = GoDo.ui;
    const state = GoDo.state;
    const result = state.lastResult();
    const level = GoDo.xp.levelInfo(result.xpAfter);
    const completed = result.outcome === 'completed';
    const passed = result.passed || [];

    const focusText = completed ? result.durationMin + ' min de foco' : ui.formatMinutes(result.elapsedMs) + ' de foco';
    const detailText = completed
      ? 'inclui +' + ui.formatNumber(result.bonus) + ' XP de bônus'
      : result.outcome === 'ended'
        ? 'sem bônus de conclusão'
        : result.penalty > 0 ? '−' + ui.formatNumber(result.penalty) + ' XP de penalidade' : 'sem XP acumulado';
    // Explica o resultado sempre que não foi uma conclusão (consistência com a confirmação)
    let note = '';
    if (result.outcome === 'abandoned') {
      note = '<p class="result__note">Você não voltou ao foco em ' + GoDo.xp.RULES.interruptGraceSeconds +
        ' segundos' + (result.penalty > 0 ? ', então perdeu 50% do XP desta sessão.' : ' e a sessão foi encerrada.') + '</p>';
    } else if (result.outcome === 'ended') {
      note = '<p class="result__note">' + (result.credited > 0
        ? 'Você encerrou antes do fim e recebeu o XP do tempo focado, sem o bônus de conclusão.'
        : 'A sessão foi encerrada antes de completar um minuto de foco, então não rendeu XP.') + '</p>';
    }
    const title = completed ? 'Sessão concluída!' : 'Sessão encerrada';
    const mascot = result.outcome === 'abandoned'
      ? '<img src="assets/images/lampada-godo.png" width="271" height="325" alt="">'
      : '<img src="assets/images/mascote.png" width="624" height="647" alt="">';

    // Compartilhar no feed (não vale para sessão abandonada)
    let share = '';
    if (state.canShareLastResult()) {
      share = '<section class="card result-share" aria-label="Compartilhar">' +
        '<p class="result-share__text">Conte para seus amigos como foi.</p>' +
        '<button type="button" class="btn btn--soft" data-action="share">' + ui.icon('share', 'icon--sm') + 'Compartilhar</button></section>';
    } else if (result.sharedPostId) {
      share = '<section class="card result-share" aria-label="Compartilhar">' +
        '<p class="result-share__text result-share__done">' + ui.icon('check', 'icon--sm') + 'Compartilhado no feed</p>' +
        '<a class="btn btn--soft" href="#/feed">Ver no feed</a></section>';
    }

    // Ranking resumido: 3 primeiros; se você estiver abaixo, os 2 primeiros + a sua posição
    const ranking = state.ranking();
    const me = ranking.find((row) => row.isMe);
    const rows = me && me.position > 3 ? ranking.slice(0, 2).concat([me]) : ranking.slice(0, 3);
    const passedBadge = passed.length
      ? '<span class="badge">' + ui.icon('trophy', 'icon--xs') + 'Você passou ' + ui.esc(passed.join(' e ')) + '!</span>'
      : '';
    const finalXp = '+' + ui.formatNumber(result.credited) + ' XP';

    section.innerHTML =
      '<div class="screen__body result">' +
        '<div class="result__mascot">' + mascot + '</div>' +
        '<h1 class="result__title">' + title + '</h1>' +
        note +
        '<section class="card card--hero xp-card result__card" aria-label="XP da sessão">' +
          '<p class="result__xp"><span aria-hidden="true" data-count>' + finalXp + '</span>' +
            '<span class="visually-hidden">' + finalXp + '</span></p>' +
          '<p class="result__summary">' + focusText + ' · ' + detailText + '</p>' +
          '<div class="progress-label">' +
            '<span class="progress-label__main">Nível ' + level.level + (result.leveledUp ? ' · subiu de nível!' : '') + '</span>' +
            '<span class="progress-label__aside">faltam ' + ui.formatNumber(level.remaining) + ' XP para o ' + level.nextLevel + '</span>' +
          '</div>' +
          ui.progress(level.progress, { onDark: true, label: 'Progresso até o nível ' + level.nextLevel }) +
        '</section>' +
        share +
        '<section class="card" aria-labelledby="result-ranking-title">' +
          '<div class="card__header"><h2 class="card__title" id="result-ranking-title">' + ui.icon('trophy', 'icon--sm') +
            'Ranking atualizado</h2>' + passedBadge + '</div>' +
          ui.rankingList(rows) +
        '</section>' +
      '</div>' +
      '<div class="screen__actions">' +
        '<a class="btn btn--primary" href="#/nova-sessao">' + ui.icon('play', 'icon--sm') + 'Nova sessão</a>' +
        '<a class="btn btn--outline" href="#/feed">Voltar ao início</a>' +
      '</div>';

    const shareButton = section.querySelector('[data-action="share"]');
    if (shareButton) {
      shareButton.addEventListener('click', () => {
        GoDo.screens.share.open({
          onShared(post) {
            GoDo.screens.feed.highlightPostId = post.id;
            GoDo.router.navigate('/feed');
          }
        });
      });
    }

    // Comemoração: o XP sobe contando e, ao concluir ou subir de nível, cai confete
    const stopCount = ui.countUp(section.querySelector('[data-count]'), result.credited, {
      format: (n) => '+' + ui.formatNumber(n) + ' XP'
    });
    const stopConfetti = completed || result.leveledUp ? ui.confetti() : () => {};

    return () => {
      stopCount();
      stopConfetti();
    };
  }
};
