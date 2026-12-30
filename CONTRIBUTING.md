# Contributing to MDE

MDE is a browser-based Markdown engine built on Web Components. MDE UI adds opt-in plugins. Contributions in Thai or English are welcome.

## Run locally

Use Node.js 22.14 or later.

```sh
npm ci
npm run dev
```

Vite prints the Playground URL. Use the example selector to try the Markdown engine and MDE UI.

## Find the right place to make a change

- `engine/` handles Markdown parsing, directives, sanitization, and core Web Components.
- `ui/` contains the optional UI plugins and their TypeScript types.
- `examples/` contains the Markdown fixtures and sample plugins used by the Playground.
- `playground/` manages preview and standalone HTML export.

## Test your changes

```sh
npx playwright install chromium
npm test
npm run build
```

On Linux, run `npx playwright install --with-deps chromium` if browser system packages are missing. To use an installed Google Chrome instead, set `MDE_TEST_BROWSER_CHANNEL=chrome` when running `npm test`.

For changes to interactive components, check keyboard use and preview on a narrow viewport. If you change rendering or export, open an exported HTML file locally and verify the affected feature.

Open a pull request with the Markdown or steps needed to reproduce the behavior and the checks you ran. Include a screenshot for visual changes. Keep package entry points and TypeScript declarations in sync when changing a public API.

## Check the npm packages

```sh
npm pack --dry-run
npm pack ./ui --dry-run
```

The root package contains the engine and `@winai/mde/ui` entry point. The separate UI package declares MDE as a peer dependency. Both packages can be packed and installed locally for testing.

Follow the [code of conduct](CODE_OF_CONDUCT.md) and use the [security reporting process](SECURITY.md) for vulnerabilities.
