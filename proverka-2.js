function makeArithmeticAssessment(random) {
  const pick = (min, max) => min + Math.floor(random() * (max - min + 1));
  const rec = (value, base) => value.toString(base);
  const shown = (record, base) => `${record}<sub>${base}</sub>`;
  const valueOf = (digits, base) => Number.parseInt(digits.join(''), base);
  const answer = (label, record) => ({ kind: 'text', label, expected: record, normalization: 'record', points: 1 });
  const tasks = [];

  {
    const base = pick(4, 9);
    const left = [pick(1, base - 2), pick(1, base - 2), pick(0, base - 2)];
    const right = left.map((digit, index) => pick(index === 0 ? 1 : 0, base - 1 - digit));
    const digits = left.map((digit, index) => digit + right[index]);
    const sums = left.map((digit, index) => `${digit} + ${right[index]} = ${digits[index]}`).reverse();
    tasks.push({
      title: 'Сложение без переноса',
      prompt: `Сложите числа в основании ${base}.`,
      context: `${shown(left.join(''), base)} + ${shown(right.join(''), base)}`,
      parts: [answer('Сумма', digits.join(''))],
      explanation: `<p>Складываем разряды справа налево. ${sums.join(', ')}. В каждом разряде сумма помещается в одну цифру. Получаем ${shown(digits.join(''), base)}.</p>`,
    });
  }

  {
    const base = pick(4, 9);
    const left = [pick(2, base - 1), pick(1, base - 1), pick(1, base - 1)];
    const right = left.map((digit, index) => pick(index === 0 ? 1 : 0, index === 0 ? digit - 1 : digit));
    const digits = left.map((digit, index) => digit - right[index]);
    const differences = left.map((digit, index) => `${digit} − ${right[index]} = ${digits[index]}`).reverse();
    tasks.push({
      title: 'Вычитание без займа',
      prompt: `Вычтите числа в основании ${base}.`,
      context: `${shown(left.join(''), base)} − ${shown(right.join(''), base)}`,
      parts: [answer('Разность', digits.join(''))],
      explanation: `<p>Вычитаем по разрядам справа налево. ${differences.join(', ')}. В каждом столбце верхней цифры хватает для вычитания. Получаем ${shown(digits.join(''), base)}.</p>`,
    });
  }

  {
    const base = pick(4, 9);
    const highest = pick(1, base - 2);
    const last = pick(2, base - 1);
    const left = [highest, base - 1, base - 1, last];
    const right = pick(base - last, base - 1);
    const lastSum = last + right;
    const total = rec(valueOf(left, base) + right, base);
    tasks.push({
      title: 'Цепочка переносов',
      prompt: `Сложите числа в основании ${base}. Отметьте переносы в своей записи.`,
      context: `${shown(left.join(''), base)} + ${shown(right, base)}`,
      parts: [answer('Сумма', total)],
      explanation: `<p>В единицах ${last} + ${right} = ${shown(rec(lastSum, base), base)}. Пишем ${lastSum % base}, переносим 1. В двух следующих столбцах ${base - 1} + 1 = ${shown('10', base)}, поэтому пишем два нуля и переносим 1 дальше. Старшая цифра становится ${highest + 1}. Получаем ${shown(total, base)}.</p>`,
    });
  }

  {
    const base = pick(4, 9);
    const highest = pick(1, base - 1);
    const right = pick(1, base - 1);
    const left = [highest, 0, 0, 0];
    const total = rec(valueOf(left, base) - right, base);
    tasks.push({
      title: 'Заём через нули',
      prompt: `Вычтите числа в основании ${base}. Покажите в своей записи, как проходит заём.`,
      context: `${shown(left.join(''), base)} − ${shown(right, base)}`,
      parts: [answer('Разность', total)],
      explanation: `<p>Берём 1 из старшего разряда и размениваем её до единиц. В старшем столбце остаётся ${highest - 1}. В каждом из двух промежуточных столбцов остаётся ${base - 1}. В единицах ${shown('10', base)} − ${right} = ${base - right}. Получаем ${shown(total, base)}.</p>`,
    });
  }

  {
    const base = pick(4, 9);
    const leading = pick(1, base - 1);
    const next = pick(1, base - 2);
    const a = pick(1, base - 1);
    const b = pick(base - a, base - 1);
    const c = pick(1, base - 1);
    const whole = pick(2, base - 1);
    const d = pick(0, base - 1);
    const e = pick(1, base - 1);
    const integerSum = rec(leading + next + 1, base);
    const sum = `${integerSum},${a + b - base}${c}`;
    const difference = `${whole - 1},${base - 1 - d}${base - e}`;
    tasks.push({
      title: 'Сложение и вычитание чисел с запятой',
      prompt: `Выполните оба действия в основании ${base}. Совместите запятые.`,
      context: `<p>${shown(`${leading},${a}`, base)} + ${shown(`${next},${b}${c}`, base)}</p>
        <p>${shown(`${whole},0`, base)} − ${shown(`0,${d}${e}`, base)}</p>`,
      parts: [answer('Сумма', sum), answer('Разность', difference)],
      explanation: `<p>В сложении дописываем ноль справа к ${shown(`${leading},${a}`, base)}. Сумма ${a} + ${b} даёт перенос единицы через запятую, а во втором дробном разряде остаётся ${c}. Получаем ${shown(sum, base)}.</p>
        <p>При вычитании занимаем одну целую единицу. После размена в первом дробном разряде остаётся ${base - 1}, во втором получаем ${shown('10', base)}. Вычитаем по разрядам и получаем ${shown(difference, base)}.</p>`,
    });
  }

  {
    const base = pick(4, 9);
    const multiplier = pick(2, base - 1);
    const top = pick(1, base - 1);
    const low = pick(Math.ceil(base / multiplier), base - 1);
    const a = top * base + low;
    const unitPart = rec(low * multiplier, base);
    const highPart = rec(top * multiplier, base) + '0';
    const total = rec(a * multiplier, base);
    tasks.push({
      title: 'Умножение на одну цифру',
      prompt: `Найдите произведение в основании ${base}.`,
      context: `${shown(rec(a, base), base)} × ${shown(multiplier, base)}`,
      parts: [answer('Произведение', total)],
      explanation: `<p>Из младшей цифры получаем ${low} × ${multiplier} = ${shown(unitPart, base)}. У старшей цифры вес ${shown('10', base)}, поэтому к записи ${shown(rec(top * multiplier, base), base)} дописываем ноль. Складываем ${shown(unitPart, base)} и ${shown(highPart, base)}, получаем ${shown(total, base)}.</p>`,
    });
  }

  {
    const base = pick(4, 9);
    const a = pick(base + 1, base ** 2 - 1);
    const high = pick(1, base - 1);
    const low = pick(2, base - 1);
    const b = high * base + low;
    const first = shown(rec(a * low, base), base);
    const second = shown(rec(a * high, base) + '0', base);
    const total = rec(a * b, base);
    tasks.push({
      title: 'Умножение на двузначное число',
      prompt: `Найдите произведение в основании ${base}. Запишите две строки частичных произведений.`,
      context: `${shown(rec(a, base), base)} × ${shown(rec(b, base), base)}`,
      parts: [answer('Произведение', total)],
      explanation: `<p>Умножение на ${low} даёт первую строку ${first}. Затем умножаем на ${high} и приписываем ноль справа, потому что это цифра разряда веса ${shown('10', base)}. Получаем вторую строку ${second}. Сложение двух строк даёт ${shown(total, base)}.</p>`,
    });
  }

  {
    const base = pick(5, 9);
    const divisor = base + pick(1, base - 1);
    const highest = pick(1, base - 1);
    const lowest = pick(1, base - 1);
    const quotient = highest * base ** 2 + lowest;
    const remainder = pick(1, divisor - 1);
    const dividend = divisor * quotient + remainder;
    const hundredsChunk = divisor * highest * base ** 2;
    const afterChunk = dividend - hundredsChunk;
    const onesChunk = divisor * lowest;
    const inBase = (value) => shown(rec(value, base), base);
    tasks.push({
      title: 'Деление с остатком',
      prompt: `Разделите числа столбиком в основании ${base}. Введите частное и остаток.`,
      context: `${inBase(dividend)} : ${inBase(divisor)}`,
      parts: [answer('Частное', rec(quotient, base)), answer('Остаток', rec(remainder, base))],
      explanation: `<p>Сначала вычитаем ${inBase(hundredsChunk)} и записываем ${highest} в разряде веса ${shown('100', base)}. Остаётся ${inBase(afterChunk)}. Для хотя бы одной группы веса ${shown('10', base)} нужно ${inBase(divisor * base)}, поэтому в этом столбце частного пишем 0.</p>
        <p>В единицах вычитаем ${inBase(onesChunk)} и пишем цифру ${lowest}. Получаем частное ${inBase(quotient)} и остаток ${inBase(remainder)}.</p>`,
    });
  }
  return tasks;
}

const assessmentConfig = {
  id: 'arithmetic-v1',
  title: 'Проверочная работа 2. Арифметика',
  max: 10,
  makeTasks: makeArithmeticAssessment,
};
