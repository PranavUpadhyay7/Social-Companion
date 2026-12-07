// Arrow keys move along a row or list of options, as tab lists and listboxes do.
export function moveWithin(event, { vertical = false, select = true } = {}) {
  const [back, on] = vertical ? ["ArrowUp", "ArrowDown"] : ["ArrowLeft", "ArrowRight"];
  if (event.key !== back && event.key !== on) return;
  event.preventDefault();
  event.stopPropagation();
  const options = [...event.currentTarget.querySelectorAll("[data-option]")];
  const at = options.indexOf(document.activeElement);
  const next = options[(Math.max(at, 0) + (event.key === on ? 1 : options.length - 1)) % options.length];
  next?.focus();
  if (select) next?.click();
}
