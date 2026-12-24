const path = require("path");
const dotenv = require("dotenv");
const connectDB = require("./config/db");
const User = require("./models/User");

dotenv.config({ path: path.join(__dirname, ".env") });

const adminCredentials = {
  name: process.env.ADMIN_NAME || "WorkDesk Admin",
  email: process.env.ADMIN_EMAIL || "admin@workdesk.local",
  password: process.env.ADMIN_PASSWORD,
};

const seedAdmin = async () => {
  // The old default is published in this repo, so anyone could log in with it.
  if (!adminCredentials.password || adminCredentials.password === "Admin@12345") {
    throw new Error("Set ADMIN_PASSWORD in Backend/.env to a password of your own.");
  }

  await connectDB();

  const existingAdmin = await User.findOne({ role: "admin" });

  if (existingAdmin) {
    console.log(`Admin user already exists: ${existingAdmin.email}`);
    return;
  }

  const admin = await User.create({
    ...adminCredentials,
    role: "admin",
  });

  console.log(`Admin user created: ${admin.email}`);
};

seedAdmin()
  .catch((error) => {
    console.error(`Admin seed failed: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(() => {
    setTimeout(() => process.exit(process.exitCode || 0), 0);
  });
