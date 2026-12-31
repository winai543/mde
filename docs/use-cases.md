# MDE in practice

Use MDE when a team already writes in Markdown and wants readers to do something with the content, such as complete a setup, check a number, or act on a release. Each example below includes a starting document and describes where its data goes.

To try a snippet, select **Blank document** in the Playground and paste the Markdown into the editor. Choose the renderer in **Preview**. Enable **MDE UI** for the dashboard and form examples.

## Roll out a breaking API change

**Owner** Developer relations. **Readers** Developers who need to update an integration before the old API is retired.

Keep the deadline, migration steps, and link to the full guide in one Markdown file. Publish the web version with the HTML renderer. Switch to MJML to generate an email reminder with the same deadline and action link. Publish the web page first, then review the email preview and send the compiled HTML through your email platform.

```markdown
---
title: Update your API integration by June 30
preview: Move to the new Orders endpoint before the old one closes.
---
# The Orders API is changing

Move from `/v1/orders` to `/v2/orders` by **June 30**.

1. Update the endpoint in your staging environment.
2. Confirm your client follows the new pagination cursor.
3. Deploy the change and check the next production request.

::: button {title="Open the migration guide" href="https://example.com/docs/orders-v2"}
:::
```

Replace the sample URL with the published guide. Keep the essential instructions in ordinary Markdown so they appear in both outputs. [Creating an email](engine.md#creating-an-email)

## Onboard a new store manager

**Owner** Store operations. **Readers** New managers setting up their first shift.

Serve one Markdown file from the staff portal. Use tabs for the two terminal types and a checklist for tasks that can be done in any order. Managers can resume on the same browser when checklist persistence is enabled.

```markdown
# First shift setup

:::: tabs {label="Terminal type"}
::: tab {title="Counter terminal"}
Sign in with your staff account and open the morning shift.
:::
::: tab {title="Back office"}
Open the staff portal and assign a cashier to the counter terminal.
:::
::::

- [ ] Confirm the opening cash float.
- [ ] Print a test receipt.
- [ ] Confirm who closes the shift.
```

Import `@winai/mde/viewer` in the portal and serve the file at `/guides/first-shift.md`.

```html
<mde-viewer src="/guides/first-shift.md" task-storage-key="first-shift-v1"></mde-viewer>
```

The storage key remembers checks in the current browser. If supervisors need completion records by employee, listen for `mde-task-change` and save progress to the portal’s backend under the signed-in employee’s account. [Web Component guide](viewer.md) · [Events API](events.md)

## Publish a weekly dispatch report

**Owner** Warehouse operations. **Readers** Shift leads investigating late shipments.

Have a scheduled job export a snapshot from the dispatch system and generate the Markdown report. The leads can filter by hub in the web preview to see the affected shipments. Keep one report per week so a lead can refer back to the same numbers in a follow-up.

````markdown
# Week 24 late shipments

::::: dashboard {title="Late dispatches" columns=1}

```dataset shipments csv
shipment,hub,reason
S-101,Bangkok,Awaiting pickup
S-102,Chiang Mai,Address correction
S-103,Bangkok,Stock transfer
```

:::: dashboard-filter {dataset=shipments field=hub label="Hub"}
::::

:::: kpi {label="Late shipments" dataset=shipments aggregate=count}
::::

:::: panel {title="Shipment details" span=full}
::: data-table {dataset=shipments columns="shipment,hub,reason"}
:::
::::
:::::
````

Put the snapshot time in the heading or introduction. Serve reports through the staff portal and include only fields leads need. For a wider audience, generate a separate summary with counts by hub. [Building dashboards](dashboard.md) · [Full sales dashboard example](../examples/sales-dashboard.md)

For a live dispatch queue, use an API dataset with the same fields and enable dataset requests in the portal. Shift leads can refresh while keeping their hub filter when that hub still appears in the response. [Loading a dataset from an API](dashboard.md#loading-a-dataset-from-an-api)

## Collect facility requests from a staff handbook

**Owner** Facilities. **Readers** Staff reporting a problem with a room or equipment.

Put the form alongside the reporting instructions. MDE renders the fields and validates required input. The portal handles submission, creates the ticket, and shows the ticket ID returned by the backend.

```markdown
# Report a facility issue

:::: form {id=facility-request title="Facility request" submit="Submit request"}
::: input {name=location label="Room or location" required=true}
:::
::: textarea {name=details label="What needs fixing?" required=true rows=4}
:::
::::
```

Preview it with **MDE UI** and submit once with an empty location to see validation. In the portal, intercept `mde-form-submit` with `preventDefault()` and send its `FormData` to the authenticated ticket endpoint. Keep the entered values when submission fails so the staff member can retry. [MDE UI guide](ui.md) · [Form events](events.md#forms-and-dialogs)

## Example repositories

See complete example apps built with `@winai/mde`:

- [mde-blogs](https://github.com/winai543/mde-blogs) — Blog publishing with MDE.
- [mde-email](https://github.com/winai543/mde-email) — Email and newsletter workflow using the MJML renderer.
- [mde-wiki](https://github.com/winai543/mde-wiki) — Wiki and knowledge base powered by MDE.
