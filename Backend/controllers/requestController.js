const mongoose = require("mongoose");
const Request = require("../models/Request");
const User = require("../models/User");

const statusOrder = ["Pending", "In Progress", "Resolved"];

const asyncHandler = (controller) => (req, res, next) => {
  Promise.resolve(controller(req, res, next)).catch(next);
};

const createHttpError = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const ensureValidObjectId = (id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw createHttpError(400, "Invalid request ID.");
  }
};

const isValidStatusTransition = (currentStatus, nextStatus) => {
  if (!nextStatus || currentStatus === nextStatus) {
    return true;
  }

  const currentIndex = statusOrder.indexOf(currentStatus);
  const nextIndex = statusOrder.indexOf(nextStatus);

  return nextIndex === currentIndex + 1;
};

const createRequest = asyncHandler(async (req, res) => {
  const { requestTitle, description, category, priority } = req.body;

  const serviceRequest = await Request.create({
    requestTitle,
    description,
    category,
    priority,
    raisedBy: req.user?.id || null,
  });

  await serviceRequest.populate([
    { path: "raisedBy", select: "name email role" },
    { path: "assignedTo", select: "name email role" },
  ]);

  res.status(201).json({
    success: true,
    message: "Service request created successfully.",
    data: serviceRequest,
  });
});

const getAllRequests = asyncHandler(async (req, res) => {
  const serviceRequests = await Request.find()
    .populate("raisedBy", "name email role")
    .populate("assignedTo", "name email role")
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    count: serviceRequests.length,
    data: serviceRequests,
  });
});

const getRequestById = asyncHandler(async (req, res) => {
  ensureValidObjectId(req.params.id);

  const serviceRequest = await Request.findById(req.params.id);

  if (!serviceRequest) {
    throw createHttpError(404, "Service request not found.");
  }

  const select = req.user ? "name email role" : "name";
  await serviceRequest.populate([
    { path: "raisedBy", select },
    { path: "assignedTo", select },
  ]);

  res.status(200).json({
    success: true,
    data: serviceRequest,
  });
});

const updateRequest = asyncHandler(async (req, res) => {
  ensureValidObjectId(req.params.id);

  const { status, assignedTo, forceStatus } = req.body;

  const serviceRequest = await Request.findById(req.params.id);

  if (!serviceRequest) {
    throw createHttpError(404, "Service request not found.");
  }

  if (req.user.role !== "admin") {
    const ownerId = serviceRequest.raisedBy ? serviceRequest.raisedBy.toString() : null;

    if (status && !isValidStatusTransition(serviceRequest.status, status)) {
      throw createHttpError(
        400,
        `Invalid status transition. Move requests in order: ${statusOrder.join(" -> ")}.`
      );
    }

    if (status) {
      serviceRequest.status = status;
    }

    if (ownerId === req.user.id && serviceRequest.status === "Pending") {
      const employeeEditableFields = ["requestTitle", "description", "category", "priority"];

      employeeEditableFields.forEach((field) => {
        if (Object.prototype.hasOwnProperty.call(req.body, field)) {
          serviceRequest[field] = req.body[field];
        }
      });
    }

    const employeeUpdatedRequest = await serviceRequest.save();
    await employeeUpdatedRequest.populate([
      { path: "raisedBy", select: "name email role" },
      { path: "assignedTo", select: "name email role" },
    ]);

    return res.status(200).json({
      success: true,
      message: "Service request updated successfully.",
      data: employeeUpdatedRequest,
    });
  }

  if (status && !forceStatus && !isValidStatusTransition(serviceRequest.status, status)) {
    throw createHttpError(
      400,
      `Invalid status transition. Move requests in order: ${statusOrder.join(" -> ")}.`
    );
  }

  if (status) {
    serviceRequest.status = status;
  }

  if (Object.prototype.hasOwnProperty.call(req.body, "assignedTo")) {
    if (assignedTo === null || assignedTo === "") {
      serviceRequest.assignedTo = null;
    } else if (typeof assignedTo === "string" && mongoose.Types.ObjectId.isValid(assignedTo)) {
      const assignedUser = await User.findById(assignedTo);

      if (!assignedUser) {
        throw createHttpError(404, "Assigned user not found.");
      }

      serviceRequest.assignedTo = assignedUser._id;
    } else {
      throw createHttpError(400, "Assigned user must be a valid user ID.");
    }
  }

  const updatedRequest = await serviceRequest.save();
  await updatedRequest.populate([
    { path: "raisedBy", select: "name email role" },
    { path: "assignedTo", select: "name email role" },
  ]);

  res.status(200).json({
    success: true,
    message: "Service request updated successfully.",
    data: updatedRequest,
  });
});

const deleteRequest = asyncHandler(async (req, res) => {
  ensureValidObjectId(req.params.id);

  const serviceRequest = await Request.findById(req.params.id);

  if (!serviceRequest) {
    throw createHttpError(404, "Service request not found.");
  }

  await serviceRequest.deleteOne();

  res.status(200).json({
    success: true,
    message: "Service request deleted successfully.",
  });
});

module.exports = {
  createRequest,
  getAllRequests,
  getRequestById,
  updateRequest,
  deleteRequest,
};
