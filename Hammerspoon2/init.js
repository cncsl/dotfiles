// This file is loaded directly by Hammerspoon (plain JavaScript).
// Edit the .ts files, not this one; they are compiled into ./compiled/.

// ---------------------------------------------------------------------------
// Debug: recompile the TypeScript sources and reload the configuration.
// Bound to hyper + r (hyper = cmd + alt + ctrl, matching config.hyper).
//
// It is registered *before* loading the compiled output, so the hotkey still
// works when the compiled output is missing or broken.
// ---------------------------------------------------------------------------

let compiling = false;
async function compileAndReload() {
  if (compiling) {
    return;
  }

  const script = `
export NVM_DIR="$HOME/.nvm"

if [ ! -s "$NVM_DIR/nvm.sh" ]; then
  echo "nvm.sh not found: $NVM_DIR/nvm.sh" >&2
  exit 127
fi

source "$NVM_DIR/nvm.sh"

nvm use --silent || exit $?

echo "Node: $(command -v node)"
echo "NPM: $(command -v npm)"

npm run build
`;

  compiling = true;

  try {
    const result = await hs.task
      .builder("/bin/zsh")
      .withArgs("-c", script)
      .inDirectory(hs.appinfo.configDir)
      .run();
    console.log("Build completed:", result);

    if (result.exitCode === 0) {
      console.log("Build successful, reloading config...");
      hs.reload();
    } else {
      console.error("Build failed:", result.exitCode);
    }
  } catch (error) {
    console.error("Build process failed:", error);
    if (error.stdout) {
      console.log("stdout:", error.stdout);
    }
    if (error.stderr) {
      console.error("stderr:", error.stderr);
    }
  } finally {
    compiling = false;
  }
}

hs.hotkey.bind(["cmd", "alt", "ctrl"], "r", compileAndReload);

// Load the compiled TypeScript configuration.
require("./compiled/config.js");
