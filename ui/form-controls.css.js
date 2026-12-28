export const controlStyles = `
  input, select, textarea, button {
    box-sizing: border-box;
    font: inherit;
    color: inherit;
    accent-color: var(--mde-accent, #7047e9);
  }
  input, select, textarea {
    max-inline-size: 100%;
  }
  input:not([type=checkbox], [type=radio], [type=range], [type=image], [type=button], [type=submit], [type=reset]),
  select, textarea {
    padding: .45em .65em;
    border: 1px solid var(--mde-border, #8b8b9c);
    border-radius: .45em;
    background: var(--mde-panel, Canvas);
  }
  button, input:is([type=button], [type=submit], [type=reset]) {
    padding: .42em .8em;
    border: 1px solid var(--mde-border, #8b8b9c);
    border-radius: .45em;
    background: var(--mde-panel, Canvas);
    cursor: pointer;
  }
  .primary, input[type=submit] {
    border-color: var(--mde-accent, #7047e9);
    background: var(--mde-accent, #7047e9);
    color: var(--mde-bg, #fff);
  }
  :is(button, input, select, textarea):focus-visible {
    outline: 2px solid var(--mde-accent, #7047e9);
    outline-offset: 2px;
  }
  :disabled { opacity: .6; cursor: default; }
`
