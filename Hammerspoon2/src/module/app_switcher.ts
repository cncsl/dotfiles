import * as modal from "../lib/modal";

const MODE = "appSelector";
const MODAL_LABEL = "应 用 列 表";

export function init(config: Config): void {
  modal.register(MODE, MODAL_LABEL);

  for (const app of config.apps) {
    modal.bind(
      MODE,
      { modifiers: [], key: app.key, description: app.name },
      () => {
        void hs.application.launchOrFocus(app.id);
        modal.deactivateCurrentModal();
      },
    );

    if (app.direct) {
      hs.hotkey.bind(config.hyper, app.key, () => {
        void hs.application.launchOrFocus(app.id);
      });
    }
  }

  hs.hotkey.bind(config.hyper, config.modes.apps, () => {
    modal.activate(MODE, { color: "#FFBD2E", showCheatsheet: true });
  });
}
