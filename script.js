/* Enhanced calculator logic */
(function () {
  "use strict";

  const resultEl = document.getElementById("result");
  const historyEl = document.getElementById("history");
  const historyListEl = document.getElementById("history-list");
  const calcEl = document.getElementById("calc");
  const indicatorsEl = document.getElementById("indicators");
  const angleBtn = document.getElementById("angle-btn");
  const modeStandardBtn = document.getElementById("mode-standard");
  const modeScientificBtn = document.getElementById("mode-scientific");
  const clearHistoryBtn = document.getElementById("clear-history");
  const themeToggleBtn = document.getElementById("theme-toggle");
  const themeIcon = document.getElementById("theme-icon");
  const toastEl = document.getElementById("toast");
  const appEl = (typeof document.querySelector === "function")
    ? document.querySelector(".app")
    : null;

  const MAX_DIGITS = 14;
  const MAX_HISTORY = 50;

  // ----- State -----
  let current = "0";      // value being typed
  let previous = null;    // stored operand
  let operator = null;    // pending operator
  let justEvaluated = false;
  let operandStarted = false; // user is mid-typing the current operand
  let historyText = "\u00A0";

  // Memory (single slot)
  let memory = 0;
  let hasMemory = false;

  // Angle unit for trig: 'deg' or 'rad'
  let angleMode = "deg";

  // Theme (safe in non-browser contexts)
  let theme = "dark";
  try {
    const stored = (typeof localStorage !== "undefined") && localStorage.getItem("calc-theme");
    if (stored === "light" || stored === "dark") theme = stored;
  } catch (_) { /* ignore */ }
  // Respect OS-level light/dark preference if no explicit storage
  if (theme === "dark" && typeof window !== "undefined" && window.matchMedia) {
    const mq = window.matchMedia("(prefers-color-scheme: light)");
    if (!mq.matches) theme = "dark";
    else theme = "light";
  }

  // Running history list (newest last)
  const history = [];

  // ----- Helpers -----

  function formatNumber(value) {
    if (value === "Error") return "Error";
    const num = Number(value);
    if (!isFinite(num)) return "Error";
    // Use enough precision to round-trip, then trim trailing zeros.
    return String(parseFloat(num.toPrecision(14)));
  }

  function operatorSymbol(op) {
    return { "+": "+", "-": "−", "*": "×", "/": "÷", "^": "^" }[op] || op;
  }

  function resetAll() {
    current = "0";
    previous = null;
    operator = null;
    justEvaluated = false;
    operandStarted = false;
    historyText = "\u00A0";
  }

  function flashResult() {
    resultEl.classList.remove("flash");
    if (typeof resultEl.offsetWidth === "number") {
      // Force reflow so the animation restarts on consecutive updates
      void resultEl.offsetWidth;
    }
    resultEl.classList.add("flash");
  }

  function updateDisplay() {
    resultEl.textContent = formatNumber(current);
    resultEl.classList.toggle("error", current === "Error");
    historyEl.textContent = historyText;
    const tags = [];
    if (angleMode === "rad") tags.push("RAD");
    if (hasMemory) tags.push("M");
    indicatorsEl.textContent = tags.join(" ");
    angleBtn.textContent = angleMode === "deg" ? "DEG" : "RAD";
    if (appEl) {
      appEl.dataset.angle = angleMode;
      appEl.dataset.mem = hasMemory ? "1" : "0";
    }
  }

  function setError(message) {
    current = "Error";
    previous = null;
    operator = null;
    justEvaluated = false;
    historyText = message;
  }

  // Add an entry to the visible history list
  function pushHistoryEntry(expression, result) {
    if (expression === undefined || result === undefined) return;
    history.push({ expression, result });
    if (history.length > MAX_HISTORY) history.shift();
    renderHistory();
  }

  // Render history list using a DocumentFragment for batched DOM updates
  function renderHistory() {
    const frag = document.createDocumentFragment();
    for (let i = 0; i < history.length; i++) {
      const entry = history[i];
      const li = document.createElement("li");
      li.className = "history-entry";
      li.title = "Click to reuse result";
      const expr = escapeHtml(entry.expression);
      const res = escapeHtml(entry.result);
      li.innerHTML =
        '<span class="h-expr">' + expr + '</span>' +
        '<span class="h-eq">=</span>' +
        '<span class="h-res">' + res + '</span>';
      li.addEventListener("click", () => {
        current = formatNumber(entry.result);
        previous = null;
        operator = null;
        justEvaluated = false;
        operandStarted = true;
        historyText = "\u00A0";
        updateDisplay();
      }, { passive: true });
      frag.appendChild(li);
    }
    historyListEl.replaceChildren(frag);
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add("show");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => toastEl.classList.remove("show"), 1600);
  }

  async function copyResult() {
    const text = formatNumber(current);
    if (text === "Error") return;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }
      showToast(`Copied ${text}`);
    } catch (_) {
      showToast("Copy failed");
    }
  }

  // ----- Core actions -----

  function inputDigit(digit) {
    if (current === "Error") resetAll();
    if (justEvaluated) {
      resetAll();
    } else if (operator !== null && !operandStarted) {
      current = "0";
    }
    operandStarted = true;
    if (current.replace(/[-.]/g, "").length >= MAX_DIGITS) return;
    current = current === "0" ? digit : current + digit;
  }

  function inputDecimal() {
    if (current === "Error") resetAll();
    if (justEvaluated) {
      resetAll();
    } else if (operator !== null && !operandStarted) {
      current = "0";
    }
    operandStarted = true;
    if (!current.includes(".")) current += ".";
  }

  function setOperator(op) {
    if (current === "Error") resetAll();
    if (current === "0" && previous === null && op !== "-") return;
    // Allow starting a negative number when previous is null
    if (current === "0" && previous === null && op === "-") {
      current = "-";
      operandStarted = true;
      return;
    }
    // Avoid replacing a leading minus with another operator
    if (current === "-") return;

    // If user hasn't started typing the second operand, just swap operator
    if (previous !== null && operator !== null && !operandStarted) {
      operator = op;
      historyText = `${formatNumber(previous)} ${operatorSymbol(operator)}`;
      return;
    }

    if (previous !== null && operator !== null && operandStarted) {
      calculate(true);
    }
    previous = current;
    operator = op;
    justEvaluated = false;
    operandStarted = false;
    historyText = `${formatNumber(previous)} ${operatorSymbol(operator)}`;
  }

  function calculate(silent) {
    if (previous === null || operator === null) return;

    const a = Number(previous);
    const b = Number(current);
    let result;

    switch (operator) {
      case "+": result = a + b; break;
      case "-": result = a - b; break;
      case "*": result = a * b; break;
      case "/":
        if (b === 0) {
          historyText = "Cannot divide by zero";
          pushHistoryEntry(
            `${formatNumber(previous)} ${operatorSymbol(operator)} ${formatNumber(current)}`,
            "Error"
          );
          current = "Error";
          previous = null;
          operator = null;
          operandStarted = false;
          justEvaluated = false;
          return;
        }
        result = a / b;
        break;
      case "^": result = Math.pow(a, b); break;
      default: return;
    }

    const expr =
      `${formatNumber(previous)} ${operatorSymbol(operator)} ${formatNumber(current)}`;

    if (!isFinite(result)) {
      setError("Math error");
      pushHistoryEntry(expr, "Error");
      return;
    }

    historyText = `${expr} =`;
    current = formatNumber(result);
    previous = null;
    operator = null;
    operandStarted = false;
    justEvaluated = true;
    flashResult();
    if (!silent) pushHistoryEntry(expr, current);
  }

  function toggleSign() {
    if (current === "0" || current === "Error") return;
    // If user just typed "-" alone, treat toggle as cancel
    if (current === "-") {
      current = "0";
      return;
    }
    current = current.startsWith("-") ? current.slice(1) : "-" + current;
  }

  function percent() {
    if (current === "Error") return;
    const v = Number(current) / 100;
    if (!isFinite(v)) {
      setError("Math error");
      return;
    }
    current = formatNumber(v);
  }

  function backspace() {
    if (justEvaluated || current === "Error") {
      resetAll();
      return;
    }
    if (current.length > 1) {
      current = current.slice(0, -1);
      if (current === "-") current = "0";
    } else {
      current = "0";
    }
  }

  // ----- Scientific actions -----

  function toRadians(n) {
    return angleMode === "deg" ? (n * Math.PI) / 180 : n;
  }
  function fromRadians(n) {
    return angleMode === "deg" ? (n * 180) / Math.PI : n;
  }

  function applyUnary(name, label) {
    if (current === "Error") return;
    const x = Number(current);
    let out;

    switch (name) {
      case "sin":  out = Math.sin(toRadians(x)); break;
      case "cos":  out = Math.cos(toRadians(x)); break;
      case "tan":  out = Math.tan(toRadians(x)); break;
      case "asin":
        if (x < -1 || x > 1) { setError("Invalid input"); return; }
        out = fromRadians(Math.asin(x)); break;
      case "acos":
        if (x < -1 || x > 1) { setError("Invalid input"); return; }
        out = fromRadians(Math.acos(x)); break;
      case "atan": out = fromRadians(Math.atan(x)); break;
      case "square": out = x * x; break;
      case "sqrt":
        if (x < 0) { setError("Invalid input"); return; }
        out = Math.sqrt(x);
        break;
      case "ln":
        if (x <= 0) { setError("Invalid input"); return; }
        out = Math.log(x);
        break;
      case "log":
        if (x <= 0) { setError("Invalid input"); return; }
        out = Math.log10(x);
        break;
      case "recip":
        if (x === 0) { setError("Cannot divide by zero"); return; }
        out = 1 / x;
        break;
      case "factorial":
        out = factorial(x);
        if (out === null) { setError("Invalid input"); return; }
        break;
      default: return;
    }

    if (!isFinite(out)) { setError("Math error"); return; }

    const expr = `${label}(${formatNumber(x)})`;
    historyText = `${expr} =`;
    current = formatNumber(out);
    previous = null;
    operator = null;
    justEvaluated = true;
    flashResult();
    pushHistoryEntry(expr, current);
  }

  function factorial(x) {
    if (x < 0 || x !== Math.floor(x)) return null;
    if (x > 170) return Infinity; // overflow guard
    let r = 1;
    for (let i = 2; i <= x; i++) r *= i;
    return r;
  }

  function inputConstant(name) {
    if (current === "Error") resetAll();
    const v = name === "pi" ? Math.PI : Math.E;
    current = formatNumber(v);
    justEvaluated = false;
  }

  function toggleAngleMode() {
    angleMode = angleMode === "deg" ? "rad" : "deg";
  }

  // ----- Memory -----

  function memoryOp(op) {
    if (current === "Error") return;
    const v = Number(current);
    switch (op) {
      case "mc": memory = 0; hasMemory = false; break;
      case "mr":
        if (!hasMemory) return;
        current = formatNumber(memory);
        justEvaluated = false;
        break;
      case "mplus":
        memory += v;
        hasMemory = true;
        justEvaluated = false;
        break;
      case "mminus":
        memory -= v;
        hasMemory = true;
        justEvaluated = false;
        break;
    }
  }

  // ----- Input dispatcher -----

  function handleInput(value, action) {
    if (action) {
      switch (action) {
        case "clear": resetAll(); break;
        case "sign": toggleSign(); break;
        case "percent": percent(); break;
        case "backspace": backspace(); break;
        case "equals": calculate(); break;
        case "angle": toggleAngleMode(); break;
        case "sin": applyUnary("sin", "sin"); break;
        case "cos": applyUnary("cos", "cos"); break;
        case "tan": applyUnary("tan", "tan"); break;
        case "asin": applyUnary("asin", "asin"); break;
        case "acos": applyUnary("acos", "acos"); break;
        case "atan": applyUnary("atan", "atan"); break;
        case "square": applyUnary("square", "sq"); break;
        case "sqrt": applyUnary("sqrt", "√"); break;
        case "ln": applyUnary("ln", "ln"); break;
        case "log": applyUnary("log", "log"); break;
        case "factorial": applyUnary("factorial", "fact"); break;
        case "recip": applyUnary("recip", "1/"); break;
        case "pi": inputConstant("pi"); break;
        case "e": inputConstant("e"); break;
        case "pow": setOperator("^"); break;
        case "copy": copyResult(); return; // skip updateDisplay side effects
        case "mc": case "mr": case "mplus": case "mminus":
          memoryOp(action); break;
      }
    } else if (value) {
      if (value === ".") inputDecimal();
      else if (["+", "-", "*", "/", "^"].includes(value)) setOperator(value);
      else inputDigit(value);
    }
    updateDisplay();
  }

  // ----- Mode switching -----

  function setMode(mode) {
    if (mode === "scientific") {
      calcEl.classList.remove("mode-standard");
      calcEl.classList.add("mode-scientific");
      modeStandardBtn.classList.remove("active");
      modeStandardBtn.setAttribute("aria-selected", "false");
      modeScientificBtn.classList.add("active");
      modeScientificBtn.setAttribute("aria-selected", "true");
    } else {
      calcEl.classList.remove("mode-scientific");
      calcEl.classList.add("mode-standard");
      modeScientificBtn.classList.remove("active");
      modeScientificBtn.setAttribute("aria-selected", "false");
      modeStandardBtn.classList.add("active");
      modeStandardBtn.setAttribute("aria-selected", "true");
    }
  }

  // ----- Theme switching -----

  function applyTheme(next) {
    theme = next === "light" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", theme);
    if (themeIcon) {
      // Sun icon for light, moon icon for dark
      themeIcon.innerHTML = theme === "light"
        ? '<circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"></path>'
        : '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>';
    }
    try { if (typeof localStorage !== "undefined") localStorage.setItem("calc-theme", theme); } catch (_) {}
  }

  modeStandardBtn.addEventListener("click", () => setMode("standard"));
  modeScientificBtn.addEventListener("click", () => setMode("scientific"));

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener("click", () => {
      applyTheme(theme === "dark" ? "light" : "dark");
    });
  }

  clearHistoryBtn.addEventListener("click", () => {
    history.length = 0;
    renderHistory();
    showToast("History cleared");
  });

  // ----- Event wiring -----

  // Delegate clicks to the calculator shell so we attach one listener instead
  // of N (faster setup, fewer retained closures, smoother first interactions).
  if (calcEl && typeof calcEl.addEventListener === "function") {
    calcEl.addEventListener("click", (event) => {
      const target = event.target;
      if (!target || typeof target.closest !== "function") return;
      const key = target.closest(".key");
      if (!key || (typeof calcEl.contains === "function" && !calcEl.contains(key))) return;
      handleInput(key.dataset.value, key.dataset.action);
    });
  } else {
    // Fallback for non-DOM test harness: attach per-key listeners.
    (typeof document.querySelectorAll === "function" ? document.querySelectorAll(".key") : [])
      .forEach((key) => {
        key.addEventListener("click", () => {
          handleInput(key.dataset.value, key.dataset.action);
        });
      });
  }

  // Keyboard support
  document.addEventListener("keydown", (event) => {
    const { key } = event;
    // Ignore key combos with modifiers
    if (event.ctrlKey || event.metaKey || event.altKey) return;

    if (/^[0-9]$/.test(key)) handleInput(key, null);
    else if (key === ".") handleInput(".", null);
    else if (["+", "-", "*", "/"].includes(key)) handleInput(key, null);
    else if (key === "^") handleInput("^", null);
    else if (key === "Enter" || key === "=") {
      event.preventDefault();
      handleInput(null, "equals");
    } else if (key === "Backspace") handleInput(null, "backspace");
    else if (key === "Escape") handleInput(null, "clear");
    else if (key === "%") handleInput(null, "percent");
    // Scientific shortcuts
    else if (key === "r") handleInput(null, "sqrt");
    else if (key === "s") handleInput(null, "square");
    else if (key === "p") handleInput(null, "pi");
    else if (key === "l") handleInput(null, "ln");
    else if (key === "g") handleInput(null, "log");
    else if (key === "!") handleInput(null, "factorial");
    else if (key === "i") handleInput(null, "recip");
    else if (key === "c") handleInput(null, "copy");
    else if (key === "E") handleInput(null, "e");
    else if (key === "m") handleInput(null, "angle");
  });

  // Initial paint
  applyTheme(theme);
  updateDisplay();
})();