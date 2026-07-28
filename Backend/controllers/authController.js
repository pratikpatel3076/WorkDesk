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

  const user = await User.create({
    name,
    email,
    password,
    role: "employee",
  });

  res.status(201).json({
    success: true,
    message: "User registered successfully.",
    token: generateToken(user),
    user: toAuthUser(user),
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email: String(email || "").toLowerCase() });

  if (!user || !(await user.comparePassword(password || ""))) {
    throw createHttpError(401, "Invalid email or password.");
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

module.exports = {
  register,
  login,
  getMe,
};
