// Automatically switch the keyboard input source when an app is activated.

export function init(config: Config): void {
  hs.application.on("didActivate", (app) => {
    if (!app) {
      return;
    }
    const bundleID = app.bundleID;
    if (!bundleID) {
      return;
    }

    for (const entry of config.apps) {
      if (entry.id === bundleID && entry.ime) {
        if (!hs.keycodes.setSourceID(entry.ime)) {
          hs.ui.alert("Switch input method failed");
        }
        break;
      }
    }
  });
}
