const mongoose = require("mongoose");

const requestSchema = new mongoose.Schema({
  requestTitle: {
    type: String,
    required: [true, "Request title is required."],
    minlength: [3, "Request title must be at least 3 characters."],
    trim: true,
  },
  description: {
    type: String,
    required: [true, "Description is required."],
    minlength: [10, "Description must be at least 10 characters."],
    trim: true,
  },
  category: {
    type: String,
    required: [true, "Category is required."],
    trim: true,
  },
  priority: {
    type: String,
    enum: {
      values: ["Low", "Medium", "High"],
      message: "Priority must be Low, Medium, or High.",
    },
    default: "Medium",
  },
  status: {
    type: String,
    enum: {
      values: ["Pending", "In Progress", "Resolved"],
      message: "Status must be Pending, In Progress, or Resolved.",
    },
    default: "Pending",
  },
  raisedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    default: null,
  },
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    default: null,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model("Request", requestSchema);
