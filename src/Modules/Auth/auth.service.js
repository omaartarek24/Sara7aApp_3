import UserModel, { genderEnum, providerEnum } from "../../DB/Models/user.model.js";
import { successResponse } from "../../Utils/successResponse.utils.js";
import * as dbService from "../../DB/dbService.js";
import { asymmetricEncrypt } from "../../Utils/Encryption/encryption.utils.js";
import { compare, hash } from "../../Utils/Hashing//hashing.utils.js";
import { customAlphabet } from "nanoid";
import { generateToken } from "../../Utils/JWT/jwt.utils.js";
import {v4 as uuid} from "uuid";
import TokenModel from "../../DB/Models/token.model.js";
import { OAuth2Client } from 'google-auth-library';
import userModel from "../../DB/Models/user.model.js";

export const signup = async (req, res, next) => {
        const {firstName, lastName, email, password, gender, phone} = req.body;

        const checkUser = await dbService.findOne({
            model: UserModel, 
            filter: {email, confirmEmail: {$exists: false}, confirmEmailOTP},
        });
        if(checkUser)
        {
            return next(new Error("User already exists", {cause: 409}));
        }
        const otp = customAlphabet("0123456789qwertyuioplkjhgfdsa", 6)();

        const user = await dbService.create({
            model: UserModel, 
            data: [
                {
                    firstName, 
                    lastName, 
                    email, 
                    password: await hash({plainText: password}), 
                    phone: asymmetricEncrypt(phone),
                    confirmEmailOTP: await hash({plaintext: otp}),
                    gender, 
                },
            ],
        });

        eventEmitter.emit("confirmEmail", {to: email, otp, firstName});

        return successResponse({
            res, 
            statusCode: 201, 
            message: "User Created Successfully", 
            data: {user} 
        });
};

export const login = async (req, res) => {
        const {email, password} = req.body;

        const checkUser = await dbService.findOne({
            model: UserModel, 
            filter: {email},
        });

        if(!checkUser)
        {
            return next(new Error("User Not Found or Email Already Confirmed", {cause: 404}));
        }

        if(!(await compare({plainText: otp, hash: checkUser.confirmEmailOTP})))
            return next(new Error("Invalid OTP", {cause: 400}));

        if(!checkUser.confirmEmail) 
            return next(new Error("Confirm Your Email", {cause: 400}));

        const credentials = await getNewLoginCredentials(checkUser);

        return successResponse({
            res, 
            statusCode: 200, 
            message: "User LoggedIn Successfully",
            data: { credentials },
        });
};

export const confirmEmail = async (req, res, next) => {
        const {email, otp} = req.body;

        const checkUser = await dbService.findOne({
            model: UserModel, 
            filter: {
                email, 
                confirmEmail: {$exists: false}, 
                confirmEmailOTP: { $exists: true },
            },
        });
        if (!checkUser) {
            return next(new Error("User Not Found or Email Already Confirmed", {cause: 404}));
        };

        if (!(await compare({plainText: otp, hash: checkUser.confirmEmailOTP}))) {
            return next(new Error("Invalid OTP", {cause: 400}));
        }

        await dbService.updateOne({
            model: UserModel, 
            filter: { email }, 
            data: {
                confirmEmail: Date.now(), 
                $unset: { confirmEmailOTP: true },
                $inc: { __v: 1 },
            },
        });

        return successResponse({
            res, 
            statusCode: 200, 
            message: "Email Confirmed Successfully", 
        });
};

export const logout = async (req, res, next) => {
        await dbService.create({
            model: TokenModel,
            data: [
                {
                jwtid: req.decodedData.jti,
                expiresIn: new Date(req.decodedData.exp * 1000),
                userId: req.user._id,
                },
        ]
        })

        return successResponse({
            res, 
            statusCode: 200, 
            message: "Logged Out Successfully", 
        });
};

export const refreshToken = async (req, res, next) => {
        const { refreshToken } = req.headers;

        const decoded = verifyToken({
            token: refreshToken, 
            secretKey: process.env.TOKEN_REFRESH_SECRET,
        });

        const accessToken = await generateToken({
            payload: {id: decoded.id, email: decoded.email}, 
            secretKey: process.env.TOKEN_ACCESS_SECRET,
            options: {
                expiresIn: parseInt(process.env.TOKEN_ACCESS_EXPIRES_IN),
                jwtid: uuid(),
            },
        });

        return successResponse({
            res, 
            statusCode: 200, 
            message: "Token Refreshed Successfully", 
            data: { accessToken },
        });
};

export const forgetPassword = async (req, res, next) => {
        const { email } = req.body;

        const otp = await customAlphabet("0123456789abcdefghijklmnopqrstuvwxyz", 6)();

        const user = await dbService.findOneAndUpdate({
            model: userModel,
            filter: {
                email,
                confirmEmail: { $exists: true },
            },
        }, { data: {
            forgetPasswordOTP: await hash({ plaintext: otp }),
        }
    }
);
        if(!user) return next(new Error("User Not Found or Email Not Confirmed", { cause: 404 })
        );

        eventEmitter.emit("forgetPassword", {
            to: email,
            firstName: user.firstName,
            otp,
        });

        return successResponse({
            res, 
            statusCode: 200, 
            message: "Token Refreshed Successfully",
        });
};

export const resetPassword = async (req, res, next) => {
        const { email, otp, password } = req.body;

        const user = await dbService.findOne({
            model: UserModel,
            filter: {
                email,
                confirmEmail: { $exists: true },
            },
        });
        if (!user) return next(new Error("Invalid-Account", { cause: 404 }));

        if (!(await compare({ plaintext: otp, hash: user.forgetPasswordOTP }))) 
            return next(new Error("Invalid OTP", { cause: 400 }))

        await dbService.updateOne({
            model: UserModel,
            filter: { email },
            data: {
                password: await hash({ plaintext: password }),
                $unset: { forgetPasswordOTP: true },
                $inc: { __v: 1 },
            }
        })

        return successResponse({
            res, 
            statusCode: 200, 
            message: "Password Reset Successfully",
        });
};

async function verifyGoogleAccount ({idToken}) {
    const client = new OAuth2Client();
    const ticket = await client.verifyIdToken({
        idToken,
        audience: process.env.CLIENT_ID,
    });
    
    const payload = ticket.getPayload();
    return payload;
}

export const loginWithGmail = async (req, res, next) => {
        const { idToken } = req.body;

        const { email, email_verified, given_name, family_name } = 
        await verifyGoogleAccount({ idToken });
        
    if(!email_verified) 
        return next(new Error("Email Not Verified", { cause: 401 }))

        const user = await dbService.findOne({
            model: userModel,
            filter: {email}
        });
        if(user) {
            if(user.providers === providerEnum.GOOGLE ) {
            
            const credentials = await getNewLoginCredentials(user);

        return successResponse({
            res, 
            statusCode: 200, 
            message: "User LoggedIn Successfully",
            data: { credentials },
        });
            }
        }

        const newUser = await dbService.create({
            model: userModel,
            data: [{
                firstName: given_name,
                lastName: family_name,
                email,
                confirmEmail: Date.now(),
                providers: providerEnum.GOOGLE,
            },
        ],
    });

        const credentials = await getNewLoginCredentials(newUser);
    
        return successResponse({
            res, 
            statusCode: 200, 
            message: "User LoggedIn Successfully",
            data: { credentials },
        });
}