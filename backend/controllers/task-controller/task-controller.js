const mongoose = require('mongoose')
const { TaskModel } = require('../../models/task/task-schema')
const { UserModal } = require('../../models/user/User')

// Small helper to normalize output
const sanitize = (doc) => {
  if (!doc) return doc
  const d = doc.toObject ? doc.toObject() : { ...doc }
  delete d.__v
  return d
}

// validate ObjectId array or array of objects with user_id/_id
const validateObjectIds = (arr) => {
  if (!Array.isArray(arr)) return false
  return arr.every((i) => {
    const v = (i && (i.user_id || i._id || i.id)) ? (i.user_id || i._id || i.id) : i
    return mongoose.Types.ObjectId.isValid(String(v))
  })
}

// helper to extract array of id strings from mixed input (id strings, ObjectIds or objects with user_id/_id)
const extractIds = (arr) => {
  if (!Array.isArray(arr)) return []
  return arr
    .map((i) => (i && (i.user_id || i._id || i.id)) ? String(i.user_id || i._id || i.id) : String(i))
    .filter((s) => s && mongoose.Types.ObjectId.isValid(s))
}

// Create Task
const CreateTaskController = async (req, res) => {
  try {
    const actor = req.profile
    if (!actor) return res.status(401).json({ status: false, message: 'Unauthorized' })

    const {
      title,
      description,
      categoryId,
      assignedTo,
      priority,
      status,
      dueDate,
      reminder,
      attachments,
      orgNo: orgProvided,
    } = req.body

    if (!title || String(title).trim().length < 3) return res.status(400).json({ status: false, message: 'Title is required (min 3 chars)' })

    const orgNo = actor.orgNo || orgProvided
    if (!orgNo) return res.status(400).json({ status: false, message: 'Organization number (orgNo) is required' })

  // assignedTo may be array of ids or array of objects like { user_id } (frontend sends this shape)
  const assignedIds = extractIds(assignedTo)
  if (!assignedIds || assignedIds.length === 0) return res.status(400).json({ status: false, message: 'assignedTo must be a non-empty array of user ids or objects with user_id' })

  // verify assignees exist and belong to same org
  const assignees = await UserModal.find({ _id: { $in: assignedIds } }).lean()
  if (assignees.length !== assignedIds.length) return res.status(400).json({ status: false, message: 'One or more assignees not found' })
  const invalidOrg = assignees.find((a) => a.orgNo && a.orgNo !== orgNo)
  if (invalidOrg) return res.status(400).json({ status: false, message: 'Assignee org mismatch' })

    const payload = {
      orgNo,
      title: String(title).trim(),
      description: description ? String(description).trim() : undefined,
      categoryId: categoryId && mongoose.Types.ObjectId.isValid(categoryId) ? categoryId : undefined,
  assignedTo: assignedIds.map((id) => new mongoose.Types.ObjectId(id)),
  // store a small snapshot of assignee data to simplify rendering/editing without extra joins
  assignedToInfo: assignees.map((a) => ({ user_id: a._id, name: a.name, email: a.email })),
      createdBy: actor._id || actor.id,
      priority: priority || 'medium',
      status: status || 'todo',
      dueDate: dueDate ? new Date(dueDate) : undefined,
      reminder: reminder || undefined,
      attachments: Array.isArray(attachments) ? attachments : undefined,
      activity: [
        { user_id: actor._id || actor.id, action: 'created task', timestamp: new Date(), status: 'active' },
      ],
    }

    const task = await TaskModel.create(payload)
    return res.status(201).json({ status: true, message: 'Task created', data: sanitize(task) })
  } catch (err) {
    console.error('Create task error:', err)
    return res.status(500).json({ status: false, message: 'Server error', error: err.message })
  }
}

