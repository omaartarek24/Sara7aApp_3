import joi from "joi";
import { generalFields } from "../../Middlewares/validation.middleware.js";

export const profileImageSchema = {
    file: joi.object({
        fieldname: generalFields.file.fieldname.valid("profileImage").required(),
        original: generalFields.file.originalname.required(),
        encoding: generalFields.file.encoding.required(),
        mimtype: generalFields.file.mimetype
        .valid(...fileValaidation.images)
        .required(),
        size: generalFields.file.size.max(5 * 1024 * 1024).required(),
        destination: generalFields.file.destination.required(),
        filename: generalFields.file.filename.required(),
        path: generalFields.file.path.required(),
        finalPath: generalFields.file.finalPath.required(),
    }).required()
}

export const coverImagesSchema = {
    file: joi.object({
        fieldname: generalFields.file.fieldname.valid("profileImage").required(),
        original: generalFields.file.originalname.required(),
        encoding: generalFields.file.encoding.required(),
        mimtype: generalFields.file.mimetype
        .valid(...fileValaidation.images)
        .required(),
        size: generalFields.file.size.max(5 * 1024 * 1024).required(),
        destination: generalFields.file.destination.required(),
        filename: generalFields.file.filename.required(),
        path: generalFields.file.path.required(),
        finalPath: generalFields.file.finalPath.required(),
    }).required()
}

export const freezeAccountSchema = {
    params: joi.object({
        userId: generalFields.id,
    }),
};

export const restoreAccountSchema = {
    params: joi.object({
        userId: generalFields.id.required(),
    }),
};