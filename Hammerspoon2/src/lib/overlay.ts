// Low-level helpers for drawing a persistent, centered, click-through panel on
// an hs.canvas overlay. This module deliberately knows nothing about modals,
// labels or keybindings: callers supply the panel size and the elements to
// draw, and every shown canvas is tracked here so they can be torn down
// together. Higher-level UI (the modal indicator, the which-key cheatsheet)
// lives in modal.ts and is built on top of this primitive.

let active: HSCanvas[] = [];

/** A rectangle in canvas-local coordinates (origin at the panel's top-left). */
export interface OverlayFrame {
	x: number;
	y: number;
	w: number;
	h: number;
}

/** Dimensions of an overlay panel, in points. */
export interface OverlaySize {
	w: number;
	h: number;
}

export interface OverlayOptions {
	/**
	 * Panel dimensions. Either a fixed size, or a function computing it from
	 * each screen's full frame (useful for proportional panels that adapt to
	 * every display).
	 */
	size: OverlaySize | ((screen: HSRect) => OverlaySize);
	/**
	 * Builds the elements to draw, in panel-local coordinates. Receives the
	 * canvas too, so builders can measure text (e.g. via `minimumTextSize`)
	 * before laying it out.
	 */
	render: (frame: OverlayFrame, canvas: HSCanvas) => HSCanvasElement[];
}

/**
 * Show (or replace) a centered panel on every screen.
 *
 * Any previously shown panel is destroyed first, so callers never accumulate
 * stale canvases and different panels are mutually exclusive.
 */
export function show({ size, render }: OverlayOptions): void {
	hide();

	for (const screen of hs.screen.all()) {
		const area = screen.fullFrame;
		const { w, h } = typeof size === "function" ? size(area) : size;
		if (w <= 0 || h <= 0) {
			continue;
		}

		const x = area.x + (area.w - w) / 2;
		const y = area.y + (area.h - h) / 2;

		const canvas = hs.canvas
			.create({ x, y, w, h })
			.level("floating")
			.behavior("canJoinAllSpaces")
			.ignoreMouseEvents(true)
			.clickActivating(false);

		canvas.appendElements(render({ x: 0, y: 0, w, h }, canvas));
		canvas.show(0.12);
		active.push(canvas);
	}
}

/** Hide the overlays, if any are showing. */
export function hide(): void {
	const canvases = active;
	for (const canvas of canvases) {
		canvas.destroy(0.12);
	}
	active = [];
}