// List tasks with filters, pagination, sorting
const GetTasksController = async (req, res) => {
    try {
        const actor = req.profile
        const { page = 1, limit = 20, sort = '-createdAt', search, status, priority, assignedTo, categoryId, from, to, orgNo: qOrg, fields } = req.query
        const q = {}
        // console.log(req.query)

        // scope by org for non-superadmin
        const actorRole = actor?.activerole;
        if (actorRole && actorRole == 'admin') {
            q.orgNo = actor.orgNo
        }
        if (actorRole == 'employee') {
            q.orgNo = actor.orgNo
            q.assignedTo = { $in: [actor._id || actor.id] }
        } else if (qOrg) q.orgNo = qOrg

        // status will check inside assignedToInfo for employees
        if (status) {
            q.assignedToInfo = { $elemMatch: { 
                user_id: actorRole === 'employee' ? (actor._id || actor.id) : assignedTo, 
                status: status 
            } }
        }

        if (priority) q.priority = priority
        if (categoryId && mongoose.Types.ObjectId.isValid(categoryId)) q.categoryId = categoryId
        if (assignedTo) {
            // allow comma separated list or single id; convert to ObjectId strings
            const arr = String(assignedTo).split(',').map((s) => s.trim()).filter(Boolean)
            q.assignedTo = { $in: arr }
        }

        if (from || to) {
            q.createdAt = {}
            if (from) q.createdAt.$gte = new Date(from)
            if (to) q.createdAt.$lte = new Date(to)
        }

        if (search) {
            const s = String(search).trim()
            q.$text = { $search: s }
        }

        const pageNum = Math.max(1, parseInt(page, 10))
        const perPage = Math.min(200, Math.max(1, parseInt(limit, 10) || 20))
        const selectFields = fields ? fields.split(',').join(' ') : ''

        const total = await TaskModel.countDocuments(q)
        let items = await TaskModel.find(q)
            .select(selectFields)
            .sort(sort)
            .skip((pageNum - 1) * perPage)
            .limit(perPage)
            .lean()

        // For employees, restrict returned task info to only their related info
        if (actorRole === 'employee') {
            const uid = String(actor._id || actor.id)
            items = items.map((item) => {
                // keep only this user's assignment entries
                if (Array.isArray(item.assignedTo)) {
                    item.assignedTo = item.assignedTo.map(String).filter((id) => id === uid)
                } else {
                    item.assignedTo = []
                }
                if (Array.isArray(item.assignedToInfo)) {
                    item.assignedToInfo = item.assignedToInfo.filter((a) => String(a.user_id) === uid)
                } else {
                    item.assignedToInfo = []
                }
        // keep only activity entries related to this user and ignore soft-deleted activities
        if (Array.isArray(item.activity)) {
          item.activity = item.activity.filter((a) => String(a.user_id?._id || a.user_id) === uid && a.status !== 'deleted')
        } else {
          item.activity = []
        }
                return item
            })
        }

        return res.json({ status: true, data: items, meta: { total, page: pageNum, limit: perPage, pages: Math.ceil(total / perPage) } })
    } catch (err) {
        console.error('Get tasks error:', err)
        return res.status(500).json({ status: false, message: 'Server error', error: err.message })
    }
}

// Get single task
const GetTaskByIdController = async (req, res) => {
    try {
        const { id } = req.params
        if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ status: false, message: 'Invalid id' })
        const task = await TaskModel.findById(id)
            .populate('activity.user_id', 'name email')
            .lean()
        if (!task) return res.status(404).json({ status: false, message: 'Task not found' })

        const actor = req.profile
        const actorRole = actor?.activerole || actor?.role?.[0]

        // org-level restriction for non-superadmin
        if (actorRole && actorRole !== 'superadmin' && task.orgNo && actor.orgNo && task.orgNo !== actor.orgNo) {
            return res.status(403).json({ status: false, message: 'Forbidden' })
        }

        // employees can only access tasks assigned to them; and should only see their related info
        if (actorRole === 'employee') {
            const uid = String(actor._id || actor.id)
            const assigned = Array.isArray(task.assignedTo) ? task.assignedTo.map(String).includes(uid) : false
            if (!assigned) return res.status(403).json({ status: false, message: 'Forbidden' })

            task.assignedTo = task.assignedTo ? task.assignedTo.map(String).filter((a) => a === uid) : []
            task.assignedToInfo = Array.isArray(task.assignedToInfo) ? task.assignedToInfo.filter((a) => String(a.user_id?._id || a.user_id) === uid) : []
            task.activity = Array.isArray(task.activity) ? task.activity.filter((a) => String(a.user_id?._id || a.user_id) === uid && a.status !== 'deleted') : []
        }

        return res.json({ status: true, data: task })
    } catch (err) {
        console.error('Get task error:', err)
        return res.status(500).json({ status: false, message: 'Server error', error: err.message })
    }
}

