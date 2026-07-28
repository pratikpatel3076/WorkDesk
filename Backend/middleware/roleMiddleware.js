const roleMiddleware = (allowedRoles) => (req, res, next) => {
  if (!req.user || !allowedRoles.includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: "You are not allowed to perform this action.",
    });
  }

  return next();
};

module.exports = roleMiddleware;
