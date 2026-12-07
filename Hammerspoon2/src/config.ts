// Config entry point; required by ../init.js (compiled to ./compiled/).

import { init as initAppSwitcher } from "./module/app_switcher";
import { init as initImeControl } from "./module/ime_control";
import { init as initSystemControl } from "./module/system_control";
import { init as initWindowMgr } from "./module/window_mgr";

export const ime = {
	ENGLISH_IME: "com.apple.keylayout.ABC",
	CHINESE_IME: "com.apple.inputmethod.SCIM.ITABC",
};

export const config: Config = {
	hyper: ["cmd", "alt", "ctrl"],

	modes: {
		apps: "o",
		window_mgr: "w",
	},

	apps: [
		{ key: "b", name: "Google Chrome", id: "com.google.Chrome", direct: true },
		{
			key: "t",
			name: "Ghostty",
			id: "com.mitchellh.ghostty",
			ime: ime.ENGLISH_IME,
			direct: true,
		},
		{
			key: "i",
			name: "Jetbrains Intellij IDEA",
			id: "com.jetbrains.intellij",
			ime: ime.ENGLISH_IME,
			direct: true,
		},
		{ key: "x", name: "微信", id: "com.tencent.xinWeChat", ime: ime.CHINESE_IME, direct: true },
		{
			key: "c",
			name: "企业微信",
			id: "com.tencent.WeWorkMac",
			ime: ime.CHINESE_IME,
			direct: true,
		},
	],

	windowMgr_keys: {
		stepMove: [
			{ direction: "up", key: "w", description: "Move Upward" },
			{ direction: "down", key: "s", description: "Move Downward" },
			{ direction: "left", key: "a", description: "Move Leftward" },
			{ direction: "right", key: "d", description: "Move Rightward" },
		],
		stepResize: [
			{ direction: "up", key: "k", description: "Shrink Height" },
			{ direction: "down", key: "j", description: "Grow Height" },
			{ direction: "left", key: "h", description: "Shrink Width" },
			{ direction: "right", key: "l", description: "Grow Width" },
		],
		moveAndResize: [
			{ key: "h", mode: "halfleft", description: "Left Half" },
			{ key: "l", mode: "halfright", description: "Right Half" },
			{ key: "k", mode: "halfup", description: "Top Half" },
			{ key: "j", mode: "halfdown", description: "Bottom Half" },

			{ key: "y", mode: "cornerNW", description: "NorthWest Corner" },
			{ key: "o", mode: "cornerNE", description: "NorthEast Corner" },
			{ key: "u", mode: "cornerSW", description: "SouthWest Corner" },
			{ key: "i", mode: "cornerSE", description: "SouthEast Corner" },

			{ key: "f", mode: "fullscreen", description: "Fullscreen" },
			{ key: "c", mode: "center", description: "Center Window" },

			{ key: "=", mode: "expand", description: "Stretch Outward" },
			{ key: "-", mode: "shrink", description: "Shrink Inward" },
		],
		moveToScreen: [
			{ key: "left", direction: "left", description: "Move to Left Monitor" },
			{ key: "right", direction: "right", description: "Move to Right Monitor" },
		],
		undo: {
			key: "delete",
			label: "Undo Window Manipulation",
		},
		centerCursor: {
			key: "`",
			label: "Center Cursor",
		},
	},
};


initSystemControl(config);
initAppSwitcher(config);
initImeControl(config);
initWindowMgr(config);
