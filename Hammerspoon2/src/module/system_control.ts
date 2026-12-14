// Volume and media playback controls in a modal environment.

import * as modal from "../lib/modal";

const MODE = "systemControl";
const VOLUME_STEP = 0.05; // HS2 volume range is 0.0 - 1.0

const WORK_WIFI_SSID = "ZDYK";
const BUILTIN_SPEAKER_NAME = "MacBook Pro扬声器";

function adjustVolume(delta: number): void {
	const device = hs.audiodevice.defaultOutputDevice();
	if (!device || device.volume === null) {
		return;
	}
	device.volume = Math.min(1, Math.max(0, device.volume + delta));
}

// Lower the built-in speakers when the work Wi-Fi is joined.
function lowerSpeakersOnWorkWifi(): void {
	if (hs.wifi.currentNetwork() !== WORK_WIFI_SSID) {
		return;
	}
	const device = hs.audiodevice.findDeviceByName(BUILTIN_SPEAKER_NAME);
	if (!device || device.volume === null) {
		return;
	}
	device.volume = 0;
}

export function init(config: Config): void {
	modal.register(MODE);

	modal.bind(MODE, { modifiers: [], key: "=", description: "Volume Up" }, () => {
		adjustVolume(VOLUME_STEP);
	});
	modal.bind(MODE, { modifiers: [], key: "-", description: "Volume down" }, () => {
		adjustVolume(-VOLUME_STEP);
	});
	modal.bind(MODE, { modifiers: [], key: "0", description: "Change mutedness status" }, () => {
		const device = hs.audiodevice.defaultOutputDevice();
		if (!device) {
			return;
		}
		device.muted = !device.muted;
	});

	modal.bind(MODE, { modifiers: [], key: "]", description: "Next" }, () => {
		hs.eventtap.systemKeyStroke("NEXT");
	});
	modal.bind(MODE, { modifiers: [], key: "[", description: "Previous" }, () => {
		hs.eventtap.systemKeyStroke("PREVIOUS");
	});
	modal.bind(MODE, { modifiers: [], key: "p", description: "Play/Pause" }, () => {
		hs.eventtap.systemKeyStroke("PLAY");
	});

	hs.hotkey.bind(config.hyper, "s", () => {
		modal.activate(MODE, { label: "SYSTEM" });
	});

	hs.wifi.on("ssidChange", lowerSpeakersOnWorkWifi);
	lowerSpeakersOnWorkWifi(); // In case the work Wi-Fi is already joined at launch.
}
