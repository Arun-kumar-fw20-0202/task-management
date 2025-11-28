const mongoose = require("mongoose");

const taskSchema = new mongoose.Schema({
    orgNo: {
        type: String,
        required: true,
        trim: true,
    },

    title: {
        type: String,
        required: true,
        trim: true,
        minlength: 3,
        maxlength: 150,
    },

    description: {
        type: String,
        trim: true,
        maxlength: 2000,
    },

    categoryId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "task-categories",
        required: false,
    },

    // Now supports multiple assignees
    assignedTo: {
        type: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
        required: true,
        validate: {
            validator: function (v) {
                return Array.isArray(v) && v.length > 0;
            },
            message: "At least one assigned user is required.",
        },
    },

    // snapshot info for assignees to avoid extra joins when rendering/editing
    // stores basic user info (id, name, email) at the time of assignment
    assignedToInfo: [
        {
            user_id: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
            // per-assignee status to track progress
            status: { type: String, enum: ['pending','in_progress','completed'], default: 'pending' },
            started_at: { type: Date },
            completed_at: { type: Date },
            name: { type: String, trim: true },
            email: { type: String, trim: true },
        },
    ],

    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },

    priority: {
        type: String,
        enum: ["low", "medium", "high", "urgent"],
        default: "medium",
    },

    status: {
        type: String,
        enum: ["todo", "in_progress", "review", "completed", "on_hold"],
        default: "todo",
    },

    dueDate: {
        type: Date,
        required: false,
    },

    reminder: {
        is_enabled: { type: Boolean, default: false },
        reminder_date: { type: Date },
    },

    attachments: [
        {
            url: { type: String, required: true },
            file_name: { type: String },
            file_type: { type: String },
            uploaded_at: { type: Date, default: Date.now },
        },
    ],

    activity: [
        {
            user_id: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
            action: { type: String, trim: true },
            timestamp: { type: Date, default: Date.now },
            // status allows soft-deleting an activity (e.g. employee deletes -> status: 'deleted')
            status: { type: String, enum: ['active', 'deleted'], default: 'active' },
        },
    ],
  },
  { timestamps: true }
);

// Indexes for optimized queries
taskSchema.index({ orgNo: 1, status: 1, priority: 1 });
taskSchema.index({ orgNo: 1, dueDate: 1 });
taskSchema.index({ assignedTo: 1, status: 1 });
taskSchema.index({ categoryId: 1 });
taskSchema.index({ title: "text", description: "text" });

const TaskModel = mongoose.model("tasks", taskSchema);

module.exports = { TaskModel };
