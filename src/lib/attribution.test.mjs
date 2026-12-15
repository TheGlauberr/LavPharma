import { test } from "node:test";
import assert from "node:assert/strict";
import { attribution, capture, sendContact, COLLECTOR, SESSION_MS, recordLink, CALENDAR } from "./attribution.ts";

const home = "https://lavpharma.com";
const tagged =
  home + "/en/resources/demo?utm_source=LinkedIn&utm_medium=social&utm_campaign=page-1&email=example@test.example";
test("preserves the relevant article on internal navigation and starts fresh for new campaigns", () => {
  const a = attribution(new URL(tagged), "", null, 0);
  const b = attribution(new URL(home + "/en#contacto"), tagged, a.session, 50);
  assert.equal(b.fresh, false);
  assert.equal(b.session.source, "linkedin");
  assert.equal(b.session.article, "/en/resources/demo");
  assert.equal(b.session.landing, "/en/resources/demo");
  assert.equal(b.session.campaign, "page-1");
  assert.ok(!JSON.stringify(b.session).includes("test.example"));
  const next = attribution(new URL(home + "/?utm_source=directory"), "", b.session, 100);
  assert.equal(next.session.source, "directory");
  assert.equal(next.session.article, "");
  assert.equal(attribution(new URL(home), "", next.session, SESSION_MS + 101).session.source, "direct");
});

test("ignores sensitive query strings and never copies a private referrer", () => {
  const a = attribution(
    new URL(home + "/path/private?utm_source=user%40example.com&utm_campaign=call123456789"),
    "https://example.com/?private",
    null,
    0,
  );
  assert.equal(a.session.landing, "/");
  assert.equal(a.session.source, "referral");
  assert.equal(a.session.campaign, "");
  assert.equal(attribution(new URL(home), "https://www.linkedin.com/feed/", null, 0).session.source, "linkedin");
});

test("records actions separately and only counts forms accepted by Formspree", async () => {
  const actions = [];
  let accepted = false;
  globalThis.window = { location: new URL(tagged) };
  globalThis.document = { referrer: "", cookie: "lavpharma_preferences=v1-10" };
  globalThis.Element = class {
    closest() {
      return this;
    }
  };
  globalThis.fetch = async (url, init) => {
    if (url === COLLECTOR) {
      actions.push(JSON.parse(init.body));
      assert.equal(init.credentials, "omit");
      throw new Error("Analytics unavailable");
    }
    assert.equal(url, "https://formspree.io/f/mojywqwp");
    assert.equal(init.body.get("utm_source"), "linkedin");
    assert.equal(init.body.get("article"), "/en/resources/demo");
    return { ok: accepted };
  };
  capture("visit");
  capture("visit");
  const target = new Element();
  target.href = CALENDAR;
  recordLink({ target });
  target.href = "https://wa.me/123";
  target.hostname = "wa.me";
  recordLink({ target });
  globalThis.window.location = new URL(home + "/en");
  assert.equal(await sendContact(), false);
  accepted = true;
  assert.equal(await sendContact(), true);
  assert.deepEqual(
    actions.map((x) => x.action),
    ["visit", "booking", "whatsapp", "form"],
  );
  assert.equal(actions[3].page, "/en");
  assert.equal(actions[3].article, "/en/resources/demo");
  assert.equal(actions[3].campaign, "page-1");
  globalThis.window.location = new URL("https://preview.example.com/");
  assert.equal(capture("visit"), null);
  globalThis.window.location = new URL(home);
  Object.defineProperty(navigator, "globalPrivacyControl", { value: true });
  assert.equal(capture("booking"), null);
  assert.equal(actions.length, 4);
});
