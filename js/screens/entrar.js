/* Tela 3 — Entrar */
window.GoDo = window.GoDo || {};
GoDo.screens = GoDo.screens || {};

GoDo.screens.login = {
  id: 'login',
  title: 'Entrar',
  theme: 'cream',
  tab: null,
  auth: false,

  render(section) {
    const ui = GoDo.ui;
    const V = GoDo.validation;

    section.innerHTML =
      '<div class="screen__body auth">' +
        '<header class="auth__header">' +
          '<img class="auth__logo" src="assets/images/logo-godo.png" alt="GoDo" width="1378" height="432">' +
          '<h1 class="auth__title">entrar</h1>' +
        '</header>' +
        '<form class="form form--login" novalidate>' +
          '<div class="field">' +
            '<label class="field__label" for="login-email">E-mail</label>' +
            '<input class="field__input" id="login-email" name="email" type="email" inputmode="email" ' +
              'autocomplete="email" autocapitalize="none" spellcheck="false" placeholder="voce@email.com" ' +
              'aria-describedby="login-email-error" required>' +
            '<p class="field__error" id="login-email-error" hidden></p>' +
          '</div>' +
          '<div class="field">' +
            '<label class="field__label" for="login-password">Senha</label>' +
            '<input class="field__input" id="login-password" name="password" type="password" ' +
              'autocomplete="current-password" aria-describedby="login-password-error" required>' +
            '<p class="field__error" id="login-password-error" hidden></p>' +
          '</div>' +
          '<div class="form__actions">' +
            '<button type="submit" class="btn btn--primary">Entrar</button>' +
            '<p class="divider-text"><span>ou</span></p>' +
            // Recomendação 3 do relatório: conta de demonstração em destaque (P4 e P5 não a encontraram)
            '<div class="demo-card">' +
              '<p class="demo-card__title">' + ui.icon('sparkles', 'icon--sm') + 'Vai testar o GoDo?</p>' +
              '<p class="demo-card__text">Entre como João, que já tem amigos, ranking e histórico.</p>' +
              '<button type="button" class="btn btn--soft btn--block" data-action="demo-login">Entrar com conta de demonstração</button>' +
            '</div>' +
            '<p class="auth__switch">Ainda não tem conta? <a class="text-link" href="#/criar-conta">Criar conta</a></p>' +
          '</div>' +
        '</form>' +
      '</div>';

    const form = section.querySelector('form');
    const submit = form.querySelector('[type="submit"]');
    const rules = { email: V.rules.email, password: V.rules.loginPassword };
    V.bindFieldStates(form, rules);

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!V.validate(form, rules)) return;
      submit.disabled = true;
      submit.setAttribute('aria-busy', 'true');
      try {
        const result = await GoDo.state.login(form.elements.email.value, form.elements.password.value);
        if (!result.ok) {
          const input = form.elements[result.field];
          V.setFieldError(input, result.message);
          input.dataset.submitError = '1';
          input.classList.remove('is-valid');
          input.focus();
          return;
        }
        GoDo.router.navigate('/feed');
      } catch (err) {
        console.error(err);
        ui.toast('Não foi possível entrar agora. Tente novamente.');
      } finally {
        submit.disabled = false;
        submit.removeAttribute('aria-busy');
      }
    });

    // Um toque e já entra: preenche os campos (para quem estiver assistindo) e segue para o feed
    form.querySelector('[data-action="demo-login"]').addEventListener('click', (event) => {
      const button = event.currentTarget;
      const demo = GoDo.data.demoAccount;
      [['email', demo.email], ['password', demo.password]].forEach((pair) => {
        const input = form.elements[pair[0]];
        input.value = pair[1];
        input.classList.add('is-filled');
        V.setFieldError(input, '');
      });
      button.disabled = true;
      button.setAttribute('aria-busy', 'true');
      window.setTimeout(() => {
        GoDo.state.loginDemo();
        GoDo.router.navigate('/feed');
        ui.toast('Você entrou como ' + GoDo.state.currentUser().nickname + ', a conta de demonstração.', { icon: 'sparkles' });
      }, 350);
    });
  }
};
