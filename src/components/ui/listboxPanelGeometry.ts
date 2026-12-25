export type ListboxPanelGeometry = {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
};

const PANEL_Z_INDEX = 9999;

export function computeListboxPanelGeometry(
  trigger: HTMLElement,
  panelHeight: number,
): ListboxPanelGeometry {
  const rect = trigger.getBoundingClientRect();
  const margin = 8;
  const width = Math.max(rect.width, 200);
  let left = Math.max(margin, Math.min(rect.left, window.innerWidth - width - margin));
  const maxHeight = Math.min(320, window.innerHeight - margin * 2);
  const effectiveHeight = Math.min(Math.max(panelHeight, 80), maxHeight);
  let top = rect.bottom + 6;
  if (top + effectiveHeight > window.innerHeight - margin) {
    top = rect.top - effectiveHeight - 6;
  }
  top = Math.max(margin, top);
  return { top, left, width, maxHeight };
}

export const LISTBOX_PANEL_Z_INDEX = PANEL_Z_INDEX;