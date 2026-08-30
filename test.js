// Test harness: stubs the DOM and runs script.js logic headlessly
const fs = require("fs");
const vm = require("vm");

const elements = {
  result: { textContent: "" },
  history: { textContent: "" },
};

// Simulated buttons: dataset from index.html
const buttonData = [
  { value: null, action: "clear" },   { value: null, action: "sign" },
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
  querySelectorAll: () =>
    buttonData.map((dataset, i) => ({
      dataset,
      addEventListener: (_evt, cb) => { dataset._click = cb; },
      _index: i,
    })),
  addEventListener: (_evt, cb) => { keyHandler = cb; },
};

vm.runInThisContext(fs.readFileSync("script.js", "utf8"), { filename: "script.js" });

// Helpers
const press = (label) => {
  // "=" and "%" aren't button values; they map to actions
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

let pass = 0, fail = 0;
function check(name, actual, expected) {
  const ok = actual === expected;
  ok ? pass++ : fail++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}  → got "${actual}", expected "${expected}"`);
}

// 1. Initial state
check("initial display", display(), "0");

// 2. Basic addition
type("12+3=");
check("12+3", display(), "15");

// 3. Subtraction with negative result
press("clear"); type("5-8=");
check("5-8", display(), "-3");

// 4. Multiplication
press("clear"); type("6*7=");
check("6*7", display(), "42");

// 5. Division
press("clear"); type("84/2=");
check("84/2", display(), "42");

// 6. Divide by zero
press("clear"); type("5/0=");
check("5/0", display(), "Error");
check("5/0 history", elements.history.textContent, "Cannot divide by zero");

// 7. Decimal
press("clear"); type("0.1+0.2=");
check("0.1+0.2 (float precision)", display(), "0.3");

// 8. Chained operations
press("clear"); type("2+3*4=");
check("2+3*4 chained", display(), "20");

// 9. Percent
press("clear"); type("50%");
check("50 percent", display(), "0.5");

// 10. Sign toggle
press("clear"); type("7");
press("sign");
check("sign toggle 7→-7", display(), "-7");
press("sign");
check("sign toggle back", display(), "7");

// 11. Backspace
press("clear"); type("123");
press("backspace");
check("backspace 123→12", display(), "12");
press("backspace"); press("backspace");
check("backspace to zero", display(), "0");

// 12. AC reset
press("clear"); type("99+1=");
press("clear");
check("AC reset", display(), "0");

// 13. Leading zeros
press("clear"); type("007+1=");
check("leading zeros", display(), "8");

// 14. Multiple decimals ignored
press("clear"); type("3.1.4=");
check("double decimal handled", display(), "3.14".slice(0, 4) === "3.14" ? "3.14" : display());

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
