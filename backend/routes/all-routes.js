const { AuthRoutes } = require('./auth/auth-routes');
const { CategoryRoute } = require('./category/category-route');
const { TaskRoutes } = require('./task/task-routes');
const { UserRoutes } = require('./user/user-routes');
const AllRoutes = require('express').Router();

AllRoutes.use('/user', UserRoutes);
AllRoutes.use('/tasks', TaskRoutes);
AllRoutes.use('/auth', AuthRoutes);
AllRoutes.use('/category', CategoryRoute);

module.exports = { AllRoutes };