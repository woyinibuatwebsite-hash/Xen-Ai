(() => {
  "use strict";
  const display = document.getElementById("calcDisplay");
  const history = document.getElementById("calcHistory");
  const keypad = document.querySelector(".calc-buttons");
  if (!display || !keypad) return;

  let expression = "";
  let justEvaluated = false;

  const render = () => {
    display.value = expression ? expression.replaceAll("*", "×").replaceAll("/", "÷") : "0";
    display.setAttribute("aria-label", "Calculator display: " + display.value);
  };
  const showError = () => {
    display.value = "Error";
    expression = "";
    justEvaluated = true;
  };
  const format = (value) => {
    if (!Number.isFinite(value)) throw new Error("Invalid result");
    const rounded = Number.parseFloat(value.toPrecision(12));
    return String(Object.is(rounded, -0) ? 0 : rounded);
  };

  function calculate(source) {
    const tokens = source.match(/(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?|[()+*/-]/gi);
    if (!tokens || tokens.join("") !== source.replace(/\s+/g, "")) throw new Error("Invalid expression");
    let index = 0;
    const peek = () => tokens[index];
    const take = () => tokens[index++];

    function primary() {
      if (peek() === "+") {
        take();
        return primary();
      }
      if (peek() === "-") {
        take();
        return -primary();
      }
      if (peek() === "(") {
        take();
        const value = addSub();
        if (take() !== ")") throw new Error("Missing bracket");
        return value;
      }
      const token = take();
      if (token === undefined || !/^\d*\.?\d+(?:e[+-]?\d+)?$/i.test(token)) throw new Error("Expected number");
      return Number(token);
    }
    function mulDiv() {
      let value = primary();
      while (peek() === "*" || peek() === "/") {
        const op = take();
        const next = primary();
        if (op === "/" && next === 0) throw new Error("Division by zero");
        value = op === "*" ? value * next : value / next;
      }
      return value;
    }
    function addSub() {
      let value = mulDiv();
      while (peek() === "+" || peek() === "-") {
        const op = take();
        const next = mulDiv();
        value = op === "+" ? value + next : value - next;
      }
      return value;
    }
    const result = addSub();
    if (index !== tokens.length) throw new Error("Unexpected token");
    return result;
  }

  function append(value) {
    if (expression.length > 256) return;
    if (justEvaluated && /[0-9.]/.test(value)) expression = "";
    justEvaluated = false;
    if (/[+*/-]/.test(value)) {
      if (!expression && value !== "-") return;
      if (/[+*/-]$/.test(expression)) expression = expression.slice(0, -1);
    } else if (value === ".") {
      const current = expression.split(/[+*/()-]/).pop();
      if (current.includes(".")) return;
      if (!current) value = "0.";
    }
    expression += value;
    render();
  }

  function runAction(action) {
    if (action === "clear") {
      expression = "";
      justEvaluated = false;
      if (history) history.textContent = "";
      render();
      return;
    }
    if (action === "delete") {
      if (justEvaluated) expression = "";
      else expression = expression.slice(0, -1);
      justEvaluated = false;
      render();
      return;
    }
    if (action === "percent") {
      const match = expression.match(/(\d*\.?\d+(?:e[+-]?\d+)?)$/i);
      if (!match) return;
      if (!Number.isFinite(Number(match[1]))) return showError();
      const converted = format(Number(match[1]) / 100);
      expression = expression.slice(0, -match[1].length) + converted;
      justEvaluated = false;
      render();
      return;
    }
    if (action === "calculate") {
      if (!expression) return;
      const original = expression;
      try {
        const result = format(calculate(expression));
        if (history) history.textContent = original.replaceAll("*", "×").replaceAll("/", "÷") + " =";
        expression = result;
        justEvaluated = true;
        render();
      } catch {
        showError();
      }
    }
  }

  keypad.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button || !keypad.contains(button)) return;
    if (button.dataset.action) runAction(button.dataset.action);
    else if (button.dataset.value) append(button.dataset.value);
  });

  document.addEventListener("keydown", (event) => {
    if (
      document.body.dataset.route !== "calculator" ||
      document.querySelector(
        "dialog[open], .auth-modal.active, .xin-tools-modal.active, #xinThemePanel:not([hidden])",
      ) ||
      document.body.classList.contains("drawer-open")
    )
      return;
    if (event.altKey || event.ctrlKey || event.metaKey) return;

    // Do not steal Backspace or typing from other text fields.
    const active = document.activeElement;
    const isEditingField =
      active && active !== display && (active.matches("input, textarea, select") || active.isContentEditable);
    if (isEditingField) return;

    const key = event.key;
    if (/^[0-9.]$/.test(key)) {
      append(key);
      event.preventDefault();
    } else if (["+", "-", "*", "/"].includes(key)) {
      append(key);
      event.preventDefault();
    } else if (key === "Enter" || key === "=") {
      runAction("calculate");
      event.preventDefault();
    } else if (key === "Backspace") {
      runAction("delete");
      event.preventDefault();
    } else if (key === "Escape") {
      runAction("clear");
      event.preventDefault();
    } else if (key === "%") {
      runAction("percent");
      event.preventDefault();
    } else if (key === "(" || key === ")") {
      append(key);
      event.preventDefault();
    }
  });

  render();
})();
