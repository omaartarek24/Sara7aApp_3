import joi from "joi";
import { Types } from "mongoose";
import { genderEnum } from "../DB/Models/user.model.js";

export const validation = (schema) => {
    return (req, res, next) => {

        const validationError = [];
        for ( const key of Object.keys(schema) ) {
            const validationResults = schema[key].validate(req[key], {
                abortEarly: false,
            });
            if (validationResults.error) {
                validationError.push({ key, details: validationResults.error.details });
            }
        }

        if (validationError.length)
            return res
            .status(400)
            .json({ message: "Validation Error", details: validationError });

            return next();
    }
};

export const generalFields = {
    firstName: joi.string().min(2).max(20).messages({
            "string.min": "First name must be at least 2 characters long",
            "string.max": "First name must be at most 20 characters long",
            "any.required": "First name is Mandatory",
        }),
        lastName: joi.string().min(2).max(20).messages({
            "string.min": "Last name must be at least 2 characters long",
            "string.max": "Last name must be at most 20 characters long",
            "any.required": "Last name is Mandatory",
        }),
        email: joi
        .string()
        .email({
            minDomainSegments: 2,
            maxDomainSegments: 5,
            tlds: { allow: ["com", "net", "org", "edu"] },
        }),
        password: joi.string(),
        confirmPassword: joi.ref("password"),
        gender: joi
        .string()
        .valid(...Object.values(genderEnum))
        .default(genderEnum.MALE),
        phone: joi.string().pattern(new RegExp(/^01[0125][0-8]{8}$/)),
        otp: joi.string(),
        id: joi.string().custom((value, helpers) => {
                return (
                    Types.ObjectId.isValid(value) ||
                    helpers.message("Invalid ObjectId Format")
                );
            }),
        file: {
            fieldname: joi.string(),
            originalname: joi.string(),
            encoding: joi.string(),
            mimetype: joi.string(),
            size: joi.number().positive(),
            destination: joi.string(),
            filename: joi.string(),
            finalPath: joi.string(),
            path: joi.string(),
        }
}