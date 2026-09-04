# Calculator — Professional Edition

A polished, responsive calculator web app built with **plain HTML, CSS, and
JavaScript** — no frameworks, no build step, no dependencies. It runs by
opening a single file in any modern browser.

The app ships with both a **Standard** and a **Scientific** mode, a **memory
bank**, a **calculation history panel**, and **light/dark themes**.

---

## Table of Contents

- [Features](#features)
- [Demo / Quick Start](#demo--quick-start)
- [Project Structure](#project-structure)
- [How It Works](#how-it-works)
- [Keyboard Shortcuts](#keyboard-shortcuts)
- [Running the Tests](#running-the-tests)
- [Accessibility](#accessibility)
- [Browser Support](#browser-support)
- [License](#license)

---

## Features

### Standard mode
- Basic arithmetic: `+`, `−`, `×`, `÷`, and power `x^y`
- Decimal input with double-decimal protection
- `AC` (clear), `⌫` (backspace), `±` (sign toggle), `%` (percent)
- Chain calculations: `2 + 3 × 4` evaluates left-to-right as you type
- Friendly handling of divide-by-zero and overflow (displays `Error`)
- Smart float formatting — `0.1 + 0.2` shows as `0.3` (no IEEE-754 noise)

### Scientific mode
- Trigonometry: `sin`, `cos`, `tan` and their inverses `asin`, `acos`, `atan`
- Angle mode toggle between **DEG** and **RAD** (indicator shown in display)
- `π` and `e` constants
- `x²`, `√x`, `1/x`, `x^y`
- Natural log (`ln`) and base-10 log (`log`)
- Factorial `n!` (up to `170!`, overflow guarded)

### Memory
- Single-slot memory with `MC`, `MR`, `M+`, `M−`
- An `M` indicator in the display when memory is non-empty

### History
- Side panel that records the last **50** expressions
- Click any entry to reuse its result as the new starting value
- One-click **Clear** button

### Theming
- Dark (default) and Light themes
- Theme preference is persisted in `localStorage`
- Subtle gradient backgrounds, glass-style shell, smooth focus rings

---

## Demo / Quick Start

This is a static site — no install required.

**Option 1 — open the file directly**

Double-click `index.html` (or open it from your browser's File menu).

**Option 2 — serve it locally** (recommended; lets `localStorage` work
reliably and avoids any `file://` quirks):

```bash
# Python 3
python3 -m http.server 8000

# Node.js (if you have npx)
npx --yes http-server -p 8000
```

Then visit <http://localhost:8000>.

---

## Project Structure

```
.
├── index.html      # Markup: header, display, keypad, history panel
├── styles.css      # Design system (CSS variables), layout, themes
├── script.js       # Calculator engine + UI bindings (IIFE)
├── test.js         # Headless DOM test harness (Node.js)
├── debug.js        # Tiny script for ad‑hoc debugging in Node
└── README.md       # You are here
```

### File responsibilities

| File          | What it does                                                                 |
|---------------|------------------------------------------------------------------------------|
| `index.html`  | Defines the DOM: mode tabs, theme toggle, display, memory/sci rows, keypad, history list. Adds proper ARIA roles, `meta theme-color`, and a viewport meta. |
| `styles.css`  | Two-theming system using CSS custom properties on `:root` and `[data-theme="light"]`. Includes responsive layout, focus rings, and a `prefers-reduced-motion` fallback. |
| `script.js`   | Self-contained calculator engine wrapped in an IIFE. Maintains state (`current`, `previous`, `operator`, `memory`, `angleMode`, `theme`), handles input via a single delegated click listener, and provides keyboard support. |
| `test.js`     | Stubs the DOM in `globalThis`, loads `script.js` through `vm.runInThisContext`, then drives the calculator and asserts the display/history strings. |
| `debug.js`    | Minimal scratch harness for inspecting individual keystrokes in the terminal. |

---

## How It Works

### State model

The calculator uses a small, explicit state machine rather than parsing a
full expression string:

```js
let current      = "0";   // the operand being typed (as a string)
let previous     = null;  // left-hand operand for a pending op
let operator     = null;  // pending operator
let justEvaluated = false;
let operandStarted = false;
let memory       = 0;
let hasMemory    = false;
let angleMode    = "deg"; // or "rad"
let theme        = "dark"; // or "light"
```

`current` is kept as a string while the user is typing (so leading zeros,
the lone `-` from a sign toggle, and the decimal point all behave
naturally) and is only converted to a `Number` when an operator is applied.

### Numeric formatting

```js
function formatNumber(value) {
  const num = Number(value);
  if (!isFinite(num)) return "Error";
  return String(parseFloat(num.toPrecision(14)));
}
```

`Number.prototype.toPrecision(14)` keeps enough significant digits to
round-trip IEEE-754 doubles, and `parseFloat` then strips trailing zeros —
so `0.1 + 0.2` cleanly renders as `0.3`.

### Input dispatch

A single delegated `click` listener is attached to the calculator shell:

```js
calcEl.addEventListener("click", (event) => {
  const key = event.target.closest(".key");
  if (!key) return;
  handleInput(key.dataset.value, key.dataset.action);
});
```

Each `.key` carries either `data-value` (a digit, `.`, or an operator
symbol) or `data-action` (e.g. `clear`, `equals`, `sin`, `mplus`). The
central `handleInput` function routes them to the right primitive.

### Event delegation vs. per-key listeners

The fallback branch in `script.js` attaches per-key listeners, which keeps
the engine testable in non-browser environments where `closest()` may not
exist.

---

## Keyboard Shortcuts

| Key                       | Action                                  |
|---------------------------|-----------------------------------------|
| `0` – `9`                 | Digit                                   |
| `.`                       | Decimal point                           |
| `+` `-` `*` `/` `^`       | Operators                               |
| `Enter` or `=`            | Evaluate                                |
| `Backspace`               | Delete last digit                       |
| `Escape`                  | All Clear (`AC`)                        |
| `%`                       | Percent                                 |
| `r`                       | `√x` (sqrt)                             |
| `s`                       | `x²` (square)                           |
| `p`                       | `π`                                     |
| `E`                       | `e`                                     |
| `l`                       | `ln` (natural log)                      |
| `g`                       | `log` (base-10 log)                     |
| `!`                       | `n!` (factorial)                        |
| `i`                       | `1/x` (reciprocal)                      |
| `c`                       | Copy current result to clipboard        |
| `m`                       | Toggle DEG / RAD                        |

The hint footer inside the app reflects the same set of shortcuts.

---

## Running the Tests

The repo ships with a headless test harness in `test.js`. It stubs a
minimal DOM, loads `script.js` into the current Node context with
`vm.runInThisContext`, and asserts display/output strings.

```bash
node test.js
```

Expected output ends with a line like:

```
32 passed, 0 failed
```

You can also run the smaller ad-hoc probe:

```bash
node debug.js
```

It types `0.1 + 0.2 =` and prints the display + history line at each step.

---

## Accessibility

- Semantic landmarks: `<main role="application">`, `<header>`, `<section>`
- `aria-label`s on the calculator shell, history panel, and theme toggle
- Mode-switch buttons use `role="tablist"` / `role="tab"` with
  `aria-selected`
- Display is an `<output>` element; mode/state badges live in an
  `aria-live="polite"` region
- Visible focus rings; honors `prefers-reduced-motion` for the result
  flash animation

---

## Browser Support

Tested against evergreen Chromium, Firefox, and Safari. The only modern
APIs used are:

- `navigator.clipboard.writeText` (with a `document.execCommand("copy")`
  fallback for older browsers)
- `localStorage` (wrapped in `try`/`catch` so private-mode failures
  don't break the app)
- CSS custom properties and `prefers-reduced-motion`

---

## License

Released under the MIT License. See `LICENSE` if present, otherwise the
standard MIT terms apply.