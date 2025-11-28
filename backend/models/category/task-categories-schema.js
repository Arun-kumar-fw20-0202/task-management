const mongoose = require('mongoose');

const taskCategorySchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true,
    },
    description: {
        type: String,
        trim: true,
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
    },
    color_code: {
      type: String,
      default: "#4F46E5", 
    },
    is_active: {
      type: Boolean,
      default: true,
    },
    orgNo: {
        type: String,
        trim: true,
    },
}, { timestamps: true });

const TaskCategoryModel = mongoose.model('task-categories', taskCategorySchema);
module.exports = { TaskCategoryModel };