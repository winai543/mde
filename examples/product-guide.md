# Fieldnote workspace setup

Set up a shared workspace for a new project, invite your team, and verify everyone can get in.

::: callout {type=tip title="Before you begin"}
Have a workspace admin account and the email address of one teammate you can invite for a test.
:::

:::: steps {label="Workspace setup"}
::: step {title="Create your workspace"}
Open **Settings → Workspaces → New workspace** and enter the name your team uses for the project.
:::
::: step {title="Invite a teammate"}
Use the invitation instructions below. Start with the **Member** role.
:::
::: step {title="Verify access"}
Ask your teammate to sign in, open the workspace, and confirm they can see the project board.
:::
::::

## Send an invitation

:::: tabs {label="Invitation methods"}
::: tab {title="Web app"}
Go to **Settings → Members → Invite**. Enter an email address, choose **Member**, and select **Send invite**.
:::
::: tab {title="Command line"}
Run the following command with the recipient's email address.

```sh
fieldnote members invite alex@example.com --role member
```
:::
::::

## Try the role picker

Choose a role in the demo to see which actions it enables.

::: demo {title="Fieldnote role picker"}
```html
<label for="role">Workspace role</label>
<select id="role">
  <option value="Member">Member</option>
  <option value="Admin">Admin</option>
  <option value="Viewer">Viewer</option>
</select>
<p id="permissions" role="status">Can create and edit project notes.</p>
<style>
  body { font: 16px system-ui; padding: 1rem; }
  select { font: inherit; margin-inline-start: .5rem; }
</style>
<script>
  const permissions = {
    Member: 'Can create and edit project notes.',
    Admin: 'Can manage workspace settings and invite members.',
    Viewer: 'Can read project notes.'
  }
  const role = document.querySelector('#role')
  role.addEventListener('change', () => {
    document.querySelector('#permissions').textContent = permissions[role.value]
  })
</script>
```
:::

## Launch checklist

- [ ] Confirm the workspace name with the project lead.
- [ ] Verify a teammate can open the project board.
- [ ] Review any invitations still marked Pending.

## Invitation status

Filter by role or status, or sort by selecting a column header.

| Teammate | Role | Status |
| --- | --- | --- |
| Alex | Member | Accepted |
| Jules | Viewer | Pending |
| Sam | Admin | Accepted |
| Taylor | Member | Pending |
