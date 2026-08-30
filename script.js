/* Simple calculator logic */
(function () {
  "use strict";

  const resultEl = document.getElementById("result");
  const historyEl = document.getElementById("history");

  const MAX_DIGITS = 14;

  let current = "0"; // value being typed
  let previous = null; // stored operand
  let operator = null; // pending operator
  let justEvaluated = false; // last action was "="
  let historyText = "\u00A0"; // keeps the display line height stable

  /* ---------- Helpers ---------- */

  function formatNumber(value) {
    if (value === "Error") return "Error";

    const num = Number(value);
    if (!isFinite(num)) return "Error";

    // Round to avoid floating point noise (e.g. 0.1 + 0.2)
    return String(parseFloat(num.toPrecision(12)));
  }

  function operatorSymbol(op) {
    return { "+": "+", "-": "−", "*": "×", "/": "÷" }[op] || op;
  }

  function resetAll() {
    current = "0";
    previous = null;
    operator = null;
    justEvaluated = false;
    historyText = "\u00A0";
  }

  function updateDisplay() {
    resultEl.textContent = formatNumber(current);
    historyEl.textContent = historyText;
  }

  /* ---------- Actions ---------- */

  function inputDigit(digit) {
    if (current === "Error") resetAll();

    if (justEvaluated) {
      resetAll(); // starting a fresh calculation after "="
    } else if (operator !== null) {
      current = "0"; // typing a new operand after an operator
    }

    if (current.replace(/[-.]/g, "").length >= MAX_DIGITS) return;

    current = current === "0" ? digit : current + digit;
  }

  function inputDecimal() {
    if (current === "Error") resetAll();

    if (justEvaluated) {
      resetAll(); // starting a fresh calculation after "="
    } else if (operator !== null) {
      current = "0"; // typing a new operand after an operator
    }

    if (!current.includes(".")) current += ".";
  }

  function setOperator(op) {
    if (current === "Error") resetAll();

    // Nothing to operate on yet (e.g. "0 +")
    if (current === "0" && previous === null) return;

    // Chain: 2 + 3 + → shows 5 first
    if (previous !== null && operator !== null && !justEvaluated) {
      calculate();
    }

    previous = current;
    operator = op;
    justEvaluated = false;
    historyText = `${formatNumber(previous)} ${operatorSymbol(operator)}`;
  }

  function calculate() {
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
          current = "Error";
          previous = null;
          operator = null;
          justEvaluated = false;
          return;
        }
        result = a / b;
        break;
      default:
        return;
    }

    historyText =
      `${formatNumber(previous)} ${operatorSymbol(operator)} ${formatNumber(current)} =`;

    current = formatNumber(result);
    previous = null;
    operator = null;
    justEvaluated = true;
  }

  function toggleSign() {
    if (current === "0" || current === "Error") return;
    current = current.startsWith("-") ? current.slice(1) : "-" + current;
  }

  function percent() {
    if (current === "Error") return;
    current = formatNumber(Number(current) / 100);
  }

  function backspace() {
    if (justEvaluated || current === "Error") {
      resetAll();
      return;
    }
    current = current.length > 1 ? current.slice(0, -1) : "0";
  }

  /* ---------- Event wiring ---------- */

  function handleInput(value, action) {
    if (action) {
      if (action === "clear") resetAll();
      else if (action === "sign") toggleSign();
      else if (action === "percent") percent();
      else if (action === "backspace") backspace();
      else if (action === "equals") calculate();
    } else if (value) {
      if (value === ".") inputDecimal();
      else if (["+", "-", "*", "/"].includes(value)) setOperator(value);
      else inputDigit(value);
    }
    updateDisplay();
  }

  document.querySelectorAll(".key").forEach((key) => {
    key.addEventListener("click", () => {
      handleInput(key.dataset.value, key.dataset.action);
    });
  });

  // Keyboard support
  document.addEventListener("keydown", (event) => {
    const { key } = event;

    if (/^[0-9]$/.test(key)) handleInput(key, null);
    else if (key === ".") handleInput(".", null);
    else if (["+", "-", "*", "/"].includes(key)) handleInput(key, null);
    else if (key === "Enter" || key === "=") {
      event.preventDefault();
      handleInput(null, "equals");
    } else if (key === "Backspace") handleInput(null, "backspace");
    else if (key === "Escape") handleInput(null, "clear");
    else if (key === "%") handleInput(null, "percent");
  });

  updateDisplay();
})();
