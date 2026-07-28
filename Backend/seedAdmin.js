const path = require("path");
const dotenv = require("dotenv");
const connectDB = require("./config/db");
const User = require("./models/User");

dotenv.config({ path: path.join(__dirname, ".env") });

const adminCredentials = {
  name: process.env.ADMIN_NAME || "WorkDesk Admin",
  email: process.env.ADMIN_EMAIL || "admin@workdesk.local",
  password: process.env.ADMIN_PASSWORD || "Admin@12345",
};

const seedAdmin = async () => {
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
