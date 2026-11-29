/*
 * Compartilhar sessão no feed (folha que sobe do rodapé).
 * Aberta pela tela de conclusão ou pelo convite no feed. Publica o resultado da
 * última sessão com o texto opcional escrito pela pessoa.
 */
window.GoDo = window.GoDo || {};
GoDo.screens = GoDo.screens || {};

GoDo.screens.share = {
  open(options) {
    const ui = GoDo.ui;
    const state = GoDo.state;
    if (!state.canShareLastResult()) return null;
    const result = state.lastResult();
    const maxLength = GoDo.data.maxPostLength;
    const minutes = result.outcome === 'completed' ? result.durationMin : Math.floor(result.elapsedMs / 60000);

    let dialog = null;
    const cancel = () => {
      if (dialog) dialog.close();
      dialog = null;
    };

    dialog = ui.openDialog({
      sheet: true,
      labelledBy: 'share-title',
      describedBy: 'share-desc',
      initialFocus: '#share-text',
      onEscape: cancel,
      onBackdrop: cancel,
      html:
        '<div class="sheet__header"><h2 class="modal__title" id="share-title">Compartilhar no feed</h2>' +
          '<button type="button" class="icon-button icon-button--soft" data-action="close" aria-label="Fechar">' +
          ui.icon('close', 'icon--sm') + '</button></div>' +
        '<p class="modal__text" id="share-desc">Seus amigos vão ver a sessão no feed e poderão curtir.</p>' +
        '<div class="share-preview">' +
          '<div class="share-preview__info"><span class="share-preview__activity">' + ui.esc(result.activityLabel) + '</span>' +
          '<span class="share-preview__duration">' + ui.formatDuration(minutes) + ' de foco</span></div>' +
          '<span class="post__xp">+' + ui.formatNumber(result.credited) + ' XP</span>' +
        '</div>' +
        '<form class="form stack--gap-3" novalidate>' +
          '<div class="field">' +
            '<label class="field__label" for="share-text">O que você quer contar? <span class="form-note">(opcional)</span></label>' +
            '<textarea class="field__input" id="share-text" name="text" rows="4" maxlength="' + maxLength + '" ' +
              'placeholder="Ex.: Terminei a revisão para a prova!" aria-describedby="share-count"></textarea>' +
            '<p class="field__counter" id="share-count">0/' + maxLength + '</p>' +
          '</div>' +
          '<div class="modal__actions"><button type="submit" class="btn btn--primary">' +
            ui.icon('share', 'icon--sm') + 'Publicar</button></div>' +
        '</form>'
    });

    const form = dialog.el.querySelector('form');
    const textarea = form.elements.text;
    const counter = dialog.el.querySelector('#share-count');
    dialog.el.querySelector('[data-action="close"]').addEventListener('click', cancel);
    textarea.addEventListener('input', () => {
      counter.textContent = textarea.value.length + '/' + maxLength;
    });

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const post = state.shareLastResult(textarea.value);
      dialog.close({ restoreFocus: false });
      dialog = null;
      if (!post) {
        ui.toast('Esta sessão já foi compartilhada.');
        return;
      }
      ui.toast('Sessão publicada no feed!', { icon: 'check' });
      if (options && options.onShared) options.onShared(post);
    });

    return { close: cancel };
  }
};
