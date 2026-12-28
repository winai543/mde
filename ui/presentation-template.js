export const deckTemplate = `
  <style>
    :host {
      display: block;
      min-inline-size: 0;
      margin-block: 1.15em;
      --deck-slide-radius: 1rem;
      --deck-ratio: 16 / 9;
      --deck-ratio-number: 1.7777778;
      --deck-ink: light-dark(#211d35, #f6f3ff);
      --deck-muted: light-dark(#605a72, #c5bfd6);
      --deck-panel: light-dark(#fff, #262235);
      --deck-surface: light-dark(#f3efff, #332a48);
      --deck-line: light-dark(#dfd9ef, #4a405e);
      --deck-accent: light-dark(#693fd1, #c4a6ff);
      --deck-glow: light-dark(#dfd0ff, #543e7d);
    }
    :host([data-theme="ocean"]) {
      --deck-ink: light-dark(#153849, #ecf9ff);
      --deck-muted: light-dark(#436270, #afcbd6);
      --deck-panel: light-dark(#fff, #1d3039);
      --deck-surface: light-dark(#e4f5fa, #213d48);
      --deck-line: light-dark(#c9dfe8, #3a5763);
      --deck-accent: light-dark(#086e89, #83daec);
      --deck-glow: light-dark(#bde9f5, #285969);
    }
    :host([data-theme="forest"]) {
      --deck-ink: light-dark(#183b32, #ecfbf4);
      --deck-muted: light-dark(#456358, #b7d2c6);
      --deck-panel: light-dark(#fff, #20352d);
      --deck-surface: light-dark(#e6f5ed, #28443a);
      --deck-line: light-dark(#cee3d8, #415f53);
      --deck-accent: light-dark(#247356, #90ddba);
      --deck-glow: light-dark(#c3ead6, #34664f);
    }
    :host([data-theme="mono"]) {
      --deck-ink: light-dark(#24282d, #f4f6f8);
      --deck-muted: light-dark(#5b626c, #bec4cd);
      --deck-panel: light-dark(#fff, #23272d);
      --deck-surface: light-dark(#f0f2f4, #30353e);
      --deck-line: light-dark(#d9dde2, #454c57);
      --deck-accent: light-dark(#343f51, #c0d1ee);
      --deck-glow: light-dark(#dce3ee, #424d60);
    }
    :host([data-ratio="4:3"]) { --deck-ratio: 4 / 3; --deck-ratio-number: 1.3333333; }
    :host, * { box-sizing: border-box; }
    [hidden] { display: none !important; }
    .deck {
      display: grid;
      grid-template-rows: auto minmax(0, 1fr) auto;
      min-inline-size: 0;
      color: var(--deck-ink);
      background: var(--deck-panel);
      border: 1px solid var(--deck-line);
      border-radius: 1rem;
      overflow: hidden;
    }
    header, footer {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: .5rem .7rem;
      padding: .65rem clamp(.65rem, 3%, 1.1rem);
    }
    header { border-block-end: 1px solid var(--deck-line); }
    footer { border-block-start: 1px solid var(--deck-line); }
    .title {
      min-inline-size: 0;
      flex: 1 1 10rem;
      margin: 0;
      font-size: .97rem;
      font-weight: 740;
      overflow-wrap: anywhere;
    }
    .tools { display: flex; flex-wrap: wrap; gap: .35rem; }
    button {
      border: 1px solid var(--deck-line);
      border-radius: .52rem;
      padding: .35rem .65rem;
      min-block-size: 2.125rem;
      background: var(--deck-panel);
      color: var(--deck-ink);
      font: inherit;
      font-size: .79rem;
      font-weight: 620;
      line-height: 1.3;
      cursor: pointer;
    }
    button:hover, button[aria-pressed="true"] { background: var(--deck-surface); border-color: var(--deck-accent); }
    button:focus-visible, .stage:focus-visible { outline: 2px solid var(--deck-accent); outline-offset: 2px; }
    button:disabled { opacity: .44; cursor: default; }
    .present { background: var(--deck-accent); color: var(--deck-panel); border-color: transparent; }
    .present:hover { background: color-mix(in srgb, var(--deck-accent) 84%, var(--deck-ink)); color: var(--deck-panel); }
    .stage { padding: .65rem; background: var(--deck-surface); min-inline-size: 0; container-type: inline-size; }
    .stage:focus-visible { outline-offset: -3px; }
    .overview {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(9rem, 100%), 1fr));
      gap: .65rem;
    }
    .overview button {
      min-block-size: 5rem;
      background: linear-gradient(150deg, var(--deck-panel), var(--deck-surface));
      text-align: start;
      overflow-wrap: anywhere;
    }
    .overview button:hover, .overview button[aria-current="true"] {
      border-color: var(--deck-accent);
      box-shadow: inset 0 0 0 1px var(--deck-accent);
    }
    .overview small { display: block; color: var(--deck-muted); margin-block-end: .35rem; }
    .counter { color: var(--deck-muted); font-size: .82rem; font-variant-numeric: tabular-nums; }
    footer nav { display: flex; gap: .35rem; margin-inline-start: auto; }
    progress {
      flex: 1 1 3rem;
      max-inline-size: 12rem;
      inline-size: 3rem;
      block-size: .45rem;
      accent-color: var(--deck-accent);
    }
    .message {
      margin: 0;
      padding: .45rem .85rem;
      color: var(--deck-muted);
      font-size: .85rem;
    }
    .hint {
      position: absolute;
      inline-size: 1px;
      block-size: 1px;
      clip-path: inset(50%);
      overflow: hidden;
    }
    :host(:fullscreen), :host([data-expanded]) {
      margin: 0;
      inline-size: 100%;
      block-size: 100%;
      background: var(--deck-panel);
      --deck-slide-radius: .5rem;
    }
    :host([data-expanded]) { position: fixed; inset: 0; z-index: 9999; }
    :host(:is(:fullscreen, [data-expanded])) .deck { height: 100%; border: 0; border-radius: 0; }
    :host(:is(:fullscreen, [data-expanded])) .stage {
      container-type: size;
      display: grid;
      place-items: center;
      overflow: auto;
      min-block-size: 0;
    }
    :host(:is(:fullscreen, [data-expanded])) .stage ::slotted(mde-ui-slide) {
      inline-size: min(100cqi, calc(100cqb * var(--deck-ratio-number)));
    }
    :host(:is(:fullscreen, [data-expanded])) .overview { width: 100%; align-self: start; }
    .show-controls {
      position: absolute;
      z-index: 1;
      inset-inline-end: .85rem;
      inset-block-end: .85rem;
    }
    @media (hover: hover) {
      .show-controls:not(:hover, :focus-visible) { opacity: .3; }
    }
    :host([data-controls-hidden]) .deck { grid-template-rows: minmax(0, 1fr); }
    :host([data-controls-hidden]) header, :host([data-controls-hidden]) footer { display: none; }
    :host([data-controls-hidden]) .stage { outline: none; }
    @media print {
      :host { margin: 0; }
      .deck { display: block; border: 0; overflow: visible; }
      header, footer, .overview, .message, .hint, .show-controls { display: none !important; }
      .stage { padding: 0; display: block; container-type: normal; overflow: visible; background: transparent; }
      .slides[hidden] { display: block !important; }
      :host([data-mde-print-presentation="target"]) .stage {
        --deck-print-slide-border: 0;
        --mde-chart-print-details: none;
      }
      ::slotted(mde-ui-slide:not(:last-of-type)) { break-after: page; }
    }
  </style>
  <section class="deck">
    <header>
      <p class="title"></p>
      <div class="tools">
        <button type="button" class="overview-button" aria-pressed="false">All slides</button>
        <button type="button" class="notes" aria-pressed="false">Notes</button>
        <button type="button" class="presenter">Presenter view</button>
        <button type="button" class="print">Print / PDF</button>
        <button type="button" class="hide-controls" hidden>Hide controls</button>
        <button type="button" class="present">Present</button>
      </div>
    </header>
    <div class="stage" tabindex="0" role="group" aria-label="Slide stage" aria-describedby="shortcuts">
      <span id="shortcuts" class="hint">Use Left or Right Arrow, Page Up or Page Down, Home or End. Escape closes the slide overview or presentation.</span>
      <div class="slides"><slot></slot></div>
      <div class="overview" role="group" aria-label="All slides" hidden></div>
      <p class="message empty" hidden>Add a slide block inside this presentation.</p>
    </div>
    <footer>
      <span class="counter" aria-live="polite"></span>
      <progress aria-label="Slide progress"></progress>
      <nav aria-label="Slide navigation">
        <button class="previous" type="button">Previous</button>
        <button class="next" type="button">Next</button>
      </nav>
    </footer>
    <button type="button" class="show-controls" hidden>Show controls</button>
    <p class="message status" role="status" hidden></p>
  </section>
`
