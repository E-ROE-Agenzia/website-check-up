#!/usr/bin/env node
import { createReadStream } from "node:fs";
import { auditHtml, maxHtmlBytes } from "../src/audit.mjs";

const args = process.argv.slice(2);
if (args.length === 1 && ["--help", "-h"].includes(args[0])) {
  console.log("Usage: node bin/check-up.mjs [file.html|-] [--locale en|it]");
} else {
  try {
    let source;
    let locale = "en";
    for (let index = 0; index < args.length; index += 1) {
      const arg = args[index];
      if (arg === "--locale") {
        locale = args[++index];
        if (!["en", "it"].includes(locale)) throw new TypeError("invalid_locale");
      } else if (source === undefined && (arg === "-" || !arg.startsWith("-"))) {
        source = arg;
      } else {
        throw new TypeError("invalid_arguments");
      }
    }
    const input = !source || source === "-" ? process.stdin : createReadStream(source);
    const chunks = [];
    let size = 0;
    for await (const chunk of input) {
      size += chunk.length;
      if (size > maxHtmlBytes) throw new RangeError("html_too_large");
      chunks.push(chunk);
    }
    console.log(JSON.stringify(auditHtml(Buffer.concat(chunks).toString("utf8"), locale), null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
