/*
 * Validação de formulários no front-end.
 * Mensagens aparecem logo abaixo do campo e explicam como corrigir.
 */
window.GoDo = window.GoDo || {};

GoDo.validation = (function () {
  const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const MIN_PASSWORD = 8;

  const rules = {
    email(value) {
      const v = value.trim();
      if (!v) return 'Informe seu e-mail.';
      if (!EMAIL_PATTERN.test(v)) return 'Digite um e-mail válido, como voce@email.com.';
      return '';
    },
    loginPassword(value) {
      return value ? '' : 'Informe sua senha.';
    },
    newPassword(value) {
      if (!value) return 'Crie uma senha com pelo menos ' + MIN_PASSWORD + ' caracteres.';
      if (value.length < MIN_PASSWORD) {
        const missing = MIN_PASSWORD - value.length;
        return 'A senha precisa de pelo menos ' + MIN_PASSWORD + ' caracteres (falta' + (missing > 1 ? 'm ' : ' ') + missing + ').';
      }
      return '';
    },
    nickname(value) {
      const v = value.trim();
      if (!v) return 'Informe um apelido.';
      if (v.length < 2 || v.length > 20) return 'Use de 2 a 20 caracteres no apelido.';
      return '';
    }
  };

  function setFieldError(input, message) {
    const field = input.closest('.field');
    const error = field && field.querySelector('.field__error');
    if (message) {
      input.setAttribute('aria-invalid', 'true');
      if (error) {
        error.textContent = message;
        error.hidden = false;
      }
    } else {
      input.removeAttribute('aria-invalid');
      if (error) {
        error.textContent = '';
        error.hidden = true;
      }
    }
  }

  /**
   * Valida os campos indicados em `map` ({ nomeDoCampo: regra }).
   * Foca o primeiro campo inválido e devolve true quando tudo está correto.
   */
  function validate(form, map) {
    let firstInvalid = null;
    Object.keys(map).forEach((name) => {
      const input = form.elements[name];
      const message = map[name](input.value);
      setFieldError(input, message);
      if (message && !firstInvalid) firstInvalid = input;
    });
    if (firstInvalid) firstInvalid.focus();
    return !firstInvalid;
  }

  function markValid(input, valid) {
    input.classList.toggle('is-valid', !!valid);
  }

  /**
   * Validação durante a digitação (recomendação 4 do relatório, P3):
   * - ao sair de um campo preenchido, o erro aparece na hora (sem esperar o toque em Entrar);
   * - depois disso, o campo é revalidado a cada tecla e ganha um ✓ quando fica correto.
   */
  function bindFieldStates(form, map) {
    const touched = new Set();

    form.addEventListener('input', (event) => {
      const input = event.target;
      if (!input.classList || !input.classList.contains('field__input')) return;
      input.classList.toggle('is-filled', input.value !== '');
      delete input.dataset.submitError;
      const rule = map[input.name];
      if (!rule) return;
      if (touched.has(input.name) || input.getAttribute('aria-invalid') === 'true') {
        const message = rule(input.value);
        setFieldError(input, message);
        markValid(input, !message && input.value !== '' && input.type !== 'password');
      }
    });

    // A validação ao sair do campo espera o toque terminar: se a mensagem de erro aparecer
    // (ou sumir) no meio do toque, o layout se mexe e o botão tocado perde o clique.
    form.addEventListener('focusout', (event) => {
      const input = event.target;
      const rule = input && map[input.name];
      if (!rule || input.value === '') return;
      window.setTimeout(() => {
        if (!document.contains(input) || input.value === '') return;
        touched.add(input.name);
        const message = rule(input.value);
        // Mantém erros vindos do envio (ex.: "conta não encontrada") até a pessoa editar o campo
        if (!message && input.dataset.submitError) return;
        setFieldError(input, message);
        markValid(input, !message && input.type !== 'password');
      }, 220);
    });
  }

  return {
    rules: rules,
    validate: validate,
    setFieldError: setFieldError,
    bindFieldStates: bindFieldStates
  };
})();
