export const selectFieldStyles = `
  .select-field { position: relative; display: block; min-inline-size: 0; }
  .select-field > select {
    display: block;
    appearance: none;
    inline-size: 100%;
    padding-inline-end: 34px;
  }
  .select-field::after {
    content: '';
    position: absolute;
    inset-block-start: 50%;
    inset-inline-end: 10px;
    inline-size: 16px;
    block-size: 16px;
    translate: 0 -50%;
    background: var(--mde-muted, currentColor);
    mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='m6 9 6 6 6-6' fill='none' stroke='black' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center / contain no-repeat;
    pointer-events: none;
  }
  .select-field:has(> select:disabled)::after { opacity: .6; }
  @media (forced-colors: active) {
    .select-field::after { content: none; }
    .select-field > select { appearance: auto; padding-inline-end: .65rem; }
  }
`
