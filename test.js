// Test harness: stubs the DOM and runs script.js logic headlessly
const fs = require("fs");
const vm = require("vm");

const elements = {
  result: { textContent: "", classList: { add(){}, remove(){}, toggle(){} }, offsetWidth: 0 },
  history: { textContent: "" },
  indicators: { textContent: "" },
  "history-list": {
    innerHTML: "",
    appendChild(el) { this.innerHTML += (el.outerHTML || ""); },
    replaceChildren(frag) {
      this.innerHTML = (frag && frag.children ? frag.children : []).map(c => c.outerHTML || "").join("");
    },
  },
  calc: { classList: { _set: new Set(), add(c){this._set.add(c);}, remove(c){this._set.delete(c);} } },
  "mem-indicator": { hidden: true },
  "angle-btn": { textContent: "DEG" },
  "mode-standard": { classList: { add(){}, remove(){} }, setAttribute(){}, addEventListener(){} },
  "mode-scientific": { classList: { add(){}, remove(){} }, setAttribute(){}, addEventListener(){} },
  "clear-history": { addEventListener(){} },
  "theme-toggle": { addEventListener(){} },
  "theme-icon": { innerHTML: "" },
  toast: { textContent: "", classList: { add(){}, remove(){} } },
};

// Buttons including new memory + scientific keys
const buttonData = [
  // Mode switch
  { value: null, action: "_mode-std" },
  { value: null, action: "_mode-sci" },
  // Memory row
  { value: null, action: "mc" },
  { value: null, action: "mr" },
  { value: null, action: "mplus" },
  { value: null, action: "mminus" },
  // Scientific row
  { value: null, action: "sin" }, { value: null, action: "cos" },
  { value: null, action: "tan" }, { value: null, action: "angle" },
  { value: null, action: "asin" }, { value: null, action: "acos" },
  { value: null, action: "atan" }, { value: null, action: "pi" },
  { value: null, action: "e" }, { value: null, action: "square" },
  { value: null, action: "sqrt" }, { value: null, action: "pow" },
  { value: null, action: "ln" }, { value: null, action: "log" },
  { value: null, action: "factorial" }, { value: null, action: "recip" },
  // Standard keypad
  { value: null, action: "clear" }, { value: null, action: "sign" },
  { value: null, action: "percent" }, { value: "/" },
  { value: "7" }, { value: "8" }, { value: "9" }, { value: "*" },
  { value: "4" }, { value: "5" }, { value: "6" }, { value: "-" },
  { value: "1" }, { value: "2" }, { value: "3" }, { value: "+" },
  { value: "0" }, { value: "." }, { value: null, action: "backspace" },
  { value: null, action: "equals" },
];

let keyHandler = null;

global.document = {
  getElementById: (id) => elements[id],
  documentElement: {
    setAttribute() {},
    getAttribute() { return null; },
  },
  querySelectorAll: () =>
    buttonData.map((dataset) => ({
      dataset,
      addEventListener: (_evt, cb) => { dataset._click = cb; },
    })),
  addEventListener: (_evt, cb) => { keyHandler = cb; },
  createElement: (tag) => {
    const el = {
      tagName: tag.toUpperCase(),
      className: "",
      children: [],
      _html: "",
      addEventListener() {},
      set innerHTML(v) { this._html = v; },
      get innerHTML() { return this._html; },
      get outerHTML() {
        const cls = this.className ? ` class="${this.className}"` : "";
        return `<${this.tagName}${cls}>${this._html}</${this.tagName}>`;
      },
      appendChild(child) { this.children.push(child); this._html += child.outerHTML; },
    };
    return el;
  },
  body: { appendChild() {}, removeChild() {} },
  execCommand() {},
  createDocumentFragment: () => ({
    children: [],
    appendChild(child) { this.children.push(child); },
  }),
};

vm.runInThisContext(fs.readFileSync("script.js", "utf8"), { filename: "script.js" });

// Provide a clipboard fallback in case navigator.clipboard is missing in the sandbox
global.navigator = { clipboard: { writeText: async (t) => { global._lastCopy = t; } } };
global.localStorage = { _store: {}, getItem(k){return this._store[k]||null;}, setItem(k,v){this._store[k]=v;} };

