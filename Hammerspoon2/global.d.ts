// Configuration types (ambient globals).

interface AppConfig {
	key: string;
	name: string;
	id: string;
	ime?: string;
	direct?: boolean;
}

/**
 * Horizontal/vertical direction shared by step-move, step-resize and move-to-screen.
 */
type MoveDirection = "left" | "right" | "up" | "down";

/**
 * Preset layouts offered by the window manager: halves, corners, fullscreen,
 * center, and the two grow/shrink steps.
 */
type LayoutMode =
	| "halfleft"
	| "halfright"
	| "halfup"
	| "halfdown"
	| "cornerNW"
	| "cornerNE"
	| "cornerSW"
	| "cornerSE"
	| "fullscreen"
	| "center"
	| "expand"
	| "shrink";

interface MoveKey {
	direction: MoveDirection;
	key: string;
	description: string;
}

interface ResizeKey {
	key: string;
	mode: LayoutMode;
	description: string;
}

interface WindowMgrKeys {
	stepMove: MoveKey[];
	stepResize: MoveKey[];
	moveAndResize: ResizeKey[];
	moveToScreen: MoveKey[];
	undo: { key: string; label: string };
	centerCursor: { key: string; label: string };
}

interface Config {
	hyper: string[];
	modes: {
		apps: string;
		window_mgr: string;
	};
	apps: AppConfig[];
	windowMgr_keys: WindowMgrKeys;
}
