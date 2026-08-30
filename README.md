# Simple Calculator Website

A clean, responsive calculator built with plain **HTML, CSS, and JavaScript** — no frameworks, no dependencies.

## Features

- Basic arithmetic: addition, subtraction, multiplication, division
- Clear (AC), backspace, sign toggle (±), and percent (%)
- Chain calculations (e.g. `2 + 3 × 4`)
- Keyboard support (digits, `+ − * /`, `Enter`, `Backspace`, `Esc`, `%`)
- Handles divide-by-zero and very large/small numbers gracefully
- Fully responsive — works on mobile and desktop

## How to Run

Open `index.html` in any browser, or serve it locally:

```bash
python3 -m http.server 8000
```

Then visit: http://localhost:8000

## Project Structure

```
├── index.html   # Markup
├── styles.css   # Styling (dark, responsive layout)
└── script.js    # Calculator logic
```
