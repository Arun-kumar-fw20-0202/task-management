const {
	CreateAdminOrEmployeeController,
	GetUsersController,
	GetUserByIdController,
	UpdateUserController,
	DeleteUserController,
} = require('../../controllers/user/user-controller');
const { RoleVerifyMiddleware } = require('../../middlewares/role-verify-middleware');

const UserRoutes = require('express').Router();

// Create user: superadmin can create admin or employee, admin can create employee
UserRoutes.post('/create', RoleVerifyMiddleware('superadmin', 'admin'), CreateAdminOrEmployeeController);

// Fetch list (with filters, pagination) - any authenticated user
UserRoutes.get('/', RoleVerifyMiddleware('superadmin','admin'), GetUsersController);

// Fetch single user
UserRoutes.get('/:id', RoleVerifyMiddleware('superadmin','admin'), GetUserByIdController);

// Update user - superadmin or admin (with limitations enforced in controller)
UserRoutes.put('/:id', RoleVerifyMiddleware('superadmin', 'admin'), UpdateUserController);

// Delete (soft) user
UserRoutes.delete('/:id', RoleVerifyMiddleware('superadmin', 'admin'), DeleteUserController);

module.exports = { UserRoutes };