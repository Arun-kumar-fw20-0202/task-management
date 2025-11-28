const { CreateCategoryController, GetCategoriesController, GetCategoryByIdController, UpdateCategoryController, DeleteCategoryController } = require('../../controllers/category-controller/category-controller');
const { RoleVerifyMiddleware } = require('../../middlewares/role-verify-middleware');

const CategoryRoute = require('express').Router();

CategoryRoute.post('/create', RoleVerifyMiddleware('superadmin'), CreateCategoryController)
CategoryRoute.get('/', RoleVerifyMiddleware('all'), GetCategoriesController)
CategoryRoute.get('/:id', RoleVerifyMiddleware('all'), GetCategoryByIdController)
CategoryRoute.put('/:id', RoleVerifyMiddleware('superadmin'), UpdateCategoryController)
CategoryRoute.delete('/:id', RoleVerifyMiddleware('superadmin'), DeleteCategoryController)


module.exports = { CategoryRoute };