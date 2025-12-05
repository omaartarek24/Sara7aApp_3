import * as dbService from "../../Services/db.service.js";
import UserModel from "../../DB/Models/user.model.js";
import { asymmetricDecrypt, decrypt } from "../../Utils/Encryption/encryption.utils.js";
import { cloudinaryConfig } from "../../Utils/multer/cloudinary.config.js";
import { successResponse } from "../../Utils/successResponse.utils.js";

export const listAllUsers = async (req, res, next) => {

    let users = await dbService.find({
        model: UserModel,
        populate: [{ path: "messages.receiverId", select: "content -_id"},
                   { path: "senderId"}
                ]
    });

    users = users.map(user => {
        return { ...user, phone: asymmetricDecrypt(user.phone)};
    });

    return successResponse({
        res,
        statusCode: 200,
        message: "Users Fetched Successfully",
        data: {users},
    });
};

export const updateProfile = async (req, res, next) => {
    const { firstName, lastName, gender } = req.body;

    const user = await dbService.findByIdAndUpdate({
        model: UserModel,
        id: req.decoded.id,
        data: { firstName, lastName, gender, $inc: { __v: 1 } },
        userId: req.user._id,
    });

    return successResponse({
        res,
        statusCode: 200,
        message: "Users Fetched Successfully",
        data: { user },
    });
};

export const profileImage = async (req, res, next) => {
    const { public_id, secure_url } = await cloudinaryConfig().uploader.upload(
        req.file.path, 
        {
        folder: `Sara7aApp/Users/${req.user._id}`,
        }
    );

    const user = await dbService.findOneAndUpdate({
        model: UserModel,
        filter: { _id: req.user._id },
        data: { cloudProfileImage: { public_id, secure_url } },
    });

    if(req.user.cloudProfileImage?.public_id) {
        await cloudinaryConfig().uploader.destroy(req.user.cloudProfileImage?.public_id);
    }

    return successResponse({
        res,
        statusCode: 200,
        message: "Image Updated Successfully",
        data: { user },
    });
};

export const coverImages = async (req, res, next) => {

    const attachments = [];

    for(const file of req.files) {
        const {public_id, secure_url} = await cloudinaryConfig().uploader.upload(file.paths, {
            folder: `Sara7aApp/Users/${req.user._id}`, 
        }
    );

    fs.unlinkSync(file.path);

    attachments.push({public_id, secure_url});
    }

    if(req.user.cloudCoverImages?.length) {
        for(const img of req.user.cloudCoverImages) {
            await cloudinaryConfig().uploader.destroy(img.public_id);
        }
    }

    const user = await dbService.findOneAndUpdate({
        model: UserModel,
        filter: { _id: req.user._id },
        data: { cloudCoverImages: attachments },
    });

    return successResponse({
        res,
        statusCode: 200,
        message: "Cover Images Updated Successfully",
        data: { file: req.file },
    });
};

export const freezeAccount = async (req, res, next) => {
    const { userId } = req.params;
    if (userId && req.user.role !== roleEnum.ADMIN ) {
        return next(new Error("You are not authorized to freeze this account"));
    }

    const updatedUser = await dbService.findOneAndUpdate({
        model: UserModel,
        filter: {
            _id: userId || req.user._id,
            freezedAt: { $exists: false },
        },
        data: {
            freezedAt: Date.now(),
            freezedBy: req.user._id,
        },
    });

    return updatedUser ? successResponse({req, statusCode: 200, message: "Profile Freezed Successfully", data: { user: updatedUser }}) : next(new Error("Invalid Account"));
};

export const restoreAccount = async (req, res, next) => {
    const { userId } = req.params;

    const updatedUser = await dbService.findOneAndUpdate({
        model: UserModel,
        filter: {
            _id: userId,
            freezedAt: { $exists: true },
            freezedBy: { $exists: true },
        },
        data: {
            $unset: {
                freezedAt: true,
                freezedBy: true,
            },
            restoredAt: Date.now(),
            restoredBy: req.user._id,
            },
    });

    return updatedUser ? successResponse({req, statusCode: 200, message: "Profile Restored Successfully", data: { user: updatedUser }}) : next(new Error("Invalid Account"));
};