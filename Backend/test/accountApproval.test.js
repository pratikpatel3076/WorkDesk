// Needs a local MongoDB. Uses its own database and removes it afterwards.
const { after, before, test } = require("node:test");
const assert = require("node:assert");
const { spawn, spawnSync } = require("node:child_process");
const path = require("node:path");
const mongoose = require("mongoose");
const Request = require("../models/Request");
const User = require("../models/User");

const PORT = 8097;
const env = {
  ...process.env,
  PORT,
  MONGO_URI: `${process.env.TEST_MONGO_URL || "mongodb://127.0.0.1:27017"}/workdesk_test_${process.pid}`,
  JWT_SECRET: "test",
};
let server;

const api = async (method, url, { token, body } = {}) => {
  const res = await fetch(`http://127.0.0.1:${PORT}/api/v1${url}`, {
    method,
    headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
};
const login = (email, password) => api("POST", "/auth/login", { body: { email, password } });
const seedAdmin = (password) =>
  spawnSync("node", ["seedAdmin.js"], {
    cwd: path.join(__dirname, ".."),
    env: { ...env, ADMIN_EMAIL: "boss@test.local", ADMIN_PASSWORD: password },
  });

before(async () => {
  await mongoose.connect(env.MONGO_URI);
  server = spawn("node", ["MyServer.js"], { cwd: path.join(__dirname, ".."), env, stdio: "ignore" });
  for (let i = 0; i < 100; i++) {
    if (await fetch(`http://127.0.0.1:${PORT}/api/health`).then((r) => r.ok, () => false)) return;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
});

after(async () => {
  server.kill("SIGKILL");
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

test("the admin password published in the README cannot be used", async () => {
  seedAdmin("Admin@12345");
  assert.strictEqual(await User.countDocuments({ role: "admin" }), 0);
  seedAdmin("");
  assert.strictEqual(await User.countDocuments({ role: "admin" }), 0);
  seedAdmin("my-own-password");
  assert.strictEqual((await login("boss@test.local", "my-own-password")).status, 200);
});

test("a new account can do nothing until an admin approves it", async () => {
  await User.create({ name: "Boss", email: "chief@test.local", password: "only-i-know-this", role: "admin" });
  const admin = (await login("chief@test.local", "only-i-know-this")).body.token;
  assert.ok(admin, "the admin can log in");

  const stranger = { name: "Stranger", email: "stranger@test.local", password: "pw-stranger" };
  const registered = await api("POST", "/auth/register", { body: stranger });
  assert.strictEqual(registered.status, 201);
  assert.strictEqual(registered.body.token, undefined, "registering must not log a stranger in");
  assert.strictEqual((await login(stranger.email, stranger.password)).status, 403);

  const pending = await api("GET", "/auth/pending", { token: admin });
  assert.deepStrictEqual(pending.body.data.map((user) => user.email), [stranger.email]);
  assert.ok(!JSON.stringify(pending.body).includes("password"));

  const { id } = pending.body.data[0];
  assert.strictEqual((await api("PUT", `/auth/${id}/approve`, { token: admin })).status, 200);
  const approved = await login(stranger.email, stranger.password);
  assert.strictEqual(approved.status, 200);
  assert.strictEqual((await api("GET", "/requests", { token: approved.body.token })).status, 200);
  assert.deepStrictEqual((await api("GET", "/auth/pending", { token: admin })).body.data, []);

  const other = { name: "Other", email: "other@test.local", password: "pw-other", approved: true, role: "admin" };
  await api("POST", "/auth/register", { body: other });
  assert.strictEqual((await login(other.email, other.password)).status, 403, "nobody can approve themselves");
  const { _id } = await User.findOne({ email: other.email });
  assert.strictEqual((await api("PUT", `/auth/${_id}/approve`, { token: approved.body.token })).status, 403);
  assert.strictEqual((await api("PUT", `/auth/${_id}/approve`)).status, 401);
  assert.strictEqual((await api("GET", "/auth/pending", { token: approved.body.token })).status, 403);
});

test("staff accounts made before this change keep working", async () => {
  await User.create({ name: "Old", email: "old@test.local", password: "pw-old", role: "employee" });
  assert.strictEqual((await login("old@test.local", "pw-old")).status, 200);
});

test("strangers see who handles a request, but not their email or role", async () => {
  const staff = await User.create({ name: "Asha", email: "asha@test.local", password: "pw-asha", role: "employee" });
  const token = (await login(staff.email, "pw-asha")).body.token;
  const body = { requestTitle: "Printer", description: "It is broken", category: "IT", priority: "Low" };
  const { _id } = (await api("POST", "/requests", { token, body })).body.data;
  await Request.updateOne({ _id }, { assignedTo: staff._id });

  const stranger = (await api("GET", `/requests/${_id}`)).body.data;
  for (const person of [stranger.raisedBy, stranger.assignedTo]) assert.deepStrictEqual(person, { _id: staff.id, name: "Asha" });
  const colleague = (await api("GET", `/requests/${_id}`, { token })).body.data;
  assert.strictEqual(colleague.assignedTo.email, staff.email);
});
