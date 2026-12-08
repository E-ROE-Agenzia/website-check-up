import { parse } from "parse5";
import ruleset from "./rules.json" with { type: "json" };

export const maxHtmlBytes = 256 * 1024;
const htmlNamespace = "http://www.w3.org/1999/xhtml";

function attribute(node, name) {
  return node?.attrs?.find((item) => item.name === name)?.value;
}

function elements(root, name) {
  const found = [];
  const stack = [...(root?.childNodes ?? [])];
  while (stack.length) {
    const node = stack.pop();
    if (node.tagName === name && node.namespaceURI === htmlNamespace) found.push(node);
    for (const child of node.childNodes ?? []) stack.push(child);
  }
  return found;
}

function hasText(node) {
  const stack = [node];
  while (stack.length) {
    const current = stack.pop();
    if (current.nodeName === "#text" && current.value.trim()) return true;
    if (["style", "script", "template"].includes(current.tagName)) continue;
    for (const child of current.childNodes ?? []) stack.push(child);
  }
  return false;
}

function isAbsoluteWebUrl(value) {
  if (!/^https?:\/\//i.test(value ?? "")) return false;
  try {
    const url = new URL(value);
    return Boolean(url.hostname) && !url.username && !url.password;
  } catch {
    return false;
  }
}

export function readSignals(html) {
  if (typeof html !== "string" || !html.trim()) throw new TypeError("empty_html");
  if (new TextEncoder().encode(html).length > maxHtmlBytes) throw new RangeError("html_too_large");

  const document = parse(html);
  const [root] = elements(document, "html");
  const [head] = elements(root, "head");
  const [body] = elements(root, "body");
  const metadata = elements(head, "meta");
  const viewports = metadata.filter((node) => attribute(node, "name")?.toLowerCase() === "viewport");
  const descriptions = metadata.filter((node) => attribute(node, "name")?.toLowerCase() === "description");
  const titles = elements(head, "title");
  const canonicals = elements(head, "link").filter((node) =>
    attribute(node, "rel")?.toLowerCase().split(/\s+/).includes("canonical")
  );
  const headings = elements(body, "h1");
  const images = elements(body, "img");

  return {
    viewport: viewports.length === 1 && /(?:^|[,;])\s*width\s*=\s*device-width\s*(?=$|[,;])/i.test(attribute(viewports[0], "content") ?? ""),
    title: titles.length === 1 && hasText(titles[0]),
    canonical: canonicals.length === 1 && isAbsoluteWebUrl(attribute(canonicals[0], "href")?.trim()),
    h1: headings.length === 1 && hasText(headings[0]),
    lang: /^[A-Za-z]{2,8}(?:-[A-Za-z0-9]{1,8})*$/.test(attribute(root, "lang")?.trim() ?? ""),
    image_alt: images.length ? images.every((image) => attribute(image, "alt") !== undefined) : null,
    description: descriptions.length === 1 && Boolean(attribute(descriptions[0], "content")?.trim())
  };
}

export function reportSignals(signals, locale = "en") {
  if (!["it", "en"].includes(locale)) throw new TypeError("invalid_locale");
  const checks = ruleset.rules.map(({ id, label, action }) => ({
    id,
    label: label[locale],
    status: signals[id] === null ? "not_applicable" : signals[id] ? "pass" : "fail",
    action: action[locale]
  }));
  return {
    version: ruleset.version,
    locale,
    checks,
    priorities: checks.filter(({ status }) => status === "fail").slice(0, 3).map(({ id }) => id)
  };
}

export function auditHtml(html, locale = "en") {
  return reportSignals(readSignals(html), locale);
}
