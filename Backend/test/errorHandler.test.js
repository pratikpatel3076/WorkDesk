const { test } = require("node:test");
const assert = require("node:assert");
const express = require("express");
const errorHandler = require("../middleware/errorHandler");

test("an unexpected error is not answered as a success", async () => {
  const app = express();
  app.get("/crash", (req, res, next) => next(new Error("boom")));
  app.get("/missing", (req, res, next) => {
    res.status(404);
    next(new Error("not here"));
  });
  app.use(errorHandler);
  const server = app.listen(0);
  try {
    const status = async (url) => (await fetch(`http://127.0.0.1:${server.address().port}${url}`)).status;
    assert.strictEqual(await status("/crash"), 500);
    assert.strictEqual(await status("/missing"), 404);
  } finally {
    server.close();
  }
});
