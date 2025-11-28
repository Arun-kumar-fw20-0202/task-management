const { CreateTaskController, GetTasksController, GetTaskByIdController, UpdateTaskController, DeleteTaskController, AddTaskActivityController, GetTaskActivitiesController, DeleteTaskActivityController, UpdateAssigneeStatusController, TaskSummeryController } = require('../../controllers/task-controller/task-controller');
const { RoleVerifyMiddleware } = require('../../middlewares/role-verify-middleware');

const TaskRoutes = require('express').Router();

// Create task - any authenticated user
TaskRoutes.post('/create', RoleVerifyMiddleware('admin'), CreateTaskController);

// task activity routes
// Add activity: employees (if assigned) or admins in same org, superadmin
TaskRoutes.post('/:taskId/activity', RoleVerifyMiddleware('all'), AddTaskActivityController);
// List activities for a task
TaskRoutes.get('/:taskId/activity', RoleVerifyMiddleware('all'), GetTaskActivitiesController);
// Delete an activity (activity owner or admin)
TaskRoutes.delete('/:taskId/activity/:activityId', RoleVerifyMiddleware('all'), DeleteTaskActivityController);

// Update assignee status (employee updates their own, admin/superadmin can update any in org)
TaskRoutes.patch('/:taskId/assignee/:assigneeId/status', RoleVerifyMiddleware('employee'), UpdateAssigneeStatusController);

TaskRoutes.get('/summary', RoleVerifyMiddleware('all'), TaskSummeryController);

// List tasks - any authenticated user (scoped by org for non-superadmins)
TaskRoutes.get('/', RoleVerifyMiddleware('all'), GetTasksController);

// Get single task
TaskRoutes.get('/:id', RoleVerifyMiddleware('all'), GetTaskByIdController);

// Update task - creator or org admin
TaskRoutes.patch('/:id', RoleVerifyMiddleware('admin'), UpdateTaskController);

// Delete task - creator or org admin (soft)
TaskRoutes.delete('/:id', RoleVerifyMiddleware('admin','superadmin'), DeleteTaskController);

module.exports = { TaskRoutes };