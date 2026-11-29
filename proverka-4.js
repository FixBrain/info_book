'use strict';

const assessmentConfig = {
  id: 'properties-v1',
  title: 'Проверочная работа 4. Свойства чисел',
  max: 20,
  makeTasks: makePropertiesTasks,
};

function makePropertiesTasks(random) {
  const pick = (min, max) => min + Math.floor(random() * (max - min + 1));
  const choose = (items) => items[pick(0, items.length - 1)];
  const remainder = (value, divisor) => ((value % divisor) + divisor) % divisor;
  const digits = (base, length) => Array.from({ length }, (_, index) => pick(index === 0 ? 1 : 0, base - 1));
  const subscripts = '₀₁₂₃₄₅₆₇₈₉';
  const inBase = (record, base) => `${record}<sub>${base}</sub>`;
  const numberPart = (label, value, normalization = 'integer') => ({
    kind: 'text', label, expected: String(value), normalization, points: 1,
  });
  const options = [
    { value: 'even', label: 'Чётное' },
    { value: 'odd', label: 'Нечётное' },
  ];
  const tasks = [];

  function shuffle(items) {
    for (let i = items.length - 1; i > 0; i--) {
      const j = pick(0, i);
      [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
  }

  function sumDigits(values) {
    return values.reduce((sum, digit) => sum + digit, 0);
  }

  function alternatingSum(values) {
    return values.reduceRight((sum, digit, index) => {
      const sign = (values.length - 1 - index) % 2 === 0 ? 1 : -1;
      return sum + sign * digit;
    }, 0);
  }

  {
    const base = pick(3, 9);
    const length = pick(3, 5);
    const minimum = '1' + '0'.repeat(length - 1);
    const maximum = String(base - 1).repeat(length);
    tasks.push({
      title: 'Границы по длине записи',
      prompt: `Найдите наименьшее и наибольшее числа, у которых ровно ${length} цифр в основании ${base}. Запишите обе границы в том же основании без ведущих нулей.`,
      parts: [
        numberPart('Наименьшее число', minimum, 'record'),
        numberPart('Наибольшее число', maximum, 'record'),
      ],
      explanation: `Для нижней границы берём самую маленькую ненулевую старшую цифру 1 и дописываем нули. Получаем ${inBase(minimum, base)}. Для верхней границы все позиции заполняем максимальной цифрой ${base - 1}. Получаем ${inBase(maximum, base)}.`,
    });
  }

  {
    const left = pick(-12, 18);
    const right = left + pick(4, 17);
    const includeLeft = pick(0, 1);
    const includeRight = pick(0, 1);
    const first = left + (1 - includeLeft);
    const last = right - (1 - includeRight);
    const count = last - first + 1;
    tasks.push({
      title: 'Количество целых чисел',
      prompt: 'Сколько целых чисел удовлетворяют указанным неравенствам?',
      context: `${left} ${includeLeft ? '≤' : '&lt;'} <i>x</i> ${includeRight ? '≤' : '&lt;'} ${right}`,
      parts: [numberPart('Количество целых чисел', count)],
      explanation: `Крайние подходящие целые числа — ${first} и ${last}. Считаем оба конца этого промежутка и получаем ${last} − (${first}) + 1 = ${count}.`,
    });
  }

  {
    const bases = [...shuffle([2, 4, 6, 8, 10]).slice(0, 3), ...shuffle([3, 5, 7, 9])];
    const rows = shuffle(bases.map((base, index) => {
      const values = digits(base, pick(3, 5));
      if (index === 3 || index === 4) {
        const penultimateParity = 1 - sumDigits(values.slice(0, -2)) % 2;
        values[values.length - 2] = penultimateParity + 2 * pick(0, Math.floor((base - 1 - penultimateParity) / 2));
      }
      const prefixSum = sumDigits(values.slice(0, -1));
      const parity = index % 2;
      const finalParity = remainder(parity - prefixSum * (base % 2), 2);
      values[values.length - 1] = finalParity + 2 * pick(0, Math.floor((base - 1 - finalParity) / 2));
      const record = values.join('');
      const displayedBase = [...String(base)].map((digit) => subscripts[digit]).join('');
      const expected = options[parity].value;
      return {
        kind: 'radio', label: record + displayedBase, options, expected, points: 1,
        calculation: base % 2 === 0
          ? `${inBase(record, base)}. Последняя цифра ${values.at(-1)}, значит, число ${options[parity].label.toLowerCase()}.`
          : `${inBase(record, base)}. Сумма цифр ${sumDigits(values)}, значит, число ${options[parity].label.toLowerCase()}.`,
      };
    }));
    tasks.push({
      title: 'Чётные и нечётные числа',
      className: 'parity-grid',
      prompt: 'Отметьте в каждой строке, чётное число или нечётное.',
      context: '<div class="parity-columns" aria-hidden="true"><span>Чётное</span><span>Число</span><span>Нечётное</span></div>',
      parts: rows,
      explanation: '<p>При чётном основании используем последнюю цифру. При нечётном основании проверяем сумму цифр.</p><ul>' +
        rows.map((row) => `<li>${row.calculation}</li>`).join('') + '</ul>',
    });
  }

  {
    const base = pick(3, 9);
    const width = pick(2, 4);
    const capacity = base ** width;
    const record = String(base - 1).repeat(width);
    const blank = '0'.repeat(width);
    tasks.push({
      title: 'Счётчик с фиксированной разрядностью',
      prompt: `У счётчика ${width} позиции в основании ${base}. Сейчас на нём ${record}. Сколько различных показаний у счётчика? Как он будет выглядеть после шага вперёд? Запишите показание со всеми ведущими нулями.`,
      parts: [
        numberPart('Количество показаний', capacity),
        numberPart('Показание после шага вперёд', blank, 'record'),
      ],
      explanation: `У каждой позиции ${base} вариантов, поэтому всего ${width} позиций дают ${base}<sup>${width}</sup> = ${capacity} показаний. После шага запись числа становится ${'1' + blank}. Старшая единица выходит за пределы счётчика, поэтому видно ${blank}.`,
    });
  }

  {
    const values = digits(10, pick(4, 6));
    const sum = sumDigits(values);
    const alternate = alternatingSum(values);
    const left = remainder(sum, 9);
    const right = remainder(alternate, 11);
    tasks.push({
      title: 'Десятичная запись и делимость',
      prompt: 'Найдите остатки от деления десятичного числа на 9 и на 11 по его цифрам. Если число делится нацело, запишите 0.',
      context: `<b>${values.join('')}</b>`,
      parts: [
        numberPart('Остаток от деления на 9', left),
        numberPart('Остаток от деления на 11', right),
      ],
      explanation: `Степени 10 дают остаток 1 по модулю 9. Сумма цифр равна ${sum}, значит, остаток равен ${left}. По модулю 11 веса можно заменить на 1, −1, 1 и так далее справа налево. Сумма с чередованием знаков равна ${alternate}, а её остаток равен ${right}.`,
    });
  }

  {
    const base = pick(4, 9);
    const values = digits(base, pick(4, 6));
    const sum = sumDigits(values);
    const alternate = alternatingSum(values);
    const left = remainder(sum, base - 1);
    const right = remainder(alternate, base + 1);
    tasks.push({
      title: 'Основание на единицу больше или меньше делителя',
      prompt: `Найдите остатки от деления данного числа на ${base - 1} и на ${base + 1}. Делители и ответы записывайте в десятичной системе.`,
      context: inBase(values.join(''), base),
      parts: [
        numberPart(`Остаток от деления на ${base - 1}`, left),
        numberPart(`Остаток от деления на ${base + 1}`, right),
      ],
      explanation: `Основание ${base} даёт остаток 1 при делении на ${base - 1}. Сумма цифр ${sum} даёт остаток ${left}. При делении на ${base + 1} основание сравнимо с −1. Чередуем знаки, начиная с плюса у правой цифры. Из суммы ${alternate} получаем остаток ${right}.`,
    });
  }

  {
    const [base, divisor, positions] = choose([[4, 8, 2], [6, 9, 2], [8, 16, 2], [9, 27, 2], [10, 8, 3]]);
    const values = digits(base, pick(5, 6));
    const tail = values.slice(-positions);
    const tailValue = tail.reduce((sum, digit) => sum * base + digit, 0);
    const result = remainder(tailValue, divisor);
    tasks.push({
      title: 'Делитель степени основания',
      prompt: `Сколько младших цифр достаточно проверить, чтобы найти остаток от деления на ${divisor} у любого числа в основании ${base}? Укажите наименьшее число цифр и найдите остаток для данной записи. Делитель дан в десятичной системе. Остаток запишите в ней же.`,
      context: inBase(values.join(''), base),
      parts: [
        numberPart('Сколько младших цифр достаточно', positions),
        numberPart(`Остаток от деления на ${divisor}`, result),
      ],
      explanation: `Степень ${base}<sup>${positions - 1}</sup> ещё не кратна ${divisor}, а ${base}<sup>${positions}</sup> уже кратна. Все старшие вклады исчезают из остатка. Значение младшего блока ${inBase(tail.join(''), base)} равно ${tailValue}, остаток — ${result}.`,
    });
  }

  {
    const [base, divisor] = choose([[4, 7], [3, 5], [3, 7], [5, 8], [2, 7], [4, 5]]);
    const cycle = [1];
    for (let value = base % divisor; value !== 1; value = value * base % divisor) cycle.push(value);
    const power = pick(24, 95);
    const length = cycle.length;
    const index = power % length;
    tasks.push({
      title: 'Период остатков степеней',
      prompt: `Рассмотрите остатки степеней числа ${base} при делении на ${divisor}, начиная со степени с показателем 0. Найдите длину наименьшего периода и воспользуйтесь им для вычисления остатка указанной степени.`,
      context: `${base}<sup>${power}</sup>`,
      parts: [
        numberPart('Длина наименьшего периода', length),
        numberPart(`Остаток от деления на ${divisor}`, cycle[index]),
      ],
      explanation: `Каждый новый остаток получаем умножением предыдущего на ${base} по модулю ${divisor}. Получаем ${cycle.join(', ')}. Затем впервые возвращаемся к 1, поэтому период имеет длину ${length}. Показатель ${power} даёт остаток ${index} при делении на ${length}. Берём остаток степени ${base}<sup>${index}</sup> и получаем ${cycle[index]}.`,
    });
  }

  return tasks;
}
