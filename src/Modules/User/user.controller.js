import { Router } from "express";
import * as userService from "./user.service.js";
import { authentication } from "../../Middlewares/auth.middleware.js"
import { localUploadMulter, fileValidation } from "../../multer/local.multer.js";
import { validation } from "../../Middlewares/validation.middleware.js";
import { profileImageSchema, coverImagesSchema } from "./user.validation.js";
import { cloudFileUploadMulter } from "../../multer/cloud.multer.js";

const router = Router();

router.get("/", userService.listAllUsers);

router.patch("/update", 
    authentication({ tokenType: tokenTypeEnum.ACCESS }), 
    authorization({ accessRoles: [roleEnum.USER] }), 
    userService.updateProfile);

router.patch("/profile-image", 
    authentication,
    authorization({acceessRoles: [roleEnum.ADMIN] }),
    cloudFileUploadMulter({ validation: [...fileValidation.images] }).single("profileImage"),
    userService.profileImage
);

router.patch("/cover-images", 
    authentication,
    cloudFileUploadMulter({ validation: [...fileValidation.images] }).array("coverImages", 5),
    userService.coverImages
);

router.delete(
    "{/:userId}/freeze-account",
    authentication({ tokenType: tokenTypeEnum.ACCESS }),
    authorization({ accessRoles: [roleEnum.USER, roleEnum.ADMIN] }),
    validation(freezeAccountSchema),
)

router.patch(
    "{/:userId}/restore-account",
    authentication({ tokenType: tokenTypeEnum.ACCESS }),
    authorization({ accessRoles: [roleEnum.USER, roleEnum.ADMIN] }),
    validation(restoreAccountSchema),
    userService.restoreAccount
)

export default router;