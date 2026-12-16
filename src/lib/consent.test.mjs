import test from "node:test";
import assert from "node:assert/strict";
import { NONE, PREFERENCE, allowsMetrics, allowsReplay, bookingAllowed, choiceFromCookies, currentChoice, saveAndCountChoice, saveChoice } from "./consent.ts";
import { capture, sendContact, clearCampaign, COLLECTOR } from "./attribution.ts";

const header = value => "NEXT_LOCALE=es; " + PREFERENCE + "=" + value;
test("only current, unambiguous, explicit preferences allow measurement", () => {
  for (const cookies of ["", "unrelated=" + header("v1-11").split("; ")[1], header("v0-11"), header("v1-110"),
    header("v1-11") + "; " + header("v1-00"), header("undefined")]) {
    assert.equal(choiceFromCookies(cookies), null);
    assert.equal(bookingAllowed(new Headers({ cookie: cookies })), false);
  }
  for (const [value, metrics, replay] of [
    [NONE, false, false], ["v1-01", false, true], ["v1-10", true, false], ["v1-11", true, true],
  ]) {
    const cookie = header(value);
    const choice = choiceFromCookies(cookie);
    assert.equal(allowsMetrics(choice), metrics);
    assert.equal(allowsReplay(choice), replay);
    assert.equal(bookingAllowed(new Headers({ cookie })), metrics);
  }
});

test("privacy signals override any previous permission on direct calendar links", () => {
  for (const signal of ["dnt", "sec-gpc"]) {
    assert.equal(bookingAllowed(new Headers({ cookie: header("v1-11"), [signal]: "1" })), false);
  }
});

test("contact works without optional consent and no attribution leaves the tab", async () => {
  globalThis.window = { location: new URL("https://lavpharma.com/en?utm_source=linkedin") };
  globalThis.document = { cookie: "", referrer: "" };
  const stored = new Map();
  globalThis.sessionStorage = {
    getItem: (k) => stored.get(k), setItem: (k,v) => stored.set(k,v), removeItem: k => stored.delete(k),
  };
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push(url);
    if (url !== COLLECTOR) assert.deepEqual(Array.from(init.body.keys()), []);
    return { ok: true };
  };
  for (const cookie of ["",header(NONE),header("v1-01")]) {
    document.cookie = cookie;
    for (const event of ["visit","whatsapp","booking","form"]) assert.equal(capture(event), null);
    assert.equal(await sendContact(), true);
    assert.equal(stored.size, 0);
  }
  assert.equal(calls.length, 3);
  assert.ok(calls.every(url => url.startsWith("https://formspree.io/")));
  document.cookie = header("v1-10");
  assert.equal(capture("visit").source, "linkedin");
  assert.equal(calls.at(-1), COLLECTOR);
  document.cookie = header(NONE);
  clearCampaign();
  assert.equal(stored.size, 0);
  window.location = new URL("https://lavpharma.com/en");
  document.cookie = header("v1-10");
  assert.equal(capture("visit").source, "direct");
  Object.defineProperty(navigator, "doNotTrack", { value: "1", configurable: true });
  assert.equal(currentChoice(), NONE);
  assert.equal(capture("form"), null);
  delete navigator.doNotTrack;
});

test("first decisions send only the choice, never repeats or campaign context", async () => {
  const calls = [];
  globalThis.location = new URL("https://lavpharma.com/en?utm_source=private");
  globalThis.fetch = async (url, init) => { calls.push({ url, ...init }); throw Error("offline"); };
  for (const [value, body] of [["v1-00", "neither"], ["v1-01", "replay"], ["v1-10", "traffic"], ["v1-11", "both"]]) {
    globalThis.document = { cookie: "" };
    calls.length = 0;
    assert.equal(saveAndCountChoice(value), true);
    assert.equal(currentChoice(), value);
    saveAndCountChoice(value);
    saveAndCountChoice(NONE);
    assert.deepEqual(calls, [{
      url: "https://lavpharma-actions.lavpharma-dashboard.workers.dev/v1/choices",
      body, method: "POST", credentials: "omit", referrerPolicy: "no-referrer", redirect: "error", keepalive: true,
    }]);
  }
});

test("no tally for privacy signals, unsaved preferences or preview hosts", () => {
  let count = 0;
  globalThis.fetch = async () => { count++; };
  globalThis.location = new URL("https://lavpharma.com");
  globalThis.document = { get cookie() { return ""; }, set cookie(_) {} };
  assert.equal(saveAndCountChoice(NONE), false);
  for (const [key, value] of [["globalPrivacyControl", true], ["doNotTrack", "1"]]) {
    globalThis.document = { cookie: "" };
    Object.defineProperty(navigator, key, { value, configurable: true });
    try {
      saveAndCountChoice("v1-11");
      assert.equal(choiceFromCookies(document.cookie), NONE);
    } finally {
      delete navigator[key];
    }
  }
  globalThis.location = new URL("https://preview.example.com");
  globalThis.document = { cookie: "" };
  assert.equal(saveAndCountChoice("v1-11"), true);
  assert.equal(count, 0);
});

test("inaccessible cookies fail closed", () => {
  globalThis.document = { get cookie() { throw Error("blocked"); }, set cookie(_) { throw Error("blocked"); } };
  globalThis.location = new URL("https://lavpharma.com");
  assert.equal(saveChoice("v1-11"), false);
  assert.equal(currentChoice(), NONE);
});
