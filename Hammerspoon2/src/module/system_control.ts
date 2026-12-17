// Volume and media playback controls in a modal environment.

import * as modal from "../lib/modal";

const MODE = "systemControl";
const VOLUME_STEP = 0.05; // HS2 volume range is 0.0 - 1.0
const BRIGHTNESS_STEP = 0.1; // Display brightness range is 0.0 - 1.0

const WORK_WIFI_SSID = "ZDYK";
const BUILTIN_SPEAKER_NAME = "MacBook Pro扬声器";

// Prefix keys: while one of them is held down, the plain keys below act as
// shortcuts of the layer it selects.
const PREFIX_VOLUME = "v"; // volume and media playback
const PREFIX_BRIGHTNESS = "d"; // display brightness

function adjustVolume(delta: number): void {
  const device = hs.audiodevice.defaultOutputDevice();
  if (!device || device.volume === null) {
    return;
  }
  device.volume = Math.min(1, Math.max(0, device.volume + delta));
}

/** A display only exposes software brightness if it reports a level; most external monitors don't. */
function supportsBrightness(screen: HSScreen): boolean {
  return screen.getBrightness() !== null;
}

/** Warn once per modal session that the screen holding keyboard focus cannot be dimmed in software. */
function notifyBrightnessUnsupported(screen: HSScreen): void {
  hs.ui.alert(`「${screen.name}」不支持软件亮度调节`).duration(3).show();
}

function adjustBrightness(delta: number): void {
  const screen = hs.screen.main();
  if (!screen) {
    return;
  }
  const current = screen.getBrightness();
  if (current === null) {
    notifyBrightnessUnsupported(screen);
    return;
  }
  screen.setBrightness(Math.min(1, Math.max(0, current + delta)));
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
  // Prefix keys currently held down. Cleared when the modal exits so a key
  // released after leaving the modal cannot leave stale state behind.
  const held = new Set<string>();

  modal.register(MODE, "SYSTEM", () => {
    held.clear();
  });

  modal.bind(
    MODE,
    { modifiers: [], key: PREFIX_VOLUME, description: "Hold: volume/media" },
    () => held.add(PREFIX_VOLUME),
    () => held.delete(PREFIX_VOLUME),
  );
  modal.bind(
    MODE,
    { modifiers: [], key: PREFIX_BRIGHTNESS, description: "Hold: brightness" },
    () => {
      held.add(PREFIX_BRIGHTNESS);
      // Probe up front: tell the user right away when the focused screen
      // can't be dimmed in software, instead of "-" silently doing nothing.
      const screen = hs.screen.main();
      if (screen && !supportsBrightness(screen)) {
        notifyBrightnessUnsupported(screen);
      }
    },
    () => held.delete(PREFIX_BRIGHTNESS),
  );

  // "-" and "=" belong to both layers: brightness while "d" is held down,
  // volume while "v" is held down.
  modal.bind(
    MODE,
    { modifiers: [], key: "-", description: "Down (v/d)" },
    () => {
      if (held.has(PREFIX_BRIGHTNESS)) {
        adjustBrightness(-BRIGHTNESS_STEP);
      } else if (held.has(PREFIX_VOLUME)) {
        adjustVolume(-VOLUME_STEP);
      }
    },
  );
  modal.bind(MODE, { modifiers: [], key: "=", description: "Up (v/d)" }, () => {
    if (held.has(PREFIX_BRIGHTNESS)) {
      adjustBrightness(BRIGHTNESS_STEP);
    } else if (held.has(PREFIX_VOLUME)) {
      adjustVolume(VOLUME_STEP);
    }
  });

  modal.bind(
    MODE,
    { modifiers: [], key: "0", description: "Change mutedness status" },
    () => {
      if (held.has(PREFIX_VOLUME)) {
        const device = hs.audiodevice.defaultOutputDevice();
        if (!device) {
          return;
        }
        device.muted = !device.muted;
      }
    },
  );

  modal.bind(MODE, { modifiers: [], key: "]", description: "Next (v)" }, () => {
    if (held.has(PREFIX_VOLUME)) {
      hs.eventtap.systemKeyStroke("NEXT");
    }
  });
  modal.bind(
    MODE,
    { modifiers: [], key: "[", description: "Previous (v)" },
    () => {
      if (held.has(PREFIX_VOLUME)) {
        hs.eventtap.systemKeyStroke("PREVIOUS");
      }
    },
  );
  modal.bind(
    MODE,
    { modifiers: [], key: "p", description: "Play/Pause (v)" },
    () => {
      if (held.has(PREFIX_VOLUME)) {
        hs.eventtap.systemKeyStroke("PLAY");
      }
    },
  );

  hs.hotkey.bind(config.hyper, "s", () => {
    modal.activate(MODE, { label: "SYSTEM" });
  });

  hs.wifi.on("ssidChange", lowerSpeakersOnWorkWifi);
  lowerSpeakersOnWorkWifi(); // In case the work Wi-Fi is already joined at launch.
}
