/**
 * Provides a higher-level API for managing Hammerspoon 2 hotkey modals.
 *
 * Tracks registered keybindings and their descriptions, enabling a
 * which-key-style cheatsheet while a modal is active. All visual rendering
 * (the compact indicator and the cheatsheet) is built here on top of the
 * generic {@link overlay} primitive.
 */

import * as overlay from "./overlay";

export interface KeyBinding {
  readonly modifiers: readonly string[];
  readonly key: string | number;
  readonly description: string;
}

export interface ActivateOptions {
  /** Accent color (hex) used for the indicator border/text. */
  color?: string;
  /** Overrides the modal's registered label for the indicator/cheatsheet. */
  label?: string;
  /** Also show the which-key cheatsheet listing the mode's bindings. */
  showCheatsheet?: boolean;
}

interface ModalEntry {
  /** {@link HSHotkeyModal} instance */
  instance: HSHotkeyModal;

  bindings: KeyBinding[];
  /** Optional label shown in the indicator and cheatsheet */
  label?: string;
  /** Accent color (hex) used for the indicator and cheatsheet. */
  color?: string;
}

const modalRegistry = new Map<string, ModalEntry>();

let activeModalId: string | undefined;
let activeModalCheatsheetShowing: boolean = false;

const MODIFIER_SYMBOLS: Record<string, string> = {
  cmd: "⌘",
  command: "⌘",
  shift: "⇧",
  alt: "⌥",
  option: "⌥",
  ctrl: "⌃",
  control: "⌃",
  fn: "fn",
};

// ---------------------------------------------------------------------------
// Rendering (canvas element builders)
// ---------------------------------------------------------------------------

interface Rgb {
  red: number;
  green: number;
  blue: number;
}

/** Parse #rgb or #rrggbb into an {red,green,blue} object (0..1). */
function hexToRgb(hex: string): Rgb {
  let value = hex.replace("#", "");
  if (value.length === 3) {
    value = value
      .split("")
      .map((c) => c + c)
      .join("");
  }
  const r = parseInt(value.slice(0, 2), 16) / 255;
  const g = parseInt(value.slice(2, 4), 16) / 255;
  const b = parseInt(value.slice(4, 6), 16) / 255;
  return { red: r || 0, green: g || 0, blue: b || 0 };
}

/** A keybinding already formatted for display in the cheatsheet. */
interface CheatsheetRow {
  key: string;
  description: string;
}

/** Format a key binding into a compact display string (e.g. `⇧ k`). */
function formatKey(modifiers: readonly string[], key: string | number): string {
  const prefix = modifiers
    .map((modifier) => modifier.toLowerCase())
    .map((modifier) => MODIFIER_SYMBOLS[modifier] ?? modifier)
    .join(" + ");
  return `${prefix} ${String(key).toLowerCase()}`
}

/** Fixed size (points) and text metrics of the compact modal indicator. */
const INDICATOR_SIZE = { w: 420, h: 104 };
const INDICATOR_TEXT_SIZE = 28;
const INDICATOR_TEXT_FONT = "Helvetica";

