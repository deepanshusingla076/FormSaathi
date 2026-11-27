const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const terminologyRouter = require("../src/routes/terminology");

test("applications.js registers static routes before /:id", () => {
  const src = fs.readFileSync(
    path.resolve(__dirname, "../src/routes/applications.js"),
    "utf8",
  );
  const deadlineIdx = src.indexOf('router.get("/deadline-risks"');
  const smartIdx = src.indexOf('router.post("/smart-checklist/generate"');
  const idIdx = src.indexOf('router.get("/:id"');

  assert.ok(deadlineIdx !== -1, "/deadline-risks route must exist");
  assert.ok(smartIdx !== -1, "/smart-checklist/generate route must exist");
  assert.ok(idIdx !== -1, "/:id route must exist");
  assert.ok(deadlineIdx < idIdx, "/deadline-risks must be registered before /:id");
  assert.ok(smartIdx < idIdx, "/smart-checklist/generate must be registered before /:id");
});

test("documents.js registers /consistency-check and /compare before /:id", () => {
  const src = fs.readFileSync(
    path.resolve(__dirname, "../src/routes/documents.js"),
    "utf8",
  );
  const consistencyIdx = src.indexOf('router.get("/consistency-check"');
  const compareIdx = src.indexOf('router.get("/compare"');
  const idIdx = src.indexOf('router.get("/:id"');

  assert.ok(consistencyIdx !== -1, "/consistency-check route must exist");
  assert.ok(compareIdx !== -1, "/compare route must exist");
  assert.ok(idIdx !== -1, "/:id route must exist");
  assert.ok(consistencyIdx < idIdx, "/consistency-check must be registered before /:id");
  assert.ok(compareIdx < idIdx, "/compare must be registered before /:id");
});

test("terminology router returns English and Hindi glossary entries", () => {
  const layer = terminologyRouter.stack.find((l) => l.route && l.route.path === "/");
  assert.ok(layer, "Terminology GET / handler must exist");

  let payload = null;
  const mockReq = { query: { q: "tehsildar" } };
  const mockRes = {
    json(data) {
      payload = data;
    },
  };
  layer.route.stack[0].handle(mockReq, mockRes);

  assert.equal(payload.success, true);
  assert.ok(payload.data.total >= 1);
  const first = payload.data.terms[0];
  assert.ok(first.en.length > 10);
  assert.ok(first.hi.length > 5);
});
