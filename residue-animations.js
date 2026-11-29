(() => {
const theme = { ink: '#553b25', teal: '#256359', gold: '#ae8657', pale: '#d9c6ac', paper: '#fffdfa' };
const fullTurn = 2 * Math.PI;

function point(x, y) {
  return { x, y };
}

function canvasDrawing(ctx) {
  function write(text, p, color, size, bold = false) {
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = (bold ? '700 ' : '500 ') + size + 'px system-ui, sans-serif';
    ctx.fillText(text, p.x, p.y);
  }

  function stroke(points, color, width, arrowAt = 0) {
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (const p of points.slice(1)) ctx.lineTo(p.x, p.y);
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
    if (!arrowAt) return;
    const index = Math.max(1, Math.round((points.length - 1) * arrowAt));
    const tip = points[index];
    const tail = points[index - 1];
    const direction = Math.atan2(tip.y - tail.y, tip.x - tail.x);
    const length = Math.min(7, Math.max(3, Math.hypot(tip.x - points[0].x, tip.y - points[0].y) * .46));
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    for (const sign of [-1, 1]) {
      const angle = direction + sign * .5;
      ctx.lineTo(tip.x - length * Math.cos(angle), tip.y - length * Math.sin(angle));
      if (sign < 0) ctx.moveTo(tip.x, tip.y);
    }
    ctx.stroke();
  }

  function dot(p, radius, fill, border) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, radius, 0, fullTurn);
    ctx.fillStyle = fill;
    ctx.fill();
    if (border) {
      ctx.strokeStyle = border;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
  }

  function drawJump(left, right, color, direction = -1) {
    const rise = Math.min(28, 9 + Math.abs(right.x - left.x) * .23) * direction;
    const points = Array.from({ length: 17 }, (_, index) => {
      const t = index / 16;
      return point(left.x + (right.x - left.x) * t, left.y + 4 * rise * t * (1 - t));
    });
    stroke(points, color, 1.55, 1);
  }

  function drawConnection(start, finish, amount, onRim, center, period, latest) {
    const from = onRim(start, -4);
    const to = onRim(finish, -4);
    const points = Array.from({ length: 21 }, (_, index) => {
      const t = amount * index / 20;
      if (start === finish) {
        const anchor = onRim(start, -19);
        const offset = Math.atan2(from.y - center.y, from.x - center.x);
        const angle = offset + .19 + t * (fullTurn - .38);
        return point(anchor.x + 12 * Math.cos(angle), anchor.y + 12 * Math.sin(angle));
      }
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const bend = period === 2 ? Math.sin(Math.PI * t) * 6 / Math.hypot(dx, dy) : 0;
      return point(from.x + t * dx - bend * dy, from.y + t * dy + bend * dx);
    });
    ctx.globalAlpha = latest ? 1 : .56;
    stroke(points, theme.teal, latest ? 2.6 : 1.8, amount === 1 ? .72 : 0);
    ctx.globalAlpha = 1;
  }

  return { write, stroke, dot, drawJump, drawConnection };
}

function setupResidueDemo(demoId, prefix, operation) {
  const multiply = operation !== 'addition';
  const power = operation === 'power';
  const twin = operation === 'multiply';
  const demo = document.getElementById(demoId);
  const control = (name) => demo.querySelector(`#${prefix}-${name}`);
  const stepInput = control('increment');
  const modulusInput = control('modulus');
  const startInput = control('start');
  const add = control('add');
  const find = control('next');
  const reset = control('reset');
  const figure = control('figure');
  const canvas = control('canvas');
  const equation = control('equation');
  const calculations = control('calculations');
  const equations = control('equations');
  const trail = control('trail');
  const status = control('status');
  const powers = control('powers');
  const powerTrail = control('power-trail');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const { write, stroke, dot, drawJump, drawConnection } = canvasDrawing(ctx);

  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const startHold = 430;
  const chordDuration = 220;
  const landingHold = 700;
  const remainderHold = 450;
  const transferDuration = 580;
  const ease = (x) => x * x * (3 - 2 * x);
  let state;
  let frame = 0;
  let timer = 0;
  let previousTime;

  function remainderOf(value, modulus) {
    return typeof value === 'bigint' ? Number(value % BigInt(modulus)) : value % modulus;
  }

  function appendJump(current) {
    const { step, modulus, landings, jumps } = current;
    const number = landings.at(-1);
    const previousJump = jumps.at(-1);
    const startTime = previousJump ? previousJump.finishTime + landingHold : startHold;
    if (!multiply) {
      const to = number + step;
      const rollDuration = Math.max(940, Math.ceil(step / modulus * 720));
      jumps.push({ from: number, to, offset: 0, startTime, finishTime: startTime + rollDuration + chordDuration, rollDuration });
      landings.push(to);
      current.end = Math.max(current.end, Math.ceil(to / 10) * 10);
      return;
    }
    const from = remainderOf(number, modulus);
    const to = from * (step % modulus);
    const next = power ? to % modulus : number * BigInt(step);
    const difference = power ? 0n : next - number;
    const lap = BigInt(modulus);
    // Keep the first two turns and the final turn, including its partial turn.
    const skipped = difference > 4n * lap ? (difference - 3n * lap) / lap * lap : 0n;
    const shown = Number(difference - skipped);
    const rollDuration = Math.max(940, Math.ceil(Math.max(shown, Math.abs(to - from)) / modulus * 720));
    const offset = previousJump ? previousJump.offset + previousJump.to - from : 0;
    const finishTime = startTime + rollDuration + chordDuration + (twin ? remainderHold + transferDuration : 0);
    jumps.push({ from, to, offset, startTime, finishTime, rollDuration, number, next, skipped, shown });
    landings.push(next);
  }

  function readSettings() {
    const step = Number(stepInput.value);
    const modulus = Number(modulusInput.value);
    const initial = multiply ? Number(startInput?.value || 1) : 0;
    const landings = [multiply && !power ? BigInt(initial) : initial];
    const jumps = [];
    const current = { step, modulus, initial, landings, jumps, repeatIndex: 0, end: 40, elapsed: 0, landed: 0, target: 0, mode: null, phase: 'line' };
    if (modulus) {
      const seen = new Map([[initial, 0]]);
      while (true) {
        appendJump(current);
        const remainder = remainderOf(landings.at(-1), modulus);
        if (seen.has(remainder)) {
          current.repeatIndex = seen.get(remainder);
          break;
        }
        seen.set(remainder, landings.length - 1);
      }
      current.firstRepeat = jumps.length;
    }
    return current;
  }

  function timeline() {
    const { elapsed, jumps } = state;
    const index = Math.max(0, jumps.findLastIndex(({ startTime }) => elapsed >= startTime));
    const { from, to, offset, rollDuration, startTime, finishTime } = jumps[index];
    const part = Math.max(0, elapsed - startTime);
    const advance = ease(Math.min(1, part / rollDuration));
    const distance = from + (to - from) * advance;
    const connection = Math.max(0, Math.min(1, (part - rollDuration) / chordDuration));
    const reading = twin && part >= rollDuration + chordDuration;
    const transfer = reading ? Math.max(0, Math.min(1, (elapsed - finishTime + transferDuration) / transferDuration)) : 0;
    return { index, distance, connection, from, to, offset, advance, arrived: part >= rollDuration, reading, transfer, landed: elapsed >= finishTime };
  }

  function drawOverview(width, y, currentJump = null) {
    const { end, step } = state;
    const onScale = (number) => point(17 + number * (width - 34) / end, y);
    const labelEvery = Math.max(end > 70 ? 20 : width >= 560 ? 5 : 10, Math.ceil(end / (width - 34) * 4) * 10);
    const tickEvery = end * 2 > width - 34 ? labelEvery / 2 : 1;
    stroke([onScale(0), onScale(end)], theme.gold, 1.5, 1);
    const drawTick = (number) => {
      const tick = onScale(number);
      const labelled = number === end || (number % labelEvery === 0 && end - number >= labelEvery / 2);
      stroke([point(tick.x, y - 2), point(tick.x, y + (labelled ? 6 : 2))], theme.gold, labelled ? 1 : .7);
      if (labelled) write(number, point(tick.x, y + 17), theme.ink, 11);
    };
    for (let number = 0; number < end; number += tickEvery) drawTick(number);
    drawTick(end);
    if (currentJump) {
      const { distance, from, to } = currentJump;
      stroke([onScale(0), onScale(distance)], theme.teal, 2);
      drawJump(onScale(from), onScale(to), theme.teal);
      dot(onScale(distance), 3.6, theme.teal);
      return;
    }
    const labelJumps = onScale(step).x - onScale(0).x >= 22;
    for (let start = 0; start + step <= end; start += step) {
      drawJump(onScale(start), onScale(start + step), theme.teal);
      dot(onScale(start + step), 2.8, theme.teal);
      if (labelJumps) write(start + step, point(onScale(start + step).x, y - 41), theme.teal, 12, true);
    }
    dot(onScale(0), 3.2, theme.teal);
    const preview = [0, step, step * 2, step * 3].join(' → ');
    write(preview + ' → …', point(width / 2, y + 59), theme.teal, 15, true);
  }

  function shortNumber(value) {
    const text = String(value);
    return text.length < 10 ? text : `${text.slice(0, 3)}…${text.slice(-3)}`;
  }

  function powerLabel(value, step, exponent) {
    const text = String(value);
    if (text.length < 10) return text;
    const coefficient = state.initial === 1 ? '' : `${state.initial} · `;
    return coefficient + exponentLabel(step, exponent);
  }

  function exponentLabel(base, exponent) {
    return `${base}${Array.from(String(exponent), digit => '⁰¹²³⁴⁵⁶⁷⁸⁹'[digit]).join('')}`;
  }

  function drawRolling(width, height, full = false) {
    const { step, modulus, landings, repeatIndex, firstRepeat, end, phase } = state;
    const motion = timeline();
    let { distance, from, to } = motion;
    const { index, connection, offset, advance, arrived, transfer } = motion;
    const reading = motion.reading && !full;
    const residue = to % modulus;
    const y = height - 63;
    const radius = Math.min(Math.max(Math.min(48, width * .13), modulus * 6.7), width * .21, (y - 72) / 2);
    // One full turn travels exactly modulus divisions along the magnified line.
    const unit = fullTurn * radius / modulus;
    const origin = radius + 15;
    const followAt = (width - origin * 2) * .65;
    let camera = Math.max(0, (distance + offset) * unit - followAt) - offset * unit;
    let phaseDistance = distance;
    let scaleStart = 0;
    let scaleEnd = end;
    let tickValue = (tick) => tick;
    let scaleOpacity = 1;
    if (full) {
      const jump = state.jumps[index];
      const travel = advance * jump.shown;
      const whole = Math.floor(travel);
      const skipped = jump.skipped && travel >= 2 * modulus ? jump.skipped : 0n;
      const base = jump.number + BigInt(whole) + skipped;
      distance = travel - whole;
      phaseDistance = remainderOf(base, modulus) + distance;
      camera = distance * unit - Math.min((Number(base) + distance) * unit, followAt);
      scaleStart = -Math.min(Number(base), 1000);
      scaleEnd = Math.ceil((camera + width - origin) / unit) + 1;
      from = Number(jump.number - base);
      to = Number(jump.next - base);
      tickValue = (tick) => base + BigInt(tick);
    } else if (multiply) {
      scaleEnd = Math.max(to + 2, Math.ceil((camera + width - origin) / unit) + 1);
      if (reading && residue !== to) {
        // Relabel by a multiple of the modulus at the halfway point, without moving the wheel.
        scaleOpacity = Math.abs(1 - transfer * 2);
        if (transfer >= .5) {
          scaleStart = to - residue;
          tickValue = (tick) => tick - scaleStart;
        }
      }
    }
    const onLine = (number) => point(origin + number * unit - camera, y);
    const center = point(onLine(distance).x, y - radius);
    const onRim = (remainder, inset = 0) => {
      const angle = Math.PI / 2 + (phaseDistance - remainder) * unit / radius;
      return point(center.x + (radius + inset) * Math.cos(angle), center.y + (radius + inset) * Math.sin(angle));
    };
    const lastConnection = connection > 0 ? index : index - 1;
    const nearestTick = Math.round(distance);
    const onTick = Math.abs(distance - nearestTick) < .015;
    const first = Math.max(scaleStart, Math.floor((camera - origin) / unit));
    const last = Math.min(scaleEnd, Math.ceil((camera + width - origin) / unit));

    if (multiply) {
      const jump = state.jumps[index];
      const heading = power ? `${exponentLabel(step, index)} → ${exponentLabel(step, index + 1)}`
        : full ? 'Умножаем полные числа' : 'Умножаем остатки';
      write(heading, point(width / 2, 19), theme.ink, 14, true);
      const operation = full
        ? `${powerLabel(jump.number, step, index)} × ${step} = ${powerLabel(jump.next, step, index + 1)}`
        : `${from} × ${step % modulus} = ${to}`;
      write(operation, point(width / 2, 41), theme.teal, 16, true);
      if (full && jump.skipped) write('Полные обороты пропущены', point(width / 2, 60), theme.ink, 11);
      if (reading) {
        const note = transfer === 1 ? `Следующий шаг с ${residue}`
          : to === residue ? `Остаток — ${residue}` : `${to} ≡ ${residue} (mod ${modulus})`;
        write(note, point(width / 2, 60), theme.teal, 12, true);
      } else if (power && connection === 1) {
        write(`Остаток ${exponentLabel(step, index + 1)} — ${to % modulus}`, point(width / 2, 60), theme.teal, 12, true);
      } else if (!full && step !== step % modulus) {
        write(`${step} ≡ ${step % modulus} (mod ${modulus})`, point(width / 2, 60), theme.ink, 11);
      }
    } else {
      drawOverview(width, 35, { distance, from, to });
    }
    const line = multiply ? ctx.createLinearGradient(0, 0, width, 0) : theme.gold;
    if (multiply) {
      line.addColorStop(0, '#ae865700');
      line.addColorStop(.09, theme.gold);
      line.addColorStop(.91, theme.gold);
      line.addColorStop(1, '#ae865700');
    }
    stroke([onLine(scaleStart), onLine(scaleEnd)], line, 1.7, multiply ? 0 : 1);
    for (let number = first; number <= last; number++) {
      const at = onLine(number);
      const highlighted = number === from || number === to;
      if (multiply) ctx.globalAlpha = scaleOpacity * Math.min(1, Math.max(0, Math.min(at.x, width - at.x) / 22));
      stroke([point(at.x, y - 3), point(at.x, y + 6)], theme.gold, 1.1);
      const tick = tickValue(number);
      const label = full ? shortNumber(tick) : tick;
      const spacing = Math.max(1, Math.ceil((String(label).length * 7 + 6) / unit));
      const canLabel = highlighted || (!full && !multiply) || remainderOf(tick, spacing) === 0;
      const inset = multiply ? Math.max(13, String(label).length * 4) : 13;
      if (canLabel && !(reading && number === to && transfer >= .5) && at.x >= inset && at.x <= width - inset) {
        write(label, point(at.x, y + 16), highlighted ? theme.teal : theme.ink, 12, highlighted);
      }
    }
    ctx.globalAlpha = 1;

    if (multiply && !reading) {
      const visibleEnd = onLine(to).x;
      const visibleStart = onLine(from).x;
      if (from !== to && Math.max(visibleStart, visibleEnd) >= 0 && Math.min(visibleStart, visibleEnd) <= width) {
        drawJump(point(Math.max(-42, Math.min(width + 42, visibleStart)), y + 28),
          point(Math.max(-42, Math.min(width + 42, visibleEnd)), y + 28), theme.teal, 1);
      }
    } else if (!multiply) {
      for (let start = Math.floor(first / step) * step; start <= last && start + step <= end; start += step) {
        ctx.globalAlpha = start === from ? 1 : .25;
        drawJump(point(onLine(start).x, y + 28), point(onLine(start + step).x, y + 28), theme.teal, 1);
      }
    }
    ctx.globalAlpha = 1;

    dot(center, radius, theme.paper, theme.gold);
    stroke([center, onRim(0, -17)], theme.pale, 1.4);
    dot(center, 2.7, theme.gold);
    const firstConnection = index >= firstRepeat ? Math.max(0, lastConnection - (firstRepeat - repeatIndex) + 1) : 0;
    for (let jump = firstConnection; jump <= lastConnection; jump++) {
      drawConnection(remainderOf(landings[jump], modulus), remainderOf(landings[jump + 1], modulus),
        jump === index ? connection : 1, onRim, center, firstRepeat - repeatIndex, jump === lastConnection);
    }

    const visitedThrough = arrived ? index + 1 : index;
    const visited = new Set(landings.slice(0, Math.min(visitedThrough, firstRepeat) + 1).map(number => remainderOf(number, modulus)));
    const active = remainderOf(landings[visitedThrough], modulus);
    for (let remainder = 0; remainder < modulus; remainder++) {
      const contact = onTick && remainderOf(tickValue(nearestTick), modulus) === remainder;
      const highlighted = remainder === active;
      const label = onRim(remainder, -13);
      dot(onRim(remainder), contact ? 4.4 : 3.3, highlighted ? theme.teal : theme.paper, contact || visited.has(remainder) ? theme.teal : theme.gold);
      if (highlighted) dot(label, 8.5, theme.teal);
      write(remainder, label, highlighted ? theme.paper : theme.ink, 11, true);
    }
    if (!onTick) dot(onLine(distance), 3.2, theme.gold);

    const currentContact = arrived ? to : from;
    const previousContact = arrived ? from : multiply ? undefined : landings[index - 1];
    if (!reading && previousContact !== undefined && Math.abs(onLine(previousContact).x - width / 2) <= width / 2) dot(onLine(previousContact), 3.2, theme.teal);
    if (onTick && currentContact === nearestTick) dot(onLine(currentContact), 4.4, theme.teal);
    if (phase === 'done') dot(onLine(to), 5.4, theme.teal);
    if (reading) {
      const contact = onLine(to);
      const rimLabel = onRim(residue, -13);
      dot(rimLabel, 9.8, theme.teal, '#b98139');
      write(residue, rimLabel, theme.paper, 11, true);
      // The result passes from the rim to its axis label at the shared point of contact.
      if (transfer > 0) {
        const label = point(contact.x, rimLabel.y + (29 * ease(transfer)));
        dot(label, 9.8, theme.teal);
        write(residue, label, theme.paper, 11, true);
      }
    }
  }

  function draw() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const pixelWidth = Math.round(width * ratio);
    const pixelHeight = Math.round(height * ratio);
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    if (twin && state.modulus) {
      const stacked = matchMedia('(max-width: 680px)').matches;
      const panelWidth = stacked ? width : width / 2;
      const panelHeight = stacked ? height / 2 : height;
      for (let panel = 0; panel < 2; panel++) {
        ctx.save();
        ctx.translate(stacked ? 0 : panel * panelWidth, stacked ? panel * panelHeight : 0);
        ctx.beginPath();
        ctx.rect(0, 0, panelWidth, panelHeight);
        ctx.clip();
        drawRolling(panelWidth, panelHeight, panel === 0);
        ctx.restore();
      }
      const separator = stacked ? [point(0, panelHeight), point(width, panelHeight)] : [point(panelWidth, 0), point(panelWidth, height)];
      stroke(separator, theme.pale, 1);
    } else if (state.modulus) drawRolling(width, height);
    else if (multiply) write('Выберите модуль', point(width / 2, height / 2), theme.ink, 15, true);
    else drawOverview(width, 65);
  }

  function showEquation(index) {
    const { step, modulus, landings } = state;
    const previous = landings[index - 1];
    const operator = multiply ? '×' : '+';
    const operation = `${previous} ${operator} ${step}`;
    const reducedOperation = `${remainderOf(previous, modulus)} ${operator} ${step % modulus}`;
    const expression = document.createElement('span');
    const result = document.createElement('strong');
    const notation = document.createElement('span');
    result.textContent = remainderOf(landings[index], modulus);
    notation.className = 'term';
    notation.textContent = `(mod ${modulus})`;
    if (power) {
      expression.append(powerTerm(step, index), ' = ', powerTerm(step, index - 1), ' × ', step, ' ≡ ', reducedOperation);
    } else {
      expression.append(operation);
      if (reducedOperation !== operation) expression.append(' ≡ ', reducedOperation);
    }
    expression.append(' ≡ ', result, ' ', notation);
    equation.replaceChildren(expression);
    equation.hidden = false;

    const item = document.createElement('li');
    item.append(expression.cloneNode(true));
    equations.append(item);
    calculations.hidden = index < 2;
  }

  function powerTerm(base, index) {
    const term = document.createElement('span');
    term.className = 'term';
    const exponent = document.createElement('sup');
    exponent.textContent = index;
    term.append(base, exponent);
    return term;
  }

  function showTrail(container, index, asPowers = false) {
    const { step, modulus, initial, landings, repeatIndex, firstRepeat } = state;
    const start = multiply || index > firstRepeat ? Math.max(0, index - 11) : 0;
    const chips = landings.slice(start, index + 1).map((value, offset) => {
      const position = start + offset;
      const chip = document.createElement('span');
      const result = document.createElement('b');
      if (asPowers) {
        const exponent = document.createElement('sup');
        exponent.textContent = position;
        const coefficient = initial === 1 ? '' : `${initial} · `;
        chip.append(coefficient + step, exponent);
      } else {
        chip.textContent = value;
      }
      result.textContent = remainderOf(value, modulus);
      chip.append(' → ', result);
      if (multiply && index >= firstRepeat && (position === repeatIndex || position === firstRepeat)) chip.classList.add('repeated');
      return chip;
    });
    if (start) chips.unshift(document.createTextNode('…'));
    container.replaceChildren(...chips);
  }

  function showLanding(index) {
    const { step, modulus, initial, landings, repeatIndex, firstRepeat } = state;
    state.landed = index;
    const number = landings[index];
    const remainder = remainderOf(number, modulus);
    showTrail(trail, index, power);
    trail.hidden = false;
    if (powers) {
      showTrail(powerTrail, index, true);
      powers.hidden = index === 0;
    }
    if (index) showEquation(index);
    if (index === firstRepeat) {
      const period = index - repeatIndex;
      const report = multiply
        ? `Первый повтор на шаге ${index}. Остаток ${remainder} уже встречался на шаге ${repeatIndex}.`
        : `Первый повтор на шаге ${index}. Круг снова коснулся прямой отметкой 0 у числа ${number}.`;
      status.textContent = report + ' Период — ' + period + (period === 1 ? ' шаг.' : period < 5 ? ' шага.' : ' шагов.');
      demo.dataset.period = String(period);
      demo.dataset.repeatIndex = String(repeatIndex);
    } else if (multiply) {
      const periodNote = index > firstRepeat ? ` Длина периода — ${firstRepeat - repeatIndex}.` : '';
      const value = power ? `Число ${step} в степени ${index}` : `Число ${powerLabel(number, step, index)}`;
      status.textContent = index ? `Шаг ${index}. ${value} даёт остаток ${remainder}.${periodNote}` : `Начинаем с ${initial}. Каждый шаг умножаем на ${step}.`;
    } else {
      const periodNote = index > firstRepeat ? ` Длина периода — ${firstRepeat}.` : '';
      status.textContent = index ? `Шаг ${index}. Круг коснулся числа ${number} отметкой ${remainder}.${periodNote}` : `Отметка 0 касается начала прямой. Каждый шаг прибавляет ${step}.`;
    }
  }

  function setPhase(phase) {
    state.phase = phase;
    demo.dataset.phase = phase;
    const busy = phase === 'playing';
    const addDisabled = !state.modulus;
    const findDisabled = !state.modulus || state.landed >= state.firstRepeat;
    reset.disabled = phase === 'line';
    add.disabled = addDisabled;
    find.disabled = findDisabled;
    add.setAttribute('aria-disabled', String(addDisabled || busy));
    find.setAttribute('aria-disabled', String(findDisabled || (busy && state.mode === 'step')));
    if (!power) add.textContent = (multiply ? 'Умножить на ' : 'Прибавить ') + state.step;
    find.textContent = busy && state.mode === 'period' ? 'Пауза' : phase === 'paused' ? 'Продолжить поиск' : 'Найти период';
  }

  function cancelPlayback() {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
  }

  function showLine() {
    cancelPlayback();
    state = readSettings();
    delete demo.dataset.period;
    delete demo.dataset.repeatIndex;
    demo.dataset.end = String(state.end);
    demo.toggleAttribute('data-has-modulus', Boolean(state.modulus));
    setPhase('line');
    trail.hidden = true;
    trail.replaceChildren();
    equation.hidden = true;
    equation.replaceChildren();
    calculations.hidden = true;
    calculations.open = false;
    equations.replaceChildren();
    if (powers) {
      powers.hidden = true;
      powers.open = false;
      powerTrail.replaceChildren();
    }
    if (power && state.modulus) {
      showTrail(trail, 0, true);
      trail.hidden = false;
    }
    const introduction = power ? `Начинаем с ${state.step} в степени 0. Остаток — 1.`
      : multiply ? `Начинаем с ${state.initial}. Множитель ${state.step}.` : `Прямая от 0 до ${state.end}. Шаг +${state.step}.`;
    const ready = multiply ? ' Можно сделать один шаг или запустить поиск периода.' : ' Круг стоит на нулевой отметке.';
    status.textContent = introduction + (state.modulus ? ready : ' Выберите модуль для круга.');
    draw();
  }

  function finishPlayback() {
    setPhase(state.landed === state.firstRepeat ? 'done' : 'ready');
  }

  function animate(time) {
    const duration = state.jumps[state.target - 1].finishTime;
    state.elapsed = Math.min(duration, state.elapsed + (previousTime === undefined ? 0 : Math.min(45, time - previousTime)));
    previousTime = time;
    const { index, landed } = timeline();
    if (landed && index + 1 > state.landed) showLanding(index + 1);
    if (state.elapsed === duration) finishPlayback();
    draw();
    if (state.phase === 'playing') frame = requestAnimationFrame(animate);
  }

  function advanceWithoutMotion() {
    const index = state.landed + 1;
    state.elapsed = state.jumps[index - 1].finishTime;
    showLanding(index);
    if (index === state.target) finishPlayback();
    draw();
    if (state.phase === 'playing') timer = setTimeout(advanceWithoutMotion, landingHold);
  }

  function startPlayback(mode) {
    if (!state.modulus || state.phase === 'playing') return;
    if (mode === 'period' && state.landed >= state.firstRepeat) return;
    const fromStart = state.phase === 'line';
    if (state.landed === state.jumps.length) {
      appendJump(state);
      demo.dataset.end = String(state.end);
    }
    // A click after a completed manual step starts the next roll immediately.
    if (state.landed && (state.phase !== 'paused' || mode === 'step')) {
      state.elapsed = Math.max(state.elapsed, state.jumps[state.landed].startTime);
    }
    state.mode = mode;
    state.target = mode === 'step' ? state.landed + 1 : state.firstRepeat;
    setPhase('playing');
    if (fromStart) showLanding(0);
    if (reduceMotion.matches) {
      advanceWithoutMotion();
      return;
    }
    draw();
    previousTime = undefined;
    frame = requestAnimationFrame(animate);
  }

  add.addEventListener('click', () => startPlayback('step'));
  find.addEventListener('click', () => {
    if (state.phase === 'playing' && state.mode === 'period') {
      cancelPlayback();
      setPhase('paused');
    } else {
      startPlayback('period');
    }
  });
  stepInput.addEventListener('change', showLine);
  function updateStartOptions() {
    if (!startInput) return;
    const modulus = Number(modulusInput.value);
    const previous = Number(startInput.value || 1);
    startInput.replaceChildren(...Array.from({ length: modulus }, (_, value) => new Option(value, value)));
    startInput.disabled = !modulus;
    if (modulus) startInput.value = String(previous < modulus ? previous : 1);
  }
  modulusInput.addEventListener('change', () => {
    updateStartOptions();
    showLine();
  });
  startInput?.addEventListener('change', showLine);
  reset.addEventListener('click', showLine);
  stepInput.append(...Array.from({ length: 10 }, (_, i) => new Option((multiply ? '' : '+') + (i + 1), i + 1)));
  modulusInput.append(...Array.from({ length: 11 }, (_, i) => new Option(i + 2, i + 2)));
  stepInput.value = '2';
  modulusInput.value = twin ? '7' : '6';
  updateStartOptions();
  control('controls').hidden = false;
  figure.hidden = false;
  showLine();
  new ResizeObserver(draw).observe(canvas);
}

