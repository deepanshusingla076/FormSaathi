const test = require("node:test");
const assert = require("node:assert/strict");
const applicationsRouter = require("../src/routes/applications");

function getRegisteredRoutes(router) {
  const routes = [];
  for (const layer of router.stack || []) {
    if (layer.route) {
      const methods = Object.keys(layer.route.methods).map((m) => m.toUpperCase());
      routes.push({ path: layer.route.path, methods });
    }
  }
  return routes;
}

test("applications router registers all gap detection routes at top level", () => {
  const routes = getRegisteredRoutes(applicationsRouter);
  const hasRoute = (path, method) =>
    routes.some((r) => r.path === path && r.methods.includes(method));

  assert.equal(hasRoute("/:id/source-document", "POST"), true);
  assert.equal(hasRoute("/:id/analyze-gaps", "POST"), true);
  assert.equal(hasRoute("/:id/gaps", "GET"), true);
  assert.equal(hasRoute("/:id/supporting-document", "POST"), true);
  assert.equal(hasRoute("/:id", "PATCH"), true);
});
