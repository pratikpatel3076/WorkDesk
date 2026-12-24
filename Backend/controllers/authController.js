const User = require("../models/User");
const generateToken = require("../utils/generateToken");

const asyncHandler = (controller) => (req, res, next) => {
  Promise.resolve(controller(req, res, next)).catch(next);
};

const createHttpError = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const toAuthUser = (user) => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
  role: user.role,
});

const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  await User.create({
    name,
    email,
    password,
    role: "employee",
    approved: false,
  });

  res.status(201).json({
    success: true,
    message: "Account created. An admin must approve it before you can log in.",
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email: String(email || "").toLowerCase() });

  if (!user || !(await user.comparePassword(password || ""))) {
    throw createHttpError(401, "Invalid email or password.");
  }

  if (user.approved === false) {
    throw createHttpError(403, "Your account is waiting for an admin to approve it.");
  }

  res.status(200).json({
    success: true,
    message: "Login successful.",
    token: generateToken(user),
    user: toAuthUser(user),
  });
});

const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);

  if (!user) {
    throw createHttpError(404, "User not found.");
  }

  res.status(200).json({
    success: true,
    user: toAuthUser(user),
  });
});

const getPendingUsers = asyncHandler(async (req, res) => {
  const users = await User.find({ approved: false }).sort({ createdAt: 1 });

  res.status(200).json({
    success: true,
    data: users.map(toAuthUser),
  });
});

const approveUser = asyncHandler(async (req, res) => {
  const user = await User.findByIdAndUpdate(req.params.id, { approved: true });

  if (!user) {
    throw createHttpError(404, "User not found.");
  }

  res.status(200).json({
    success: true,
    message: "Account approved.",
  });
});

module.exports = {
  getPendingUsers,
  approveUser,
  register,
  login,
  getMe,
};