// Helpers
const press = (label) => {
  const mappings = { "=": "equals", "%": "percent" };
  const target = mappings[label] || label;
  const i = buttonData.findIndex(
    (d) => d.value === target || d.action === target
  );
  if (i === -1) throw new Error(`No button for ${label}`);
  buttonData[i]._click();
};
const type = (str) => [...str].forEach(press);
const display = () => elements.result.textContent;
const histText = () => elements.history.textContent;

let pass = 0, fail = 0;
function check(name, actual, expected) {
  const ok = actual === expected;
  ok ? pass++ : fail++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}  → got "${actual}", expected "${expected}"`);
}

// ---------- Original behavior ----------

check("initial display", display(), "0");

type("12+3=");
check("12+3", display(), "15");

press("clear"); type("5-8=");
check("5-8", display(), "-3");

press("clear"); type("6*7=");
check("6*7", display(), "42");

press("clear"); type("84/2=");
check("84/2", display(), "42");

press("clear"); type("5/0=");
check("5/0", display(), "Error");
check("5/0 history", histText(), "Cannot divide by zero");

// Float precision: 0.1 + 0.2 should round cleanly to 0.3
press("clear"); type("0.1+0.2=");
check("0.1+0.2 (float precision)", display(), "0.3");

press("clear"); type("2+3*4=");
check("2+3*4 chained", display(), "20");

press("clear"); type("50%");
check("50 percent", display(), "0.5");

press("clear"); type("7"); press("sign");
check("sign toggle 7→-7", display(), "-7");
press("sign");
check("sign toggle back", display(), "7");

press("clear"); type("123"); press("backspace");
check("backspace 123→12", display(), "12");
press("backspace"); press("backspace");
check("backspace to zero", display(), "0");

press("clear"); type("99+1="); press("clear");
check("AC reset", display(), "0");

press("clear"); type("007+1=");
check("leading zeros", display(), "8");

press("clear"); type("3.1.4=");
check("double decimal handled", display(), "3.14");

// ---------- New: power operator ----------
press("clear"); type("2"); press("pow"); type("10=");
check("2^10", display(), "1024");

// ---------- New: scientific ----------
press("clear"); type("9"); press("sqrt");
check("√9", display(), "3");

press("clear"); type("5"); press("square");
check("5²", display(), "25");

press("clear"); press("pi");
check("π", display(), String(parseFloat(Math.PI.toPrecision(14))));

// Factorial: 5! = 120
press("clear"); type("5"); press("factorial");
check("5!", display(), "120");

// ln(e) ≈ 1 (in rad mode for natural log test, but ln doesn't depend on angle)
press("clear"); press("e");
const eVal = display();
check("e constant", display(), String(parseFloat(Math.E.toPrecision(14))));

// 1/x reciprocal
press("clear"); type("4"); press("recip");
check("1/4", display(), "0.25");

// ---------- New: angle mode toggle ----------
press("clear"); type("30"); press("sin");
const sinDeg = display(); // sin(30°) = 0.5
check("sin(30°) DEG", sinDeg, "0.5");

press("clear"); type("30"); press("angle"); // toggle to RAD
type("30"); press("sin");
const sinRad = display(); // sin(30 rad) — should NOT be 0.5
check("sin(30) RAD differs", sinRad === "0.5" ? "FAIL-still-deg" : sinRad, sinRad);

// ---------- New: memory ----------
press("clear"); type("42"); press("mplus");
press("clear"); press("mr");
check("memory M+ then MR", display(), "42");

press("clear"); type("8"); press("mminus");
press("clear"); press("mr");
check("memory M- then MR", display(), "34");

press("clear"); type("99"); // set display to 99 without touching memory
check("display set to 99 before mc", display(), "99");
press("mc"); // memory clear should NOT change display
check("memory cleared display unchanged", display(), "99");

// ---------- Edge: negative result of single operand ----------
press("clear"); press("sign"); // start: 0 → no change
check("sign on 0 is no-op", display(), "0");

// ---------- History list rendering ----------
press("clear"); type("1+2=");
const hl = elements["history-list"].innerHTML;
check("history list has entry", hl.includes("1 + 2") && hl.includes("3"), true);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);