// Update task
const UpdateTaskController = async (req, res) => {
  try {
    const actor = req.profile
    const { id } = req.params
    if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ status: false, message: 'Invalid id' })

    const task = await TaskModel.findById(id)
    if (!task) return res.status(404).json({ status: false, message: 'Task not found' })

    const actorRole = actor?.activerole || actor?.role?.[0]
    const isCreator = String(task.createdBy) === String(actor._id || actor.id)
    const isOrgAdmin = actorRole === 'admin' || actorRole === 'superadmin'
    if (!isCreator && !isOrgAdmin) return res.status(403).json({ status: false, message: 'Forbidden' })
    if (isOrgAdmin && task.orgNo && actor.orgNo && task.orgNo !== actor.orgNo) return res.status(403).json({ status: false, message: 'Forbidden' })

    const updatable = ['title', 'description', 'categoryId', 'assignedTo', 'priority', 'status', 'dueDate', 'reminder', 'attachments']
    updatable.forEach((k) => { if (req.body[k] !== undefined) task[k] = req.body[k] })

    // validate assignedTo if provided
    if (req.body.assignedTo) {
      const incomingIds = extractIds(req.body.assignedTo)
      if (!incomingIds || incomingIds.length === 0) return res.status(400).json({ status: false, message: 'assignedTo must be a non-empty array of user ids or objects with user_id' })
      const assignees = await UserModal.find({ _id: { $in: incomingIds } }).lean()
      if (assignees.length !== incomingIds.length) return res.status(400).json({ status: false, message: 'One or more assignees not found' })
      const invalid = assignees.find((a) => a.orgNo && a.orgNo !== task.orgNo)
      if (invalid) return res.status(400).json({ status: false, message: 'Assignee org mismatch' })
      task.assignedTo = incomingIds.map((id) => new mongoose.Types.ObjectId(id))
      // update snapshot info as well
      task.assignedToInfo = assignees.map((a) => ({ user_id: a._id, name: a.name, email: a.email }))
    }

  // push activity
  task.activity = task.activity || []
  task.activity.push({ user_id: actor._id || actor.id, action: 'updated task', timestamp: new Date(), status: 'active' })

    await task.save()
    return res.json({ status: true, message: 'Task updated', data: sanitize(task) })
  } catch (err) {
    console.error('Update task error:', err)
    return res.status(500).json({ status: false, message: 'Server error', error: err.message })
  }
}

// Delete task (soft: mark status to on_hold and add activity)
const DeleteTaskController = async (req, res) => {
  try {
    const actor = req.profile
    const { id } = req.params
    if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ status: false, message: 'Invalid id' })

    const task = await TaskModel.findOneAndDelete({
        _id: id,
        createdBy: actor._id || actor.id,
    })

    if (!task) return res.status(404).json({ status: false, message: 'Task not found or not authorized to delete' })

    return res.json({ status: true, message: 'Task was deleted successfuly.' })
    
  } catch (err) {
    console.error('Delete task error:', err)
    return res.status(500).json({ status: false, message: 'Server error', error: err.message })
  }
}