/** A cell rectangle that a text element is vertically centered within. */
interface TextCell {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Build a text element vertically centered within `cell`.
 *
 * The runtime has no vertical text alignment, so measure the rendered text and
 * offset the frame so that its bounding box is centered within the cell.
 */
function centeredText(
  canvas: HSCanvas,
  cell: TextCell,
  text: string,
  font: { textFont: string; textSize: number; textWeight: "bold" | "regular" },
  textColor: HSCanvasColor,
  textAlignment: "left" | "center",
): HSCanvasElement {
  const measured = canvas.minimumTextSize(font, text);
  const textHeight = "h" in measured ? measured.h : font.textSize;
  return {
    type: "text",
    text,
    textFont: font.textFont,
    textSize: font.textSize,
    textWeight: font.textWeight,
    textColor,
    textAlignment,
    frame: {
      x: cell.x,
      y: cell.y + (cell.h - textHeight) / 2,
      w: cell.w,
      h: textHeight,
    },
  };
}

/** Build the elements of the compact modal indicator. */
function indicatorElements(
  label: string,
  color: string,
  { w, h }: overlay.OverlayFrame,
  canvas: HSCanvas,
): HSCanvasElement[] {
  const rgb = hexToRgb(color);
  return [
    {
      type: "rectangle",
      action: "fill",
      fillColor: { red: 0.1, green: 0.1, blue: 0.12, alpha: 0.82 },
      roundedRectRadii: 10,
      frame: { x: 0, y: 0, w, h },
    },
    {
      type: "rectangle",
      action: "stroke",
      strokeWidth: 2,
      strokeColor: { ...rgb, alpha: 0.95 },
      roundedRectRadii: 10,
      frame: { x: 1, y: 1, w: w - 2, h: h - 2 },
    },
    centeredText(
      canvas,
      { x: 0, y: 0, w, h },
      label,
      {
        textFont: INDICATOR_TEXT_FONT,
        textSize: INDICATOR_TEXT_SIZE,
        textWeight: "bold",
      },
      { ...rgb, alpha: 1 },
      "center",
    ),
  ];
}

/**
 * Build the elements of the which-key cheatsheet.
 *
 * The title is centered in the top row; the bindings are laid out two per row
 * in the remaining area, filling the left column before the right one.
 */
function cheatsheetElements(
  title: string,
  rows: CheatsheetRow[],
  color: string,
  { w, h }: overlay.OverlayFrame,
  canvas: HSCanvas,
): HSCanvasElement[] {
  const rgb = hexToRgb(color);

  // Layout constants, in points.
  const padding = 28;
  const titleHeight = 60;
  const columns = 2;
  const columnGap = 24;
  const keyColumnWidth = 88;

  const elements: HSCanvasElement[] = [
    // Background panel.
    {
      type: "rectangle",
      action: "fill",
      fillColor: { red: 0.1, green: 0.1, blue: 0.12, alpha: 0.82 },
      roundedRectRadii: 10,
      frame: { x: 0, y: 0, w, h },
    },
    // Accent border.
    {
      type: "rectangle",
      action: "stroke",
      strokeWidth: 2,
      strokeColor: { ...rgb, alpha: 0.95 },
      roundedRectRadii: 10,
      frame: { x: 1, y: 1, w: w - 2, h: h - 2 },
    },
    // Title, centered in the top row.
    centeredText(
      canvas,
      { x: padding, y: padding, w: w - padding * 2, h: titleHeight },
      title,
      { textFont: "Helvetica", textSize: 28, textWeight: "bold" },
      { ...rgb, alpha: 1 },
      "center",
    ),
    // Divider under the title.
    {
      type: "rectangle",
      action: "stroke",
      strokeWidth: 1,
      strokeColor: { ...rgb, alpha: 0.35 },
      frame: {
        x: padding,
        y: padding + titleHeight,
        w: w - padding * 2,
        h: 0,
      },
    },
  ];

  // Bindings, two per row.
  const columnWidth = (w - padding * 2 - columnGap) / columns;
  const rowCount = Math.ceil(rows.length / columns);
  const areaTop = padding + titleHeight + padding;
  const areaHeight = h - areaTop - padding;
  const rowHeight = rowCount > 0 ? areaHeight / rowCount : areaHeight;

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const column = i % columns;
    const rowIndex = Math.floor(i / columns);
    const cellX = padding + column * (columnWidth + columnGap);
    const cellY = areaTop + rowIndex * rowHeight;

    // Key, bold and left-aligned in its column.
    elements.push(
      centeredText(
        canvas,
        { x: cellX, y: cellY, w: keyColumnWidth, h: rowHeight },
        row.key,
        { textFont: "Helvetica", textSize: 16, textWeight: "bold" },
        { ...rgb, alpha: 1 },
        "left",
      ),
    );

    // Description, left-aligned next to the key.
    elements.push(
      centeredText(
        canvas,
        {
          x: cellX + keyColumnWidth,
          y: cellY,
          w: columnWidth - keyColumnWidth,
          h: rowHeight,
        },
        row.description,
        { textFont: "Helvetica", textSize: 16, textWeight: "regular" },
        { red: 0.9, green: 0.9, blue: 0.9, alpha: 1 },
        "left",
      ),
    );
  }

  return elements;
}

// ---------------------------------------------------------------------------
// Modal lifecycle
// ---------------------------------------------------------------------------

/**
 * Register a new modal keybinding environment.
 *
 * Each modal is automatically assigned two built-in bindings:
 * - `Tab`: Toggle the which-key cheatsheet.
 * - `Escape`: Deactivate the current modal.
 *
 * Register custom keybindings using {@link bind} after registration.
 *
 * @param modalId Unique identifier of the modal.
 * @param label The label shown for this modal.
 * @param onExit Optional cleanup to run when this modal is deactivated
 */
