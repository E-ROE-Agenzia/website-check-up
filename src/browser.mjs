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
  const sampleButton = root.querySelector("[data-check-sample]");
  const download = root.querySelector("[data-check-download]");

  function clearReport() {
    download.removeAttribute("href");
    output.hidden = true;
    message.textContent = "";
  }

  function run() {
    clearReport();
    let report;
    try {
      report = auditHtml(input.value, locale);
    } catch (error) {
      message.textContent = messages[error.message] ?? messages.file;
      input.focus();
      return;
    }
    const checked = report.checks.filter(({ status }) => status !== "not_applicable");
    const count = checked.filter(({ status }) => status === "pass").length;
    const pattern = root.dataset.checkSummaryPattern ?? (it ? "{passed} su {total} controlli superati" : "{passed} of {total} checks passed");
    summary.textContent = pattern.replace("{passed}", String(count)).replace("{total}", String(checked.length));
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
    const json = JSON.stringify(report, null, 2) + "\n";
    download.href = `data:application/json;charset=utf-8,${encodeURIComponent(json)}`;
    output.hidden = false;
    summary.focus();
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    run();
  });
  input.addEventListener("input", clearReport);
  sampleButton.addEventListener("click", () => {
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

  form.querySelector('button[type="submit"]').disabled = false;
  sampleButton.disabled = false;
}
