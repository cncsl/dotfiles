// Port of Spoons/WinWin.spoon (init.lua).
// Window move/resize helpers driven by the window-management modal.

const GRID_PARTS = 30;
const HISTORY_LIMIT = 100;

/** Smallest dimension (points) a window may be shrunk to. */
const MIN_WINDOW_SIZE = 100;

// Per-window undo history of frames (most recent last).
const frameHistory = new Map<number, HSRect[]>();

function focusedWindow(): HSWindow | null {
  return hs.window.focusedWindow();
}

function noWindow(): void {
  hs.ui.alert("No focused window!").duration(1).show();
}

function pushHistory(id: number, frame: HSRect): void {
  const list = frameHistory.get(id) ?? [];
  list.push(new HSRect(frame.x, frame.y, frame.w, frame.h));
  if (list.length > HISTORY_LIMIT) {
    list.shift();
  }
  frameHistory.set(id, list);
}

/** Clamp a rect so it stays within `area`, with size in [MIN_WINDOW_SIZE, screen]. */
function clampRect(rect: HSRect, area: HSRect): HSRect {
  const w = Math.min(Math.max(rect.w, MIN_WINDOW_SIZE), area.w);
  const h = Math.min(Math.max(rect.h, MIN_WINDOW_SIZE), area.h);
  const x = Math.min(Math.max(rect.x, area.x), area.x + area.w - w);
  const y = Math.min(Math.max(rect.y, area.y), area.y + area.h - h);
  return new HSRect(x, y, w, h);
}

/** Remember the focused window's current frame so it can be undone. */
export function stash(): void {
  const win = focusedWindow();
  if (!win) {
    return;
  }
  const frame = win.frame;
  if (!frame) {
    return;
  }
  pushHistory(win.id, frame);
}

/** Clear all frame history (called when the window-manager modal closes). */
export function clearHistory(): void {
  frameHistory.clear();
}

/** Move the focused window by one grid step in the given direction. */
export function stepMove(direction: MoveDirection): void {
  const win = focusedWindow();
  if (!win) {
    noWindow();
    return;
  }
  const screen = win.screen;
  const frame = win.frame;
  if (!screen || !frame) {
    return;
  }

  const stepW = screen.fullFrame.w / GRID_PARTS;
  const stepH = screen.fullFrame.h / GRID_PARTS;
  let { x, y } = frame;
  if (direction === "left") {
    x -= stepW;
  } else if (direction === "right") {
    x += stepW;
  } else if (direction === "up") {
    y -= stepH;
  } else if (direction === "down") {
    y += stepH;
  }

  win.frame = new HSRect(x, y, frame.w, frame.h);
}

/** Resize the focused window by one grid step in the given direction. */
export function stepResize(direction: MoveDirection): void {
  const win = focusedWindow();
  if (!win) {
    noWindow();
    return;
  }
  const screen = win.screen;
  const frame = win.frame;
  if (!screen || !frame) {
    return;
  }

  const stepW = screen.fullFrame.w / GRID_PARTS;
  const stepH = screen.fullFrame.h / GRID_PARTS;
  let { w, h } = frame;
  if (direction === "left") {
    w -= stepW;
  } else if (direction === "right") {
    w += stepW;
  } else if (direction === "up") {
    h -= stepH;
  } else if (direction === "down") {
    h += stepH;
  }

  win.frame = new HSRect(frame.x, frame.y, w, h);
}

/** Move and/or resize the focused window to a preset layout. */
export function moveAndResize(option: LayoutMode): void {
  const win = focusedWindow();
  if (!win) {
    noWindow();
    return;
  }
  const screen = win.screen;
  const frame = win.frame;
  if (!screen || !frame) {
    return;
  }

  const area = screen.fullFrame;
  const halfW = area.w / 2;
  const halfH = area.h / 2;
  const stepW = area.w / GRID_PARTS;
  const stepH = area.h / GRID_PARTS;

  let rect: HSRect | null = null;
  switch (option) {
    case "halfleft":
      rect = new HSRect(area.x, area.y, halfW, area.h);
      break;
    case "halfright":
      rect = new HSRect(area.x + halfW, area.y, halfW, area.h);
      break;
    case "halfup":
      rect = new HSRect(area.x, area.y, area.w, halfH);
      break;
    case "halfdown":
      rect = new HSRect(area.x, area.y + halfH, area.w, halfH);
      break;
    case "cornerNW":
      rect = new HSRect(area.x, area.y, halfW, halfH);
      break;
    case "cornerNE":
      rect = new HSRect(area.x + halfW, area.y, halfW, halfH);
      break;
    case "cornerSW":
      rect = new HSRect(area.x, area.y + halfH, halfW, halfH);
      break;
    case "cornerSE":
      rect = new HSRect(area.x + halfW, area.y + halfH, halfW, halfH);
      break;
    case "fullscreen":
      rect = new HSRect(area.x, area.y, area.w, area.h);
      break;
    case "center":
      win.centerOnScreen();
      return;
    case "expand":
      rect = clampRect(
        new HSRect(
          frame.x - stepW,
          frame.y - stepH,
          frame.w + stepW * 2,
          frame.h + stepH * 2,
        ),
        area,
      );
      break;
    case "shrink":
      rect = clampRect(
        new HSRect(
          frame.x + stepW,
          frame.y + stepH,
          frame.w - stepW * 2,
          frame.h - stepH * 2,
        ),
        area,
      );
      break;
    default: {
      // Enforce exhaustiveness: adding a LayoutMode without a case breaks the build.
      const _exhaustive: never = option;
      console.error("Unhandled layout mode", _exhaustive);
      return;
    }
  }

  if (rect) {
    win.frame = rect;
  }
}

/** Move the focused window to an adjacent screen (keeping its size, centered). */
export function moveToScreen(direction: MoveDirection | "next"): void {
  const win = focusedWindow();
  if (!win) {
    noWindow();
    return;
  }
  const screen = win.screen;
  const frame = win.frame;
  if (!screen || !frame) {
    return;
  }

  let target: HSScreen | null = null;
  if (direction === "left") {
    target = screen.toWest();
  } else if (direction === "right") {
    target = screen.toEast();
  } else if (direction === "up") {
    target = screen.toNorth();
  } else if (direction === "down") {
    target = screen.toSouth();
  } else if (direction === "next") {
    target = screen.next();
  }
  if (!target) {
    return;
  }

  const area = target.fullFrame;
  const x = area.x + (area.w - frame.w) / 2;
  const y = area.y + (area.h - frame.h) / 2;
  win.frame = new HSRect(x, y, frame.w, frame.h);
}

/** Restore the most recent frame stored for the focused window. */
export function undo(): void {
  const win = focusedWindow();
  if (!win) {
    noWindow();
    return;
  }
  const list = frameHistory.get(win.id);
  if (!list || list.length === 0) {
    return;
  }
  const previous = list.pop();
  if (previous) {
    win.frame = previous;
  }
}

/** Move the mouse cursor to the center of the focused window (or screen). */
export function centerCursor(): void {
  const win = focusedWindow();
  if (!win) {
    const screen = hs.screen.main();
    if (!screen) {
      return;
    }
    const area = screen.fullFrame;
    hs.mouse.setAbsolutePosition(area.x + area.w / 2, area.y + area.h / 2);
    return;
  }
  const frame = win.frame;
  if (!frame) {
    return;
  }
  hs.mouse.setAbsolutePosition(frame.x + frame.w / 2, frame.y + frame.h / 2);
}
