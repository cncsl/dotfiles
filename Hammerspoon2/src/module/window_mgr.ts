/**
 * window manager: bind keys for move / resize / layout window.
 */

import * as modal from "../lib/modal";
import * as winwin from "../lib/win_win";

const MODE = "windowManage";
const MODE_LABEL = "窗 口 管 理";

export function init(config: Config): void {
  const keys = config.windowMgr_keys;
  modal.register(MODE, MODE_LABEL, () => winwin.clearHistory());

  for (const item of keys.stepMove) {
    modal.bind(
      MODE,
      { modifiers: [], key: item.key, description: item.description },
      () => {
        winwin.stash();
        winwin.stepMove(item.direction);
      },
    );
  }

  for (const item of keys.moveAndResize) {
    modal.bind(
      MODE,
      { modifiers: [], key: item.key, description: item.description },
      () => {
        winwin.stash();
        winwin.moveAndResize(item.mode);
      },
    );
  }

  for (const item of keys.stepResize) {
    modal.bind(
      MODE,
      { modifiers: ["shift"], key: item.key, description: item.description },
      () => {
        winwin.stash();
        winwin.stepResize(item.direction);
      },
    );
  }

  for (const item of keys.moveToScreen) {
    modal.bind(
      MODE,
      { modifiers: [], key: item.key, description: item.description },
      () => {
        winwin.stash();
        winwin.moveToScreen(item.direction);
      },
    );
  }

  modal.bind(
    MODE,
    { modifiers: [], key: keys.undo.key, description: keys.undo.label },
    () => {
      winwin.undo();
    },
  );
  modal.bind(
    MODE,
    {
      modifiers: [],
      key: keys.centerCursor.key,
      description: keys.centerCursor.label,
    },
    () => {
      winwin.centerCursor();
    },
  );

  hs.hotkey.bind(config.hyper, config.modes.window_mgr, () => {
    modal.activate(MODE, { label: "窗口管理", showCheatsheet: false });
  });
}
