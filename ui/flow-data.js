export function flowSteps(source) {
  return source
    .split(/->|→/u)
    .map((step) => step.trim())
    .filter(Boolean)
}
