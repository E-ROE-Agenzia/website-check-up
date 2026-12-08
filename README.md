# E-ROE Website Check-up

Check seven signals in a page's HTML before you publish it. The report lists any missing signals and up to three priorities. [Open the free browser demo](https://www.e-roe.it/en/tools/technical-website-check-up/).

## Run locally

Requires Node.js 22 or newer.

```sh
npm ci
npm test
node bin/check-up.mjs examples/before.html
node bin/check-up.mjs examples/after.html --locale it
```

Pass `-` to read UTF-8 HTML from stdin. Exit code 1 indicates an input, arguments or file error. A report with failed checks exits 0 so callers can decide which findings should block a release.

## Use from an MCP client

Configure a local stdio server with this executable and an absolute path to the checkout.

```json
{
  "mcpServers": {
    "eroe-website-check-up": {
      "command": "node",
      "args": ["/absolute/path/website-check-up/bin/mcp.mjs"]
    }
  }
}
```

Call `audit_html` with `html` and optional `locale` (`en` or `it`). The client receives the same structured result as the CLI. To try it, pass the content of `examples/before.html` and ask the client to explain the listed priorities using that report.

## Use with an existing pipeline

The [OpenAPI document](https://www.e-roe.it/api/technical-website-check-up-openapi.json) describes the endpoint that converts the seven outcomes into the same report. It takes the outcomes rather than the HTML. The browser, CLI and MCP server process the HTML locally.

The checks inspect page title, meta description, canonical, H1, HTML language declaration, viewport and whether images have an alt attribute. Decorative images can have empty alt text. The tool reports the supplied markup. JavaScript rendering, image text quality, crawlability, indexing and performance need separate checks. Maximum HTML input is 256 KiB.

## Build the standalone demo

Run `npm run demo` and serve the `demo` directory with a local static server. The bundle contains the parser and runs without a backend.

Licensed under [MIT](LICENSE).
