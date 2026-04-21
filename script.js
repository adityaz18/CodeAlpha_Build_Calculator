/* ─── State ─────────────────────────────────────────────── */
const state = {
  current:     '0',   // what's shown in the result display
  previous:    '',    // operand before the operator
  operator:    null,  // pending operator
  justEvaled:  false, // did we just press "="?
  resetNext:   false, // next digit press should clear current
};

/* ─── DOM refs ─────────────────────────────────────────────*/
const resultEl     = document.getElementById('result');
const expressionEl = document.getElementById('expression');

/* ─── Display helpers ───────────────────────────────────── */
function updateDisplay() {
  const val = state.current;
  resultEl.classList.remove('small', 'xsmall', 'error');

  if (val.length > 12)      resultEl.classList.add('xsmall');
  else if (val.length > 9)  resultEl.classList.add('small');

  resultEl.textContent = formatNumber(val);

  // Build expression string
  if (state.operator && state.previous !== '') {
    expressionEl.textContent = `${formatNumber(state.previous)} ${state.operator}`;
  } else {
    expressionEl.textContent = '';
  }
}

function formatNumber(str) {
  if (str === 'Error') return 'Error';
  if (str === 'Infinity' || str === '-Infinity') return '∞';
  const [int, dec] = str.split('.');
  const formatted = parseFloat(int).toLocaleString('en-US');
  return dec !== undefined ? `${formatted}.${dec}` : formatted;
}

function popAnimation() {
  resultEl.classList.remove('pop');
  void resultEl.offsetWidth; // reflow
  resultEl.classList.add('pop');
}

/* ─── Core logic ─────────────────────────────────────────── */
function inputDigit(digit) {
  if (state.resetNext || state.current === '0' && digit !== '.') {
    state.current   = digit;
    state.resetNext = false;
  } else {
    if (state.current.length >= 15) return; // cap length
    state.current = state.current === '0' ? digit : state.current + digit;
  }
  state.justEvaled = false;
}

function inputDecimal() {
  if (state.resetNext) { state.current = '0.'; state.resetNext = false; return; }
  if (!state.current.includes('.')) state.current += '.';
}

function handleOperator(op) {
  // If there's already a pending operator and user hasn't entered new number, just swap it
  if (state.operator && !state.resetNext && !state.justEvaled) {
    calculate();
  }

  state.previous   = state.current;
  state.operator   = op;
  state.resetNext  = true;
  state.justEvaled = false;

  highlightOp(op);
}

function calculate() {
  if (!state.operator || state.previous === '') return;

  const a = parseFloat(state.previous);
  const b = parseFloat(state.current);
  let result;

  switch (state.operator) {
    case '+': result = a + b; break;
    case '−': result = a - b; break;
    case '×': result = a * b; break;
    case '÷':
      if (b === 0) { showError(); return; }
      result = a / b;
      break;
    default: return;
  }

  // Show full expression before wiping
  expressionEl.textContent = `${formatNumber(state.previous)} ${state.operator} ${formatNumber(state.current)} =`;

  // Handle float precision
  const resultStr = parseFloat(result.toPrecision(12)).toString();

  state.current    = resultStr;
  state.previous   = '';
  state.operator   = null;
  state.resetNext  = false;
  state.justEvaled = true;

  clearHighlight();
  popAnimation();
}

function clearAll() {
  state.current    = '0';
  state.previous   = '';
  state.operator   = null;
  state.resetNext  = false;
  state.justEvaled = false;
  clearHighlight();
  resultEl.classList.remove('error');
}

function toggleSign() {
  if (state.current === '0' || state.current === 'Error') return;
  state.current = state.current.startsWith('-')
    ? state.current.slice(1)
    : '-' + state.current;
}

function applyPercent() {
  const val = parseFloat(state.current);
  if (isNaN(val)) return;
  // If there's a pending operator, treat as percentage of previous
  if (state.operator && state.previous !== '') {
    state.current = String(parseFloat(state.previous) * val / 100);
  } else {
    state.current = String(val / 100);
  }
}

function showError() {
  state.current    = 'Error';
  state.previous   = '';
  state.operator   = null;
  state.resetNext  = true;
  state.justEvaled = false;
  resultEl.classList.add('error');
  clearHighlight();
}

/* ─── Operator highlight ─────────────────────────────────── */
function highlightOp(op) {
  clearHighlight();
  document.querySelectorAll('.btn.op').forEach(btn => {
    if (btn.dataset.value === op) btn.classList.add('active');
  });
}

function clearHighlight() {
  document.querySelectorAll('.btn.op').forEach(b => b.classList.remove('active'));
}

/* ─── Button clicks ──────────────────────────────────────── */
document.querySelector('.keypad').addEventListener('click', e => {
  const btn = e.target.closest('.btn');
  if (!btn) return;

  addRipple(btn, e);

  const { action, value } = btn.dataset;
  dispatch(action, value);
  updateDisplay();
});

function dispatch(action, value) {
  switch (action) {
    case 'digit':    inputDigit(value); break;
    case 'decimal':  inputDecimal();     break;
    case 'operator': handleOperator(value); break;
    case 'equals':   calculate();        break;
    case 'clear':    clearAll();         break;
    case 'sign':     toggleSign();       break;
    case 'percent':  applyPercent();     break;
  }
}

/* ─── Ripple effect ──────────────────────────────────────── */
function addRipple(btn, e) {
  const rect   = btn.getBoundingClientRect();
  const size   = Math.max(rect.width, rect.height);
  const x      = e.clientX - rect.left  - size / 2;
  const y      = e.clientY - rect.top   - size / 2;
  const ripple = document.createElement('span');
  ripple.className = 'ripple';
  ripple.style.cssText = `width:${size}px;height:${size}px;left:${x}px;top:${y}px`;
  btn.appendChild(ripple);
  ripple.addEventListener('animationend', () => ripple.remove());
}

/* ─── Keyboard support ───────────────────────────────────── */
const keyMap = {
  '0':'digit:0','1':'digit:1','2':'digit:2','3':'digit:3',
  '4':'digit:4','5':'digit:5','6':'digit:6','7':'digit:7',
  '8':'digit:8','9':'digit:9',
  '.':'decimal', ',':'decimal',
  '+':'operator:+', '-':'operator:−',
  '*':'operator:×', '/':'operator:÷',
  'Enter':'equals', '=':'equals',
  'Escape':'clear', 'Backspace':'backspace',
  '%':'percent',
};

document.addEventListener('keydown', e => {
  // Don't steal events when user is typing elsewhere
  if (e.target !== document.body && e.target.tagName !== 'BODY') return;

  const mapped = keyMap[e.key];
  if (!mapped) return;
  e.preventDefault();

  if (mapped === 'backspace') { handleBackspace(); updateDisplay(); return; }

  const [action, value] = mapped.split(':');
  dispatch(action, value);

  // Visual feedback: briefly highlight the matching button
  const selector = value
    ? `[data-action="${action}"][data-value="${value}"]`
    : `[data-action="${action}"]`;
  const btn = document.querySelector(selector);
  if (btn) { btn.classList.add('key-press'); setTimeout(() => btn.classList.remove('key-press'), 120); }

  updateDisplay();
});

function handleBackspace() {
  if (state.resetNext || state.justEvaled) return;
  state.current = state.current.length > 1
    ? state.current.slice(0, -1)
    : '0';
}

// Minimal style for keyboard press flash
const style = document.createElement('style');
style.textContent = `.btn.key-press { filter: brightness(1.35); }`;
document.head.appendChild(style);

/* ─── Init ───────────────────────────────────────────────── */
updateDisplay();
