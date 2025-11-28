const { LoginController, Logoutme, GetMeController } = require("../../controllers/auth-controller/auth-controller");
const { RoleVerifyMiddleware } = require("../../middlewares/role-verify-middleware");
// const { ForgotPasswordRouter } = require("./forgot-password-router");
// const { SessionRouter } = require("./sessions-route");

const AuthRoutes = require("express").Router();

// AuthRoutes.post("/signup", signup);
AuthRoutes.post("/login", LoginController);
// AuthRoutes.use('/forgot', ForgotPasswordRouter)

// logout
AuthRoutes.post("/logout", Logoutme);

AuthRoutes.get('/me', RoleVerifyMiddleware('all'), GetMeController)

// AuthRoutes.patch('/change-password', RoleVerifyMiddleware('all'), changePasswordController)
// AuthRoutes.patch('/update-profile', RoleVerifyMiddleware('all'), UpdateProfileController)

// AuthRoutes.use('/sessions' , SessionRouter) 

module.exports = {
   AuthRoutes,
};