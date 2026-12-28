# JavaScript Events

Open the **JavaScript** tab on the left to inspect or edit the live event handlers, then interact with this document and watch the **Event console** below.

## 1. Release checklist

Check off all three items to trigger a completion dialog via `mde-task-change`:

- [ ] Run unit tests
- [ ] Update changelog
- [ ] Tag release build

## 2. Target environment

Switch tabs to update the active environment via `mde-tab-change`:

:::: tabs {label="Target environment"}
::: tab {title="Development"}
Deploys to `dev.example.com` with verbose logging enabled.
:::
::: tab {title="Staging"}
Deploys to `staging.example.com` for QA sign-off.
:::
::: tab {title="Production"}
Deploys to `app.example.com` with rolling health checks.
:::
::::

## 3. Service status

Search or sort columns to fire `mde-table-filter` and `mde-table-sort`:

| Service | Region | Status | Latency |
| --- | --- | --- | ---: |
| API Gateway | us-east | Healthy | 24 ms |
| Auth Worker | eu-west | Healthy | 31 ms |
| Search Index | ap-southeast | Degraded | 118 ms |
| Billing Queue | us-west | Healthy | 19 ms |

## 4. Disclosures, spoilers, and copy

::: disclosure {title="Pre-deploy checklist notes"}
Verify database migrations are backwards compatible before switching traffic.
:::

Rollback command: `mde deploy --rollback` · Emergency code: :spoiler[SHIP-2026]{label="Reveal code"}

## 5. Custom form handler

Submitting this form is intercepted by `mde-form-submit` with `event.preventDefault()`, opening an interactive confirmation dialog via `mdeConfirm`:

:::: form {id=deploy title="Trigger deployment" submit="Deploy release" reset="Clear"}
::: input {name=version label="Release version" value="v1.4.0" required=true}
:::
::: textarea {name=notes label="Release notes" rows=2 placeholder="Summary of changes"}
:::
::::
