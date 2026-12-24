const errorHandler = (error, req, res, next) => {
  let statusCode = error.statusCode || (res.statusCode >= 400 ? res.statusCode : 500);
  let message = error.message || "Internal server error.";

  if (error.name === "ValidationError") {
    statusCode = 400;
    message = Object.values(error.errors)
      .map((validationError) => validationError.message)
      .join(" ");
  }

  if (error.name === "CastError") {
    statusCode = 400;
    message = "Invalid request ID.";
  }

  if (error.code === 11000) {
    statusCode = 409;
    message = "Duplicate value is not allowed.";
  }

  if (error.name === "MongoServerSelectionError") {
    statusCode = 503;
    message = "Database connection unavailable. Check the MongoDB Atlas connection string and network access.";
  }

  res.status(statusCode).json({
    success: false,
    message,
  });
};

module.exports = errorHandler;
