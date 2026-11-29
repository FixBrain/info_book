(() => {
  'use strict';

  for (const form of document.querySelectorAll('[data-division-practice]')) {
    const { base: baseLabel, dividend, divisor } = form.dataset;
    const base = Number(baseLabel);
    const amount = Number.parseInt(dividend, base);
    const groupSize = Number.parseInt(divisor, base);
    const fields = [
      { input: form.elements.namedItem('quotient'), answer: Math.floor(amount / groupSize) },
      { input: form.elements.namedItem('remainder'), answer: amount % groupSize },
    ];
    const feedback = form.querySelector('[role="status"]');

    form.addEventListener('submit', event => {
      event.preventDefault();
      let valid = true;
      let correct = 0;

      for (const { input, answer } of fields) {
        const value = input.value.trim();
        const allowed = /^[0-9]+$/.test(value) && [...value].every(digit => Number(digit) < base);
        const matches = allowed && Number.parseInt(value, base) === answer;
        input.setAttribute('aria-invalid', String(!matches));
        valid = valid && allowed;
        correct += Number(matches);
      }

      const complete = correct === fields.length;
      feedback.classList.toggle('result', complete);
      feedback.classList.toggle('division-error', !complete);
      if (!valid) {
        feedback.textContent = `Заполни оба поля. В основании ${base} используются цифры от 0 до ${base - 1}.`;
      } else if (complete) {
        feedback.textContent = 'Верно!';
      } else if (correct === 1) {
        const wrong = fields.find(({ input }) => input.getAttribute('aria-invalid') === 'true');
        feedback.textContent = wrong.input.name === 'quotient'
          ? 'Остаток верный. Проверь цифры частного.'
          : 'Частное верное. Проверь остаток.';
      } else {
        feedback.textContent = 'Проверь цифры частного и остаток.';
      }
    });

    form.addEventListener('input', event => {
      event.target.removeAttribute('aria-invalid');
      feedback.textContent = '';
    });

    form.hidden = false;
  }
})();
