# Troubleshooting

## A directive appears as plain text

Check **Directive issues** in the Playground and select the reported line. In an app, call `engine.validate(markdown)` before rendering, or pass an `env` object to `engine.render()` and inspect `env.diagnostics`.

Use more colons for an outer block than for its nested blocks. Enable **MDE UI** in the Playground for components such as `dashboard`, `form`, and `card`. In an app, add `ui` to `<mde-viewer>` or install `mdeUI` on the engine. [Directive syntax](markdown.md#interactive-blocks-and-directive-validation) · [MDE UI setup](ui.md#enabling-the-plugin-suite)

## A dashboard shows unavailable data

1. Match the name in the dataset fence to every `dataset` option on the dashboard.
2. For an API source, check the status next to **Refresh data**. In embedded views, enable `allowDatasetRequests` on the engine or `allow-dataset-requests` on the viewer.
3. Inspect the request in the browser Network panel. Confirm the resolved URL, HTTP status, CORS settings, and response format. If the response is JSON with a wrapper object, point `path` to the array of records.
4. Check that numeric values arrive as JSON numbers. KPI sums and averages use numeric values.

Live requests use GET. An app can provide its own fetch function through `datasetFetch` for endpoints that require authentication. [API dataset setup](dashboard.md#loading-a-dataset-from-an-api)

## A form validates but the request does not run

Each form can validate its fields without sending them. For direct API submission in a trusted embedded document, configure the form endpoint and enable `allowFormRequests` or `allow-form-requests`. If your app handles submission, listen for `mde-form-submit` and use the submitted `FormData`. [Form setup](ui.md#forms-and-dialogs) · [Form events](events.md#forms-and-dialogs)

## The output changes when switching to MJML

Email rendering adapts interactive blocks. Charts can become tables, API datasets use a configured fallback snapshot, and tabs use accordions with a fallback layout. Review the MJML preview and its diagnostics. Use absolute public image and link URLs, or configure `assetBase`. [Creating an email](engine.md#creating-an-email)

## An exported HTML file has missing images or data

Open the exported file and look for failed requests in the browser Network panel. Relative media links resolve from the exported file. For a shareable HTML file, use public absolute URLs or ship the referenced files alongside it. Live dashboards still need JavaScript and a reachable API, with CORS configured for the origin where the export opens. [Publishing as HTML](publishing.md#publishing-as-html) · [Dashboard exports](dashboard.md#embedding-and-exporting)