// Add activity to a task
const AddTaskActivityController = async (req, res) => {
  try {
    const actor = req.profile
    const { taskId } = req.params
    const { action, details } = req.body
    if (!mongoose.Types.ObjectId.isValid(taskId)) return res.status(400).json({ status: false, message: 'Invalid taskId' })
    if (!action || String(action).trim().length < 1) return res.status(400).json({ status: false, message: 'Action is required' })

    const task = await TaskModel.findById(taskId)
    if (!task) return res.status(404).json({ status: false, message: 'Task not found' })

    const actorRole = actor?.activerole || actor?.role?.[0]

    // employees must be assigned to the task to add activity; admins/superadmins may add for any task in their org
    const uid = String(actor._id || actor.id)
    const isAssigned = Array.isArray(task.assignedTo) ? task.assignedTo.map(String).includes(uid) : false
    if (actorRole === 'employee' && !isAssigned) return res.status(403).json({ status: false, message: 'Forbidden' })
    if ((actorRole === 'admin' || actorRole === 'superadmin') && task.orgNo && actor.orgNo && task.orgNo !== actor.orgNo) {
      return res.status(403).json({ status: false, message: 'Forbidden' })
    }

  task.activity = task.activity || []
  const actDesc = details ? `${String(action).trim()} - ${String(details).trim()}` : String(action).trim()
  // push activity with a generated id by mongoose (subdocuments will have _id)
  // mark new activities as active by default
  task.activity.push({ user_id: actor._id || actor.id, action: actDesc, timestamp: new Date(), status: 'active' })
    await task.save()

    // return only the new activity and minimal task info to reduce payload
    const newActivity = task.activity[task.activity.length - 1]
    return res.status(201).json({ status: true, message: 'Activity added', data: { taskId: task._id, activity: newActivity } })
  }
  catch (err) {
    console.error('Add task activity error:', err)
    return res.status(500).json({ status: false, message: 'Server error', error: err.message })
  }
}

// List activities for a task
const GetTaskActivitiesController = async (req, res) => {
  try {
    const actor = req.profile
    const { taskId } = req.params
    if (!mongoose.Types.ObjectId.isValid(taskId)) return res.status(400).json({ status: false, message: 'Invalid taskId' })
    const task = await TaskModel.findById(taskId).lean()
    if (!task) return res.status(404).json({ status: false, message: 'Task not found' })

    const actorRole = actor?.activerole || actor?.role?.[0]
    // org-level restriction
    if (actorRole && actorRole !== 'superadmin' && task.orgNo && actor.orgNo && task.orgNo !== actor.orgNo) {
      return res.status(403).json({ status: false, message: 'Forbidden' })
    }

    // employees should only see their own non-deleted activity entries
    let activities = Array.isArray(task.activity) ? task.activity : []
    if (actorRole === 'employee') {
      const uid = String(actor._id || actor.id)
      activities = activities.filter((a) => String(a.user_id) === uid && a.status !== 'deleted')
    }

    return res.json({ status: true, data: activities })
  } catch (err) {
    console.error('Get task activities error:', err)
    return res.status(500).json({ status: false, message: 'Server error', error: err.message })
  }
}

// Delete an activity from a task (admin or activity owner)
const DeleteTaskActivityController = async (req, res) => {
  try {
    const actor = req.profile
    const { taskId, activityId } = req.params
    if (!mongoose.Types.ObjectId.isValid(taskId) || !mongoose.Types.ObjectId.isValid(activityId)) return res.status(400).json({ status: false, message: 'Invalid id(s)' })

    const task = await TaskModel.findById(taskId)
    if (!task) return res.status(404).json({ status: false, message: 'Task not found' })

    const actorRole = actor?.activerole || actor?.role?.[0]

    // find activity
    const act = (task.activity || []).find((a) => String(a._id) === String(activityId))
    if (!act) return res.status(404).json({ status: false, message: 'Activity not found' })

    // only activity owner or admin/superadmin in same org can delete
    const uid2 = String(actor._id || actor.id)
    const isOwner = String(act.user_id) === uid2
    const isAdmin = (actorRole === 'admin' || actorRole === 'superadmin') && (!task.orgNo || task.orgNo === actor.orgNo)
    if (!isOwner && !isAdmin) return res.status(403).json({ status: false, message: 'Forbidden' })

    if (isAdmin) {
      // admin: permanent delete
      task.activity = (task.activity || []).filter((a) => String(a._id) !== String(activityId))
      await task.save()
      return res.json({ status: true, message: 'Activity permanently deleted' })
    }

    // owner requested delete -> soft-delete by setting status to 'deleted'
    if (act.status === 'deleted') {
      return res.json({ status: true, message: 'Activity already deleted' })
    }

    const idx = (task.activity || []).findIndex((a) => String(a._id) === String(activityId))
    if (idx === -1) return res.status(404).json({ status: false, message: 'Activity not found' })
    task.activity[idx].status = 'deleted'
    await task.save()
    return res.json({ status: true, message: 'Activity marked deleted' })
  } catch (err) {
    console.error('Delete task activity error:', err)
    return res.status(500).json({ status: false, message: 'Server error', error: err.message })
  }
}

