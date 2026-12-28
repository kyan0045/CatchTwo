const { Catcher } = require("../classes/catcher.js");
const { wait } = require("./system.js");

const fs = require("node:fs");

const VALID_BROWSERS = new Set([
  "chrome",
  "brave",
  "edge",
  "firefox",
  "opera",
  "opera-gx",
  "operagx",
  "safari",
  "discord_desktop",
  "desktop",
  "discord-desktop",
  "discord_android",
  "android",
  "discord-android",
  "aliucord",
]);

let catchers = [];

// Parse tokens.txt (or TOKENS) into one { token, guildId, lineNumber } pair per account.
function readTokens() {
  const fromEnv = Boolean(process.env.TOKENS);
  let data;
  try {
    data = fromEnv
      ? process.env.TOKENS
      : fs.readFileSync("./tokens.txt", "utf-8");
  } catch (error) {
    throw new Error(`Unable to read tokens.txt: ${error.message}`, {
      cause: error,
    });
  }

  if (!data || !data.trim()) {
    throw new Error(
      "tokens.txt is empty. Add one 'token guildId' pair per account."
    );
  }

  const lines = data.split(/\r?\n/);
  const tokens = [];
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index].trim();
    if (!line) continue;

    const parts = line.split(/\s+/).filter(Boolean);
    const lineNumber = fromEnv ? null : index + 1;

    if (parts.length === 3 && VALID_BROWSERS.has(parts[2].toLowerCase())) {
      tokens.push({
        token: parts[0].trim(),
        guildId: parts[1].trim(),
        browser: parts[2].toLowerCase(),
        lineNumber,
      });
      continue;
    }

    if (parts.length % 2 !== 0) {
      const where = fromEnv ? "tokens.txt" : `tokens.txt line ${index + 1}`;
      throw new Error(
        `${where} must contain token and guild ID pairs; one value is missing a partner.`
      );
    }

    for (let part = 0; part < parts.length; part += 2) {
      const token = parts[part].trim();
      const guildId = parts[part + 1].trim();
      if (token && guildId) {
        tokens.push({
          token,
          guildId,
          lineNumber,
        });
      }
    }
  }

  if (tokens.length === 0) {
    throw new Error("tokens.txt has no complete token/guild ID pairs.");
  }

  return tokens;
}

const LOGIN_START_DELAY_MS = 250;

async function createCatchers() {
  const tokens = readTokens();
  await Promise.all(
    tokens.map(async ({ token, guildId, browser, lineNumber }, index) => {
      if (index > 0) await wait(index * LOGIN_START_DELAY_MS);
      await createCatcher(token, guildId, {
        accountNumber: index + 1,
        lineNumber,
        browser,
      });
    })
  );
}

async function createCatcher(token, guildId, account = {}) {
  const catcher = new Catcher(token, guildId, account);
  catchers.push(catcher);
  catcher.listen();
  catcher.login();
}

module.exports = { catchers, createCatchers, readTokens };