export function register(
  modalId: string,
  label?: string,
  onExit?: () => void,
): void {
  if (modalRegistry.has(modalId)) {
    throw new Error(`Modal "${modalId}" is already registered`);
  }
  const modal = hs.hotkey.createModal();
  if (onExit) {
    modal.onExit = onExit;
  }
  modalRegistry.set(modalId, {
    instance: modal,
    bindings: [],
    label,
  });

  // Built-in keybindings.
  bind(
    modalId,
    { modifiers: [], key: "tab", description: "show which-key" },
    () => toggleCheatsheet(),
  );
  bind(
    modalId,
    { modifiers: [], key: "escape", description: "deactivate current modal" },
    () => deactivateCurrentModal(),
  );
}

/**
 * Returns the specified modal entry, or the active modal entry
 * when no modal ID is provided.
 *
 * @param modalId The modal identifier. Defaults to the active modal.
 * @throws {Error} If the specified modal is not registered or no modal is active.
 */
function getModal(modalId?: string): ModalEntry {
  const id = modalId ?? activeModalId;
  if (!id) {
    throw new Error("No modal is currently active");
  }
  const result = modalRegistry.get(id);
  if (!result) {
    throw new Error(`Modal "${id}" is not registered`);
  }
  return result;
}

/**
 * Bind a key in the given modal environment.
 *
 * @param modalId the modal identifier to bind the key in.
 * @param keyBinding the key, modifiers and description to bind.
 * @param pressed Callback invoked when the key is pressed.
 * @param released Optional callback invoked when the key is released.
 */
export function bind(
  modalId: string,
  keyBinding: KeyBinding,
  pressed: () => void,
  released?: () => void,
): void {
  const modal = getModal(modalId);
  const { modifiers, key, description } = keyBinding;
  modal.instance.bind([...modifiers], key, pressed, released ?? null);
  modal.bindings.push({
    modifiers: [...modifiers],
    key,
    description,
  });
}

/**
 * Activates the specified modal.
 *
 * Optionally displays the which-key cheatsheet or a modal indicator.
 *
 * @param modalId The modal identifier.
 * @param opts Activation and display options.
 */
export function activate(modalId: string, opts: ActivateOptions = {}): void {
  const modal = getModal(modalId);
  if (activeModalId !== modalId) {
    if (activeModalId) {
      deactivateCurrentModal();
    }
    modal.instance.enter();
    activeModalId = modalId;
  }

  const { color, label, showCheatsheet } = opts;
  if (label !== undefined) {
    modal.label = label;
  }
  modal.color = color;
  if (showCheatsheet) {
    toggleCheatsheet();
  } else {
    showIndicator(modal.label ?? modalId, color ?? "#FFFFFF");
  }
}

/**
 * Deactivate the current active modal.
 *
 * Hides the modal indicator and any visible cheatsheet.
 */
export function deactivateCurrentModal(): void {
  if (activeModalId) {
    const modal = getModal(activeModalId);
    modal.instance.exit();
    overlay.hide();
    activeModalId = undefined;
    activeModalCheatsheetShowing = false;
  }
}

/** Show the compact indicator (the modal label) on every screen. */
function showIndicator(label: string, color: string): void {
  overlay.show({
    size: INDICATOR_SIZE,
    render: (frame, canvas) => indicatorElements(label, color, frame, canvas),
  });
}

/** Show the which-key cheatsheet (occupying a quarter of each screen). */
function showCheatsheet(
  title: string,
  rows: CheatsheetRow[],
  color: string,
): void {
  overlay.show({
    size: (area) => ({ w: area.w / 2, h: area.h / 2 }),
    render: (frame, canvas) =>
      cheatsheetElements(title, rows, color, frame, canvas),
  });
}

/**
 * toggle the which-key cheatsheet for the active modal.
 *
 * The cheatsheet and the plain indicator are mutually exclusive: toggling the
 * cheatsheet on hides the indicator and lists every binding, while toggling it
 * off restores the indicator.
 */
export function toggleCheatsheet(): void {
  if (!activeModalId) {
    //should be unreachable.
    throw new Error("No activating modal");
  }

  const modal = getModal(activeModalId);
  const title = modal.label ?? activeModalId;
  const color = modal.color ?? "#FFFFFF";

  if (activeModalCheatsheetShowing) {
    activeModalCheatsheetShowing = false;
    showIndicator(title, color);
    return;
  }

  const rows: CheatsheetRow[] = modal.bindings.map((binding) => ({
    key: formatKey(binding.modifiers, binding.key),
    description: binding.description,
  }));
  activeModalCheatsheetShowing = true;
  showCheatsheet(title, rows, color);
}
