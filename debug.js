const fs = require("fs"); const vm = require("vm");
const elements = { result: { textContent: "" }, history: { textContent: "" } };
const buttonData = [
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
  querySelectorAll: () => buttonData.map((dataset, i) => ({ dataset, addEventListener: (_e, cb) => { dataset._click = cb; } })),
  addEventListener: (_e, cb) => { keyHandler = cb; },
};
vm.runInThisContext(fs.readFileSync("script.js", "utf8"));
const press = (label) => {
  const mappings = { "=": "equals", "%": "percent" };
  const target = mappings[label] || label;
  const i = buttonData.findIndex((d) => d.value === target || d.action === target);
  buttonData[i]._click();
};
for (const ch of ["0", ".", "1", "+", "0", ".", "2", "="]) {
  press(ch);
  console.log(ch, "->", JSON.stringify(elements.result.textContent), JSON.stringify(elements.history.textContent));
}
