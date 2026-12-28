const test = require("node:test");
const assert = require("node:assert/strict");

const fs = require("node:fs");
const { readTokens } = require("../src/services/createCatchers.js");

function restoreTokens(t, previous) {
  t.after(() => {
    if (previous === undefined) delete process.env.TOKENS;
    else process.env.TOKENS = previous;
  });
}

function useTokens(t, value) {
  const previous = process.env.TOKENS;
  process.env.TOKENS = value;
  restoreTokens(t, previous);
}

function useTokensFile(t, value) {
  const previous = process.env.TOKENS;
  delete process.env.TOKENS;
  restoreTokens(t, previous);
  t.mock.method(fs, "readFileSync", () => value);
}

test("readTokens parses one token and guild ID per account", (t) => {
  useTokens(t, "token-one guild-one\ntoken-two guild-two");

  assert.deepEqual(readTokens(), [
    { token: "token-one", guildId: "guild-one", lineNumber: null },
    { token: "token-two", guildId: "guild-two", lineNumber: null },
  ]);
});

test("readTokens records line numbers from tokens.txt", (t) => {
  useTokensFile(t, "token-one guild-one\n\ntoken-two guild-two\n");

  assert.deepEqual(readTokens(), [
    { token: "token-one", guildId: "guild-one", lineNumber: 1 },
    { token: "token-two", guildId: "guild-two", lineNumber: 3 },
  ]);
});

test("readTokens rejects an empty file", (t) => {
  useTokens(t, "   ");
  assert.throws(() => readTokens(), /tokens\.txt is empty/);
});

test("readTokens reports the line with an unpaired token", (t) => {
  useTokensFile(t, "token-one guild-one\ntoken-without-guild\n");
  assert.throws(
    () => readTokens(),
    /tokens\.txt line 2 must contain token and guild ID pairs/
  );
});

test("readTokens accepts an optional browser preset as a 3rd field", (t) => {
  useTokensFile(
    t,
    "token-one guild-one edge\ntoken-two guild-two firefox\ntoken-three guild-three desktop\ntoken-four guild-four opera\ntoken-five guild-five safari\ntoken-six guild-six android\ntoken-seven guild-seven\n"
  );

  assert.deepEqual(readTokens(), [
    {
      token: "token-one",
      guildId: "guild-one",
      browser: "edge",
      lineNumber: 1,
    },
    {
      token: "token-two",
      guildId: "guild-two",
      browser: "firefox",
      lineNumber: 2,
    },
    {
      token: "token-three",
      guildId: "guild-three",
      browser: "desktop",
      lineNumber: 3,
    },
    {
      token: "token-four",
      guildId: "guild-four",
      browser: "opera",
      lineNumber: 4,
    },
    {
      token: "token-five",
      guildId: "guild-five",
      browser: "safari",
      lineNumber: 5,
    },
    {
      token: "token-six",
      guildId: "guild-six",
      browser: "android",
      lineNumber: 6,
    },
    { token: "token-seven", guildId: "guild-seven", lineNumber: 7 },
  ]);

  useTokensFile(t, "token-one guild-one invalid-browser\n");
  assert.throws(
    () => readTokens(),
    /tokens\.txt line 1 must contain token and guild ID pairs/
  );
});