// Update an assignee's status (employee can update their own, admin/superadmin can update any in org)
const UpdateAssigneeStatusController = async (req, res) => {
  try {
    const actor = req.profile
    const { taskId, assigneeId } = req.params
    const { status } = req.body

    if (!mongoose.Types.ObjectId.isValid(taskId) || !mongoose.Types.ObjectId.isValid(assigneeId)) return res.status(400).json({ status: false, message: 'Invalid id(s)' })
    if (!['pending','in_progress','completed'].includes(status)) return res.status(400).json({ status: false, message: 'Invalid status' })

    const task = await TaskModel.findById(taskId)
    if (!task) return res.status(404).json({ status: false, message: 'Task not found' })

    const actorRole = actor?.activerole || actor?.role?.[0]
    const uid = String(actor._id || actor.id)

    // authorization: employee can update only their own status
    if (actorRole === 'employee' && String(assigneeId) !== uid) return res.status(403).json({ status: false, message: 'Forbidden' })
    // admin/superadmin must be in same org
    if ((actorRole === 'admin' || actorRole === 'superadmin') && task.orgNo && actor.orgNo && task.orgNo !== actor.orgNo) return res.status(403).json({ status: false, message: 'Forbidden' })

    // find assignee entry
    task.assignedToInfo = task.assignedToInfo || []
    const idx = task.assignedToInfo.findIndex((a) => String(a.user_id) === String(assigneeId))
    if (idx === -1) return res.status(404).json({ status: false, message: 'Assignee not found on task' })

    const entry = task.assignedToInfo[idx]
    // update timestamps when moving to in_progress/completed
    if (status === 'in_progress' && !entry.started_at) entry.started_at = new Date()
    if (status === 'completed') entry.completed_at = entry.completed_at || new Date()
    if (status === 'pending') {
      entry.started_at = undefined
      entry.completed_at = undefined
    }
    entry.status = status

    // push an activity entry describing the change
    const who = actor.name || actor.email || uid
    task.activity = task.activity || []
    task.activity.push({ user_id: actor._id || actor.id, action: `${who} status to ${status}`, timestamp: new Date() })

    // if all assignees completed, mark task completed
    const allCompleted = task.assignedToInfo.length > 0 && task.assignedToInfo.every((a) => a.status === 'completed')
    if (allCompleted) {
      task.status = 'completed'
      task.activity.push({ user_id: actor._id || actor.id, action: `task auto-marked completed (all assignees completed)`, timestamp: new Date() })
    }

    await task.save()

    // return updated assignee entry and overall task status
    return res.json({ status: true, data: { assignee: task.assignedToInfo[idx], taskStatus: task.status } })
  } catch (err) {
    console.error('Update assignee status error:', err)
    return res.status(500).json({ status: false, message: 'Server error', error: err.message })
  }
}