function setupExpandedDemo() {
  const demo = document.querySelector('#expanded-demo');
  const content = demo.querySelector('#expanded-interactive');
  const canvas = demo.querySelector('#expanded-canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const { write, stroke, dot, drawJump, drawConnection } = canvasDrawing(ctx);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const phaseLabel = demo.querySelector('#expanded-phase');
  const totalLabel = demo.querySelector('#expanded-total');
  const equation = demo.querySelector('#expanded-equation');
  const status = demo.querySelector('#expanded-status');
  const result = demo.querySelector('#expanded-result');
  const next = demo.querySelector('#expanded-next');
  const reset = demo.querySelector('#expanded-reset');
  const headers = [...demo.querySelectorAll('thead th.formula')].reverse();
  const rows = [...demo.querySelectorAll('[data-row]')].map(row => ({
    row,
    cells: [...row.cells].slice(1).reverse(),
  }));
  const base = 5;
  const modulus = 7;
  const digits = [1, 3, 4];
  const weights = digits.map((_, index) => base ** index);
  const weightRemainders = weights.map(weight => weight % modulus);
  const digitRemainders = digits.map(digit => digit % modulus);
  const products = digitRemainders.map((digit, index) => digit * weightRemainders[index]);
  const contributionRemainders = products.map(product => product % modulus);
  const totals = [];
  let total = 0;
  for (const remainder of contributionRemainders) {
    total = (total + remainder) % modulus;
    totals.push(total);
  }

  const moves = [];
  const weightSteps = weights.map((_, index) => {
    const from = weightRemainders[index - 1] ?? 1;
    return moves.push({ pass: 0, kind: 'weight', index, from, to: index === 0 ? 1 : from * (base % modulus) }) - 1;
  });
  const digitSteps = digits.map((digit, index) => moves.push({ pass: 1, kind: 'digit', index, from: 0, to: digit }) - 1);
  const contributionSteps = products.map((product, index) => {
    const from = weightRemainders[index];
    moves.push({ pass: 2, kind: 'substitute', index, from, to: from });
    return moves.push({ pass: 2, kind: 'product', index, from, to: product }) - 1;
  });
  const sumStart = moves.length;
  moves.push({ pass: 3, kind: 'start-sum', index: -1, from: 0, to: 0 });
  for (let index = 0; index < digits.length; index++) {
    const from = totals[index - 1] ?? 0;
    moves.push({ pass: 3, kind: 'sum', index, from, to: from + contributionRemainders[index] });
  }
  const rowSteps = [weightSteps, digitSteps, contributionSteps];
  const rowValues = [weightRemainders, digitRemainders, contributionRemainders];
  const passTitles = ['Находим остатки весов', 'Находим остатки цифр', 'Находим остатки вкладов', 'Накапливаем сумму'];
  const passButtons = ['Следующий шаг', 'К остаткам цифр', 'К вкладам', 'К сумме'];
  const tones = ['weights', 'digits', 'contributions', 'sum'];

  let step = 0;
  let progress = 1;
  let frame = null;

  function draw() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const { kind, index, from, to } = moves[step];
    const position = from + (to - from) * progress;
    const y = height - 60;
    const radius = Math.min(53, width * .18);
    const unit = fullTurn * radius / modulus;
    const origin = radius + 15;
    const camera = Math.max(0, origin + position * unit - width * .61);
    const onLine = (number) => point(origin + number * unit - camera, y);
    const center = point(onLine(position).x, y - radius);
    const onRim = (remainder, inset = 0) => {
      const angle = Math.PI / 2 + (position - remainder) * fullTurn / modulus;
      return point(center.x + (radius + inset) * Math.cos(angle), center.y + (radius + inset) * Math.sin(angle));
    };
    const first = Math.max(0, Math.floor((camera - origin) / unit));
    const last = Math.ceil((camera + width - origin) / unit);
    let operation;
    switch (kind) {
      case 'weight': operation = index === 0 ? 'Вес единиц — 1' : `${from} × ${base % modulus} = ${to}`; break;
      case 'digit': operation = `Цифра разряда — ${to}`; break;
      case 'substitute': operation = `Берём остаток веса ${from}`; break;
      case 'product': operation = `${digitRemainders[index]} × ${from} = ${to}`; break;
      case 'sum': operation = `${from} + ${contributionRemainders[index]} = ${to}`; break;
      default: operation = 'Начинаем с 0';
    }

    write(operation, point(width / 2, 22), theme.ink, 16, true);
    if (progress === 1 && kind !== 'substitute') write(`Остаток — ${to % modulus}`, point(width / 2, 44), theme.teal, 13, true);
    stroke([onLine(0), onLine(last)], theme.gold, 1.5);
    for (let number = first; number <= last; number++) {
      const at = onLine(number);
      if (at.x < 12 || at.x > width - 12) continue;
      const highlighted = number === from || number === to;
      stroke([point(at.x, y - 3), point(at.x, y + 6)], theme.gold, 1.1);
      write(number, point(at.x, y + 16), highlighted ? theme.teal : theme.ink, 12, highlighted);
    }
    if (from !== to) {
      drawJump(point(Math.max(-36, onLine(from).x), y + 27), point(Math.min(width + 36, onLine(to).x), y + 27), theme.teal, 1);
    }

    dot(center, radius, theme.paper, theme.gold);
    stroke([center, onRim(0, -17)], theme.pale, 1.4);
    dot(center, 2.7, theme.gold);
    if (progress === 1 && from !== to) drawConnection(from % modulus, to % modulus, 1, onRim, center, 1, true);
    const active = (progress === 1 ? to : from) % modulus;
    for (let remainder = 0; remainder < modulus; remainder++) {
      const label = onRim(remainder, -13);
      const highlighted = remainder === active;
      dot(onRim(remainder), highlighted ? 4.4 : 3.3, highlighted ? theme.teal : theme.paper, highlighted ? theme.teal : theme.gold);
      if (highlighted) dot(label, 8.5, theme.teal);
      write(remainder, label, highlighted ? theme.paper : theme.ink, 11, true);
    }
    dot(onLine(position), 4, progress === 1 ? theme.teal : theme.gold);
  }

  function colored(value, tone, mark = '') {
    return `<span class="expanded-value" data-tone="${tone}"${mark ? ` data-${mark}` : ''}>${value}</span>`;
  }

  function divisionLine(value, tone, dividend = value, mark = 'result') {
    const remainder = value % modulus;
    return `${dividend} = ${Math.floor(value / modulus)} · ${modulus} + ${colored(remainder, tone, mark)}`;
  }

  const modulo = '<span class="term">(mod 7)</span>';

  function showStep() {
    const { pass, kind, index, from, to } = moves[step];
    const settled = progress === 1;
    const complete = settled && step === moves.length - 1;
    const remainder = to % modulus;
    const tone = tones[pass];
    demo.dataset.phase = complete ? 'done' : tone;
    demo.dataset.operation = kind;
    demo.dataset.step = String(step);
    demo.dataset.moving = String(!settled);
    phaseLabel.textContent = passTitles[pass];
    const summing = step >= sumStart;
    const sumsKnown = kind === 'sum' ? index + Number(settled) : 0;
    totalLabel.toggleAttribute('data-active', summing);
    const sumTrail = [0, ...totals.slice(0, sumsKnown)].map((value, position) => {
      const source = kind === 'sum' && position === index;
      const newResult = settled && position === sumsKnown;
      return colored(value, 'sum', source ? 'source' : newResult ? 'result' : '');
    });
    totalLabel.querySelector('b').innerHTML = summing ? sumTrail.join(' → ') : '—';

    for (const [rank, header] of headers.entries()) {
      header.querySelector('[data-tone="weights"]').toggleAttribute('data-source', kind === 'weight' && rank === index);
      header.querySelector('[data-tone="digits"]').toggleAttribute('data-source', kind === 'digit' && rank === index);
    }

    for (const [rowIndex, { row, cells }] of rows.entries()) {
      row.toggleAttribute('data-active', rowIndex === pass);
      for (const [rank, cell] of cells.entries()) {
        const answerStep = rowSteps[rowIndex][rank];
        const known = step > answerStep || (step === answerStep && settled);
        const source = (kind === 'weight' && rowIndex === 0 && rank === index - 1)
          || (pass === 2 && rowIndex < 2 && rank === index)
          || (kind === 'sum' && rowIndex === 2 && rank === index);
        cell.toggleAttribute('data-source', source);
        cell.toggleAttribute('data-result', step === answerStep && settled);
        const active = rank === index && (rowIndex === pass || (summing && rowIndex === 2));
        if (active) cell.setAttribute('aria-current', 'step');
        else cell.removeAttribute('aria-current');
        cell.textContent = known ? rowValues[rowIndex][rank] : '—';
      }
    }

    if (kind === 'weight') {
      const power = colored(`5<sup>${index}</sup>`, tone, 'source');
      const expansion = index === 0 ? '' : `${colored(from, tone, 'source')} · ${colored(base, tone)} = `;
      equation.innerHTML = `<div>${power} = ${expansion}${to}</div>${settled ? `<div>${divisionLine(to, tone)}</div>` : ''}`;
      status.textContent = settled ? `Вес ${weights[index]} даёт остаток ${remainder}.` : `Чтобы получить остаток следующего веса, умножаем ${from} на 5.`;
    } else if (kind === 'digit') {
      const digit = colored(to, tone, 'source');
      equation.innerHTML = settled ? divisionLine(to, tone, digit) : `${digit} &lt; ${modulus}`;
      status.textContent = settled ? `Цифра ${to} меньше 7, поэтому её остаток равен ${remainder}.` : `Находим остаток цифры ${to}.`;
    } else if (kind === 'start-sum') {
      equation.innerHTML = `Сумма остатков = ${colored(0, tone, 'result')}`;
      status.textContent = 'Все остатки вкладов найдены. Прибавляем их справа налево, начиная с нуля.';
    } else {
      const digit = digits[index];
      const weight = weights[index];
      const weightRemainder = weightRemainders[index];
      const digitRemainder = digitRemainders[index];
      const product = products[index];
      const partial = contributionRemainders[index];
      const original = `${digit} · ${weight}`;
      const reduced = `${colored(digitRemainder, 'digits', 'source')} · ${colored(weightRemainder, 'weights', 'source')}`;
      const replacement = digit === digitRemainder && weight === weightRemainder ? '' : `<div>${original} ≡ ${reduced} ${modulo}</div>`;
      if (kind === 'substitute') {
        equation.innerHTML = `<div>${divisionLine(weight, 'weights', weight, 'source')}</div>` + (replacement || `<div>${digit} · 5<sup>${index}</sup> = ${reduced}</div>`);
        status.textContent = `Берём из первых двух строк остаток цифры ${digitRemainder} и остаток веса ${weightRemainder}.`;
      } else if (kind === 'product') {
        equation.innerHTML = replacement + `<div>${reduced} = ${product}</div>` + (settled ? `<div>${divisionLine(product, tone)}</div>` : '');
        status.textContent = settled ? `Число ${product} даёт остаток ${partial}. Это остаток вклада цифры ${digit}.`
          : `Круг катится до произведения ${product}.`;
      } else {
        const addends = `${colored(from, 'sum', 'source')} + ${colored(partial, 'contributions', 'source')}`;
        equation.innerHTML = addends + (settled ? ` ≡ ${colored(remainder, tone, 'result')} ${modulo}` : '');
        status.textContent = complete ? `Остаток числа 431 в пятеричной системе при делении на 7 равен ${remainder}.`
          : settled ? `Остаток накопленной суммы равен ${remainder}.` : `К остатку суммы ${from} прибавляем остаток вклада ${partial}.`;
      }
    }

    result.hidden = !complete;
    if (complete) {
      const contributions = contributionRemainders.map(value => colored(value, 'contributions')).join(' + ');
      result.innerHTML = `431<sub>5</sub> ≡ ${contributions} ≡ ${colored(remainder, 'sum', 'result')} ${modulo}`;
    }
    next.setAttribute('aria-disabled', String(!settled || complete));
    const nextPass = moves[step + 1]?.pass;
    next.textContent = complete ? 'Готово' : settled && nextPass !== pass ? passButtons[nextPass] : 'Следующий шаг';
    reset.disabled = step === 0;
    draw();
  }

  function advance() {
    if (frame !== null || step >= moves.length - 1) return;
    step++;
    const { from, to } = moves[step];
    if (reducedMotion.matches || from === to) {
      progress = 1;
      showStep();
      return;
    }

    progress = 0;
    showStep();
    let start;
    const duration = Math.max(900, (to - from) * 65);
    function animate(now) {
      start ??= now;
      const time = Math.min(1, (now - start) / duration);
      progress = time * time * (3 - 2 * time);
      if (time === 1) {
        frame = null;
        showStep();
      } else {
        draw();
        frame = requestAnimationFrame(animate);
      }
    }
    frame = requestAnimationFrame(animate);
  }

  next.addEventListener('click', advance);
  reset.addEventListener('click', () => {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    step = 0;
    progress = 1;
    showStep();
  });
  content.hidden = false;
  showStep();
  new ResizeObserver(draw).observe(canvas);
}

setupResidueDemo('residue-demo', 'cycle', 'addition');
setupResidueDemo('multiply-demo', 'multiply', 'multiply');
setupResidueDemo('power-demo', 'power', 'power');
setupExpandedDemo();
})();
