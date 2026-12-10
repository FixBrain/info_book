function makeFinalBookTasks(random) {
  const alphabet = '0123456789ABCDEF';
  const pick = (min, max) => min + Math.floor(random() * (max - min + 1));
  const choose = (items) => items[pick(0, items.length - 1)];
  const format = (value, base) => value.toString(base).toUpperCase();
  const indexed = (record, base) => '<b>' + record + '<sub>' + base + '</sub></b>';
  const onPage = (...paragraphs) => paragraphs.map((paragraph) => '<p>' + paragraph + '</p>').join('');
  const text = (label, answer, normalization = 'integer') => ({
    label, kind: 'text', expected: String(answer), normalization, points: 1,
  });
  const decimalAnswer = (value) => text('Ответ в десятичной системе', value);
  const values = (record) => Array.from(record, (digit) => alphabet.indexOf(digit));
  const positives = (length, base) => format(pick(base ** (length - 1), base ** length - 1), base);

  function shuffle(items) {
    for (let i = items.length - 1; i > 0; i -= 1) {
      const j = pick(0, i);
      [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
  }

  function expanded(record, base) {
    return values(record).map((digit, index, digits) => {
      const position = digits.length - 1 - index;
      if (position === 0) return String(digit);
      return digit + ' · ' + base + (position === 1 ? '' : '<sup>' + position + '</sup>');
    }).join(' + ');
  }

  function numberWithLetter(base, maximum) {
    const candidates = [];
    for (let value = 100; value <= maximum; value += 1) {
      if (/[A-F]/.test(format(value, base))) candidates.push(value);
    }
    return choose(candidates);
  }

  function convertToDecimal(base, value, showLetterValues = false) {
    const record = format(value, base);
    const letterValues = [...new Set(record.replace(/[0-9]/g, ''))].map((letter) =>
      letter + ' обозначает ' + alphabet.indexOf(letter));
    const explanation = [indexed(record, base) + ' = ' + expanded(record, base) + ' = ' + value + '.'];
    if (showLetterValues) explanation.unshift(letterValues.join(', ') + '.');
    return {
      title: 'Перевод в десятичную систему',
      prompt: 'Переведите число в десятичную систему счисления.',
      context: onPage(indexed(record, base)),
      parts: [decimalAnswer(value)],
      explanation: onPage(...explanation),
    };
  }

  function convertFromDecimal(base, value) {
    const record = format(value, base);
    const divisions = [];
    for (let dividend = value; dividend > 0; dividend = Math.floor(dividend / base)) {
      divisions.push(dividend + ' = ' + Math.floor(dividend / base) + ' · ' + base + ' + ' + dividend % base);
    }
    const letters = [...new Set(record.replace(/[0-9]/g, ''))];
    const notation = letters.map((letter) => 'остаток ' + alphabet.indexOf(letter) + ' записываем как ' + letter).join(', ');
    return {
      title: 'Перевод из десятичной системы',
      prompt: 'Переведите десятичное число ' + value + ' в систему счисления с основанием ' + base + '.',
      parts: [text('Запись в основании ' + base, record, 'record')],
      explanation: onPage(
        'Последовательно делим на ' + base + ' и записываем остатки.<br>' + divisions.join('<br>'),
        (notation ? 'В основании ' + base + ' ' + notation + '. ' : '') +
          'Читаем остатки снизу вверх и получаем ' + indexed(record, base) + '.',
      ),
    };
  }

  const tasks = [];
  {
    const lowBase = pick(4, 9);
    const highBase = pick(11, 15);
    const otherBases = Array.from({ length: 12 }, (_, i) => i + 4)
      .filter((base) => base !== lowBase && base !== highBase);
    const bases = [lowBase, highBase, choose(otherBases)];
    const candidates = shuffle(bases.flatMap((base, group) => {
      const length = pick(3, 5);
      const record = positives(length, base);
      const offset = group === 1 ? length - 1 : pick(0, length - 2);
      const invalid = alphabet[pick(base, base < 10 ? 9 : 15)];
      return [
        { base, record },
        { base, record: record.slice(0, offset) + invalid + record.slice(offset + 1) },
      ];
    }));
    const subscriptDigits = '₀₁₂₃₄₅₆₇₈₉';
    const checks = candidates.map(({ base, record }) => ({
      base, record,
      invalid: Array.from(record).find((character) => alphabet.indexOf(character) >= base),
      label: record + String(base).replace(/\d/g, (digit) => subscriptDigits[digit]),
    }));
    const correct = checks.flatMap(({ invalid }, index) => invalid ? [] : [String(index)]);
    tasks.push({
      title: 'Корректные записи чисел',
      prompt: 'Отметьте все записи, в которых каждая цифра имеет значение меньше основания.',
      parts: [{
        label: 'Корректные записи', kind: 'checkbox', points: 1,
        options: checks.map(({ label }, index) => ({ value: String(index), label })),
        expected: correct,
        answer: correct.map((index) => checks[index].label).join(', '),
      }],
      explanation: onPage(...checks.map(({ base, record, invalid }) => {
        const label = indexed(record, base);
        if (!invalid) return label + ' — корректная запись. Все цифры меньше основания.';
        const digitValue = alphabet.indexOf(invalid);
        const description = digitValue < 10 ? 'цифра ' + invalid : 'цифра ' + invalid + ' со значением ' + digitValue;
        return label + ' — ' + description + ' достигает или превышает основание.';
      })),
    });
  }

  tasks.push(convertToDecimal(pick(4, 9), pick(100, 2000)));
  {
    const base = pick(11, 16);
    tasks.push(convertToDecimal(base, numberWithLetter(base, 2000), true));
  }
  tasks.push(convertFromDecimal(pick(4, 9), pick(100, 2000)));
  {
    const base = pick(11, 16);
    tasks.push(convertFromDecimal(base, numberWithLetter(base, 2500)));
  }

  {
    const base = pick(5, 9);
    const length = pick(6, 7);
    const makeNumber = () => [
      pick(1, base - 1),
      ...Array.from({ length: length - 1 }, () => pick(0, base - 1)),
    ];
    const left = makeNumber();
    const right = makeNumber();
    left[length - 1] = pick(1, base - 1);
    right[length - 1] = pick(base - left[length - 1], base - 1);

    const digits = [];
    const steps = [];
    let carry = 0;
    for (let column = length - 1; column >= 0; column--) {
      const first = left[column];
      const second = right[column];
      const addends = carry ? `${first} + ${second} + 1` : `${first} + ${second}`;
      const sum = first + second + carry;
      const digit = sum % base;
      carry = Math.floor(sum / base);
      digits.unshift(digit);

      const equation = `${addends} = ${indexed(format(sum, base), base)}`;
      const action = carry ? `Пишем ${digit}, переносим 1 влево.` : `Пишем ${digit}.`;
      steps.push(`Столбец ${length - column} справа. ${equation}. ${action}`);
    }

    if (carry) {
      digits.unshift(carry);
      steps.push('Единицу переноса записываем в новом старшем разряде.');
    }
    const result = digits.join('');

    tasks.push({
      title: 'Сложение столбиком',
      prompt: `Сложите числа в системе с основанием ${base}. Запишите сумму в том же основании без индекса.`,
      context: onPage(`${indexed(left.join(''), base)} + ${indexed(right.join(''), base)}`),
      parts: [text('Сумма', result, 'record')],
      explanation: onPage(
        'Совмещаем разряды и идём справа налево. Если сумма в столбце занимает два разряда, пишем её младшую цифру и переносим единицу влево.',
        ...steps,
        `Читаем цифры результата слева направо. Сумма равна ${indexed(result, base)}.`,
      ),
    });
  }

  {
    const base = pick(5, 9);
    const length = pick(6, 7);
    const firstDigit = pick(2, base - 1);
    const lastDigit = pick(0, base - 2);
    const left = [
      firstDigit,
      ...Array.from({ length: length - 2 }, () => pick(0, base - 1)),
      lastDigit,
    ];
    const right = [
      pick(1, firstDigit - 1),
      ...Array.from({ length: length - 2 }, () => pick(0, base - 1)),
      pick(lastDigit + 1, base - 1),
    ];

    const digits = [];
    const steps = [];
    let borrow = 0;
    for (let column = length - 1; column >= 0; column--) {
      const first = left[column];
      const second = right[column];
      const previousLoan = borrow ? ' − 1' : '';
      const difference = first - borrow - second;
      borrow = Number(difference < 0);
      const digit = difference + borrow * base;
      digits.unshift(digit);

      const exchange = borrow ? ` + ${indexed('10', base)}` : '';
      const action = borrow ? 'Занимаем 1 из столбца слева. ' : '';
      steps.push(`Столбец ${length - column} справа. ${action}${first}${exchange}${previousLoan} − ${second} = ${digit}. Пишем ${digit}.`);
    }

    const result = digits.join('').replace(/^0+(?=\d)/, '');
    tasks.push({
      title: 'Вычитание столбиком',
      prompt: `Вычтите числа в системе с основанием ${base}. Запишите разность в том же основании без индекса.`,
      context: onPage(`${indexed(left.join(''), base)} − ${indexed(right.join(''), base)}`),
      parts: [text('Разность', result, 'record')],
      explanation: onPage(
        `Совмещаем разряды и идём справа налево. Если из текущего столбца уже заняли для правого соседа, вычитаем 1 из верхней цифры. Если после этого единиц не хватает, занимаем слева. Одна единица слева даёт ${indexed('10', base)} единиц текущего разряда.`,
        ...steps,
        `Читаем цифры разности слева направо, убирая ведущий ноль, если он получился. Разность равна ${indexed(result, base)}.`,
      ),
    });
  }

  {
    const russianLetters = shuffle(Array.from('АВЕКЛНОРСЦ'));
    const letters = russianLetters.slice(0, pick(4, 6)).sort();
    const base = letters.length;
    const length = pick(5, 6);
    const index = pick(1, base ** length - 2);
    const record = format(index, base).padStart(length, '0');
    const word = values(record).map((digit) => letters[digit]).join('');
    const number = index + 1;
    tasks.push({
      title: 'Номер слова в алфавитном списке',
      prompt: 'В алфавитном порядке перечислили все слова длины ' + length +
        ' из данных букв. Буквы могут повторяться в любой позиции. Список нумеруется с 1. Какой номер у слова «' + word + '»?',
      context: onPage('Алфавит по порядку — <b>' + letters.join(', ') + '</b>.'),
      parts: [text('Порядковый номер слова', number)],
      explanation: onPage(
        'Сопоставляем буквам цифры от 0 до ' + (base - 1) + '. Получаем ' +
          letters.map((letter, digit) => letter + ' → ' + digit).join(', ') + '. «' + word +
          '» соответствует записи ' + indexed(record, base) + '.',
        'Перед этим словом ' + expanded(record, base) + ' = ' + index +
          ' слов. Нумерация с единицы даёт ' + index + ' + 1 = <b>' + number + '</b>.',
      ),
    });
  }

  {
    const [base, prime, exponent] = choose([
      [6, 2, 2], [6, 2, 3], [6, 3, 2], [6, 3, 3],
      [10, 2, 2], [10, 2, 3], [10, 5, 2],
      [12, 2, 3], [12, 2, 5], [12, 3, 2], [12, 3, 3],
      [14, 2, 2], [14, 2, 3], [14, 7, 2], [15, 3, 2], [15, 3, 3],
    ]);
    const divisor = prime ** exponent;
    const places = base ** 2 % divisor === 0 ? 2 : 3;
    const length = pick(8, 10);
    const tailValue = pick(base ** (places - 1), base ** places - 1);
    const tail = format(tailValue, base);
    const record = positives(length - places, base) + tail;
    const answer = tailValue % divisor;
    tasks.push({
      title: 'Остаток в составном основании',
      prompt: 'Найдите остаток от деления указанного числа на ' + divisor + ' (делитель дан в десятичной системе).',
      context: onPage(indexed(record, base)),
      parts: [decimalAnswer(answer)],
      explanation: onPage(
        'Делитель равен ' + prime + '<sup>' + exponent + '</sup>. Степень ' + base +
          '<sup>' + (places - 1) + '</sup> = ' + base ** (places - 1) + ' ещё не кратна делителю. ' +
          base + '<sup>' + places + '</sup> = ' + base ** places + ' кратна ему. Соответственно, ' +
          'все веса начиная с ' + base + '<sup>' + places + '</sup> дают остаток 0.',
        'Берём последние ' + places + ' цифры. ' +
          indexed(tail, base) + ' = ' + expanded(tail, base) + ' = ' + tailValue + '.',
        tailValue + ' = ' + Math.floor(tailValue / divisor) + ' · ' + divisor + ' + ' + answer +
          '. Остаток — <b>' + answer + '</b>.',
      ),
    });
  }

  {
    const base = pick(6, 16);
    const sign = choose([1, -1]);
    const neighbor = base - sign;
    const divisors = [];
    for (let divisor = 3; divisor <= neighbor; divisor += 1) {
      if (neighbor % divisor === 0) divisors.push(divisor);
    }
    const divisor = choose(divisors);
    const record = positives(pick(8, 10), base);
    const digits = values(record).reverse();
    const terms = digits.map((digit, index) => digit * sign ** index);
    const sum = terms.reduce((total, term) => total + term, 0);
    const quotient = Math.floor(sum / divisor);
    const answer = sum - quotient * divisor;
    const expression = digits.map((digit, index) => index === 0
      ? String(digit)
      : (sign ** index === 1 ? ' + ' : ' − ') + digit).join('');
    tasks.push({
      title: 'Остаток от деления длинной записи',
      prompt: 'Найдите остаток от деления указанного числа на ' + divisor + ' (делитель дан в десятичной системе).',
      context: onPage(indexed(record, base)),
      parts: [decimalAnswer(answer)],
      explanation: onPage(
        'Делитель ' + divisor + ' делит ' + base + (sign === 1 ? ' − 1' : ' + 1') + ' = ' + neighbor +
          '. Поэтому ' + base + ' ≡ ' + (sign === 1 ? '1' : '−1') + ' (mod ' + divisor + ').',
        (sign === 1
          ? 'У всех весов остаток 1. Складываем значения цифр.'
          : 'У весов справа налево чередуются вычеты 1 и −1. Начинаем знакопеременную сумму с младшей цифры со знаком плюс.') +
          '<br>' + expression + ' = ' + sum + '.',
        sum + ' = ' + quotient + ' · ' + divisor + ' + ' + answer + '. Остаток — <b>' + answer + '</b>.',
      ),
    });
  }

  return tasks;
}

const assessmentConfig = {
  id: 'kontrolnaya-v3',
  title: 'Итоговая контрольная работа. Вариант 2',
  max: 10,
  makeTasks: makeFinalBookTasks,
};