const TaskSummeryController = async (req, res) => {
    try {
        const profile = req.profile || {};
        const userId = profile._id || profile.id;
        const orgNo = profile.orgNo;
    
        if (!userId || !orgNo) {
            return res.status(403).json({ success: false, message: "Unauthorized" });
        }

        const { taskId } = req.query; 
        // roleType = "employee" OR "admin"
        const roleType = req.profile.activerole

        const match = { orgNo };

        if (taskId) {
        if (!mongoose.isValidObjectId(taskId)) {
            return res.status(400).json({ success: false, message: "Invalid taskId" });
        }
            match._id = new mongoose.Types.ObjectId(taskId);
        }

        // ------------------------------------------------------
        // EMPLOYEE SUMMARY
        // ------------------------------------------------------
        if (roleType === "employee") {
            const { from , to } = req.query;
            if (from || to) {
                match.createdAt = {};
                if (from) match.createdAt.$gte = new Date(new Date(from).setHours(0,0,0,0));
                if (to) match.createdAt.$lte = new Date(new Date(to).setHours(23,59,59,999));
            }
            match.assignedTo = { $in: [new mongoose.Types.ObjectId(userId)] };
            const now = new Date();

           const summary = await TaskModel.aggregate([
                { $match: match },
                // unwind the assignedToInfo array so we can inspect the single assignee record
                { $unwind: { path: "$assignedToInfo", preserveNullAndEmptyArrays: false } },
                // match only documents where this assignee entry belongs to the requested user
                { $match: { "assignedToInfo.user_id": new mongoose.Types.ObjectId(userId) } },
                {
                    $facet: {
                        total_assigned: [{ $count: "count" }],

                        total_completed: [
                            { $match: { "assignedToInfo.status": "completed" } },
                            { $count: "count" }
                        ],

                        in_progress: [
                            { $match: { "assignedToInfo.status": "in_progress" } },
                            { $count: "count" }
                        ],

                        pending: [
                            { $match: { "assignedToInfo.status": "pending" } },
                            { $count: "count" }
                        ],

                        // overdue relative to now and where the assignee hasn't completed their part
                        overdue: [
                            { $match: { dueDate: { $lt: now }, "assignedToInfo.status": { $ne: "completed" } } },
                            { $count: "count" }
                        ],

                        // group by task priority/status but only for tasks where this user is the assignee (we already filtered)
                        tasks_by_priority: [
                            { $group: { _id: "$priority", count: { $sum: 1 } } }
                        ],

                        tasks_by_status: [
                            { $group: { _id: "$status", count: { $sum: 1 } } }
                        ]
                    }
                }
            ]).allowDiskUse(false).exec();

            const s = summary[0];

            return res.status(200).json({
                success: true,
                role: "employee",
                data: {
                total_assigned: s.total_assigned[0]?.count || 0,
                total_completed: s.total_completed[0]?.count || 0,
                in_progress: s.in_progress[0]?.count || 0,
                pending: s.pending[0]?.count || 0,
                overdue: s.overdue[0]?.count || 0,
                tasks_by_priority: s.tasks_by_priority,
                tasks_by_status: s.tasks_by_status,
                },
            });
        }

        // ------------------------------------------------------
        // ADMIN SUMMARY
        // ------------------------------------------------------
        if (roleType === "admin") {
            const uid = new mongoose.Types.ObjectId(userId);
            const now = new Date();

            const summary = await TaskModel.aggregate([
                {
                $facet: {
                    created_by_admin: [
                    { $match: { ...match, createdBy: uid } },
                    { $count: "count" }
                    ],

                    assigned_by_admin: [
                    { $match: { ...match, createdBy: uid } },
                    { $group: { _id: null, total: { $sum: { $size: "$assignedTo" } } } }
                    ],

                    total_completed: [
                    { $match: { ...match, status: "completed" } },
                    { $count: "count" }
                    ],

                    total_remaining: [
                    { $match: { ...match, status: { $ne: "completed" } } },
                    { $count: "count" }
                    ],

                    overdue: [
                    { $match: { ...match, dueDate: { $lt: now }, status: { $ne: "completed" } } },
                    { $count: "count" }
                    ],

                    tasks_by_priority: [
                    { $match: match },
                    { $group: { _id: "$priority", count: { $sum: 1 } } }
                    ],

                    tasks_by_status: [
                    { $match: match },
                    { $group: { _id: "$status", count: { $sum: 1 } } }
                    ]
                }
                }
            ]);

            const s = summary[0];

            return res.status(200).json({
                success: true,
                role: "admin",
                data: {
                created_by_admin: s.created_by_admin[0]?.count || 0,
                assigned_by_admin: s.assigned_by_admin[0]?.total || 0,
                total_completed: s.total_completed[0]?.count || 0,
                total_remaining: s.total_remaining[0]?.count || 0,
                overdue: s.overdue[0]?.count || 0,
                tasks_by_priority: s.tasks_by_priority,
                tasks_by_status: s.tasks_by_status,
                },
            });
        }

        return res.status(400).json({
        success: false,
        message: "roleType must be 'employee' or 'admin'",
        });

    } catch (err) {
        console.error("getTaskSummary error", err);
        return res.status(500).json({
        success: false,
        message: "Internal Server Error",
        error: err.message,
        });
    }
};


module.exports = {
  CreateTaskController,
  GetTasksController,
  GetTaskByIdController,
  UpdateTaskController,
  DeleteTaskController,
  AddTaskActivityController,
  GetTaskActivitiesController,
  DeleteTaskActivityController,
  UpdateAssigneeStatusController,
  TaskSummeryController,
}
