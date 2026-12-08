import { auditHtml, maxHtmlBytes } from "./audit.mjs";

export function mountCheckUp(root, sampleHtml) {
  const locale = root.dataset.checkUp === "it" ? "it" : "en";
  const it = locale === "it";
  const messages = it
    ? { empty_html: "Incolla il codice HTML oppure scegli un file.", html_too_large: "Usa un file HTML fino a 256 KiB.", file: "Impossibile leggere il file.", pass: "Presente", fail: "Da correggere", not_applicable: "Non applicabile" }
    : { empty_html: "Paste HTML or choose a file.", html_too_large: "Use an HTML file up to 256 KiB.", file: "The file could not be read.", pass: "Present", fail: "Needs attention", not_applicable: "Not applicable" };

  const form = root.querySelector("form");
  const input = form.querySelector("textarea");
  const file = form.querySelector("input[type=file]");
  const message = root.querySelector("[data-check-message]");
  const output = root.querySelector("[data-check-output]");
  const results = root.querySelector("[data-check-results]");
  const summary = root.querySelector("[data-check-summary]");
  let report;

  function clearReport() {
    report = undefined;
    output.hidden = true;
    message.textContent = "";
  }

  function run() {
    clearReport();
    try {
      report = auditHtml(input.value, locale);
    } catch (error) {
      message.textContent = messages[error.message] ?? messages.file;
      input.focus();
      return;
    }
    const checked = report.checks.filter(({ status }) => status !== "not_applicable");
    const count = checked.filter(({ status }) => status === "pass").length;
    summary.textContent = it ? `${count} controlli superati su ${checked.length}` : `${count} of ${checked.length} checks passed`;
    const priority = new Set(report.priorities);
    const ordered = [...report.checks].sort((a, b) => Number(priority.has(b.id)) - Number(priority.has(a.id)));
    results.replaceChildren(...ordered.map((item) => {
      const row = document.createElement("li");
      row.dataset.status = item.status;
      const title = document.createElement("strong");
      title.textContent = item.label;
      const status = document.createElement("span");
      status.textContent = priority.has(item.id)
        ? (it ? "Priorità" : "Priority")
        : messages[item.status];
      row.append(title, status);
      if (item.status === "fail") {
        const description = document.createElement("p");
        description.textContent = item.action;
        row.append(description);
      }
      return row;
    }));
    output.hidden = false;
    summary.focus();
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    run();
  });
  input.addEventListener("input", clearReport);
  root.querySelector("[data-check-sample]").addEventListener("click", () => {
    file.value = "";
    input.value = sampleHtml;
    run();
  });

  file.addEventListener("change", async () => {
    const selected = file.files?.[0];
    if (!selected) return;
    clearReport();
    input.value = "";
    if (selected.size > maxHtmlBytes) {
      message.textContent = messages.html_too_large;
      file.value = "";
      return;
    }
    try {
      const text = await selected.text();
      if (file.files?.[0] !== selected) return;
      input.value = text;
      run();
    } catch {
      message.textContent = messages.file;
    }
  });

  root.querySelector("[data-check-download]").addEventListener("click", () => {
    if (!report) return;
    const blob = new Blob([JSON.stringify(report, null, 2) + "\n"], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "eroe-website-check-up.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
}
