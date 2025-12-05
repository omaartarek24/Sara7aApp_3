import { Router } from "express";
import * as authService from "./auth.service.js";
import { authentication } from "../../Middlewares/authentication.middleware.js";
import { validation } from "../../Middlewares/validation.middleware.js";
import { 
    confirmEmailSchema,
    loginSchema,
    signupSchema,
    forgetPasswordSchema,
    resetPasswordSchema,
} from "./auth.validation.js";
const router = Router();

router.post("/signup", validation(signupSchema), authService.signup);

router.post("/login", validation(loginSchema), authService.login);

router.patch("confirm-email", validation(confirmEmailSchema), authService.confirmEmail);

router.post("/revoke-token", authentication, authService.logout);

router.post("/refresh-token", authService.refreshToken);

router.post("/forget-password", validation(forgetPasswordSchema), authService.forgetPassword);

router.post("/reset-password", validation(resetPasswordSchema), authService.resetPassword);

export default router; 