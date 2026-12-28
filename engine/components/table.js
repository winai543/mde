import { createElement, Search } from 'lucide'
import { defineComponent, createButton } from './shared.js'
import { emitMdeEvent } from '../events.js'

defineComponent(
  'table',
  function initializeTable(host, shadowRoot) {
    const table = host.querySelector('table')
    const tableBody = table?.tBodies[0]
    const headers = Array.from(table?.tHead?.rows[0]?.cells ?? [])
    if (!tableBody || !headers.length) return
    const search = document.createElement('input')
    search.type = 'search'
    search.placeholder = 'Filter rows…'
    search.setAttribute('aria-label', 'Filter rows')
    const results = document.createElement('span')
    results.className = 'table-results'
    results.setAttribute('role', 'status')
    const updateCount = (visible) => {
      results.textContent = `${visible} of ${tableBody.rows.length} rows`
    }
    updateCount(tableBody.rows.length)
    search.oninput = () => {
      const query = search.value.trim()
      const needle = query.toLowerCase()
      let visible = 0
      for (const row of tableBody.rows) {
        row.hidden = !row.textContent.toLowerCase().includes(needle)
        if (!row.hidden) visible++
      }
      updateCount(visible)
      emitMdeEvent(host, 'mde-table-filter', {
        query,
        visibleRows: visible,
        totalRows: tableBody.rows.length,
      })
    }
    const toolbar = document.createElement('div')
    toolbar.className = 'table-toolbar'
    const filter = document.createElement('div')
    filter.className = 'table-filter'
    const icon = createElement(Search)
    icon.setAttribute('aria-hidden', 'true')
    filter.append(icon, search)
    toolbar.append(filter, results)
    shadowRoot.prepend(toolbar)

    const viewport = document.createElement('div')
    viewport.className = 'table-viewport'
    const slot = shadowRoot.querySelector('slot')
    slot.replaceWith(viewport)
    viewport.append(slot)
    const collator = new Intl.Collator(undefined, {
      numeric: true,
      sensitivity: 'base',
    })
    const sortButtons = headers.map((header, columnIndex) => {
      const label = header.textContent.trim()
      header.scope = 'col'
      const sortButton = createButton(
        'Sort ' + header.textContent,
        null,
        () => {
          const ascending = header.getAttribute('aria-sort') !== 'ascending'
          headers.forEach((columnHeader) =>
            columnHeader.removeAttribute('aria-sort'),
          )
          sortButtons.forEach((columnButton) => {
            columnButton.textContent = '↕'
          })
          header.setAttribute(
            'aria-sort',
            ascending ? 'ascending' : 'descending',
          )
          sortButton.textContent = ascending ? '↑' : '↓'
          const sortedRows = Array.from(tableBody.rows).sort(
            (leftRow, rightRow) => {
              const order = collator.compare(
                leftRow.cells[columnIndex]?.textContent ?? '',
                rightRow.cells[columnIndex]?.textContent ?? '',
              )
              return ascending ? order : -order
            },
          )
          tableBody.append(...sortedRows)
          emitMdeEvent(host, 'mde-table-sort', {
            column: columnIndex,
            label,
            direction: ascending ? 'ascending' : 'descending',
          })
        },
      )
      sortButton.className = 'mde-sort'
      sortButton.textContent = '↕'
      header.append(sortButton)
      return sortButton
    })
  },
  `
    :host {
      border: 1px solid var(--mde-border, #e5e5ec);
      border-radius: 12px;
      overflow: hidden;
    }
    .table-toolbar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px 12px;
      padding: 10px 12px;
      border-bottom: 1px solid var(--mde-border, #e5e5ec);
    }
    .table-results {
      color: var(--mde-muted, #646478);
      font-size: .85em;
    }
    .table-filter {
      display: flex;
      align-items: center;
      gap: 8px;
      width: min(100%, 16rem);
      box-sizing: border-box;
      padding-inline: 10px;
      border-radius: 7px;
      border: 1px solid var(--mde-border, #e5e5ec);
    }
    .table-filter svg {
      color: var(--mde-muted, #777988);
    }
    .table-filter:focus-within {
      border-color: var(--mde-accent, #7047e9);
      outline: 1px solid var(--mde-accent, #7047e9);
      outline-offset: 1px;
    }
    input {
      box-sizing: border-box;
      flex: 1;
      min-width: 0;
      padding: 5px 0;
      border: 0;
      outline: 0;
      background: transparent;
      font-size: .9em;
    }
    .table-viewport {
      overflow-x: auto;
    }
  `,
)
