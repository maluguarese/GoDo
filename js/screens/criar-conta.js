/* Tela 4 — Criar conta */
window.GoDo = window.GoDo || {};
GoDo.screens = GoDo.screens || {};

GoDo.screens.signup = {
  id: 'signup',
  title: 'Criar conta',
  theme: 'cream',
  tab: null,
  auth: false,

  render(section) {
    const ui = GoDo.ui;
    const V = GoDo.validation;
    const required = '<span class="field__required" aria-hidden="true">*</span>';

    section.innerHTML =
      '<div class="screen__body screen__body--grow">' +
        '<h1 class="page-title signup__title">Criar conta</h1>' +
        '<form class="form form--signup" novalidate>' +
          '<button type="button" class="photo-picker" data-action="pick-photo">' +
            '<span class="photo-picker__circle" data-photo-preview>' + ui.icon('camera') + '</span>' +
            '<span data-photo-label>Adicionar foto</span>' +
          '</button>' +
          '<input class="visually-hidden" type="file" name="photo" accept="image/*" tabindex="-1" aria-hidden="true">' +
          '<div class="field">' +
            '<label class="field__label" for="signup-nickname">Apelido' + required + '</label>' +
            '<input class="field__input" id="signup-nickname" name="nickname" type="text" autocomplete="nickname" ' +
              'autocapitalize="none" spellcheck="false" maxlength="20" placeholder="joaofoco" ' +
              'aria-describedby="signup-nickname-error" required>' +
            '<p class="field__error" id="signup-nickname-error" hidden></p>' +
          '</div>' +
          '<div class="field">' +
            '<label class="field__label" for="signup-email">E-mail' + required + '</label>' +
            '<input class="field__input" id="signup-email" name="email" type="email" inputmode="email" ' +
              'autocomplete="email" autocapitalize="none" spellcheck="false" placeholder="voce@email.com" ' +
              'aria-describedby="signup-email-error" required>' +
            '<p class="field__error" id="signup-email-error" hidden></p>' +
          '</div>' +
          '<div class="field">' +
            '<label class="field__label" for="signup-password">Senha' + required + '</label>' +
            '<input class="field__input" id="signup-password" name="password" type="password" ' +
              'autocomplete="new-password" aria-describedby="signup-password-hint signup-password-error" required>' +
            '<p class="field__hint" id="signup-password-hint">Use pelo menos 8 caracteres.</p>' +
            '<p class="field__error" id="signup-password-error" hidden></p>' +
          '</div>' +
          '<p class="form-note">* Campos obrigatórios</p>' +
          '<div class="form__actions">' +
            '<button type="submit" class="btn btn--primary">Criar conta</button>' +
            '<p class="auth__switch">Já tem conta? <a class="text-link" href="#/entrar">Entrar</a></p>' +
          '</div>' +
        '</form>' +
      '</div>';

    const form = section.querySelector('form');
    const submit = form.querySelector('[type="submit"]');
    const photoInput = form.elements.photo;
    const preview = form.querySelector('[data-photo-preview]');
    const photoLabel = form.querySelector('[data-photo-label]');
    const rules = { nickname: V.rules.nickname, email: V.rules.email, password: V.rules.newPassword };
    let photo = null;
    V.bindFieldStates(form, rules);

    // Foto opcional: fica só neste navegador, reduzida para 160 × 160 px
    form.querySelector('[data-action="pick-photo"]').addEventListener('click', () => photoInput.click());
    photoInput.addEventListener('change', async () => {
      const file = photoInput.files && photoInput.files[0];
      if (!file) return;
      if (!/^image\//.test(file.type)) {
        ui.toast('Escolha um arquivo de imagem (JPG, PNG ou HEIC).');
        return;
      }
      try {
        photo = await ui.resizeImage(file, 160);
        preview.innerHTML = '<img src="' + photo + '" alt="">';
        photoLabel.textContent = 'Trocar foto';
      } catch (err) {
        ui.toast('Não foi possível usar essa imagem. Tente outra.');
      }
    });

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!V.validate(form, rules)) return;
      submit.disabled = true;
      submit.setAttribute('aria-busy', 'true');
      try {
        const result = await GoDo.state.register({
          nickname: form.elements.nickname.value,
          email: form.elements.email.value,
          password: form.elements.password.value,
          photo: photo
        });
        if (!result.ok) {
          const input = form.elements[result.field];
          V.setFieldError(input, result.message);
          input.dataset.submitError = '1';
          input.classList.remove('is-valid');
          input.focus();
          return;
        }
        ui.toast('Conta criada! Boas-vindas, ' + form.elements.nickname.value.trim() + '!', { icon: 'check' });
        GoDo.router.navigate('/feed');
      } catch (err) {
        console.error(err);
        ui.toast('Não foi possível criar a conta agora. Tente novamente.');
      } finally {
        submit.disabled = false;
        submit.removeAttribute('aria-busy');
      }
    });
  }
};
