import * as dbService from "../../DB/db.service.js";
import UserModel from "../../DB/Models/user.model.js";
import MessageModel from "../../DB/Models/message.model.js";
import { successResponse } from "../../Utils/successResponse.utils";

export const sendMessage = async (req, res) => {
    const { content } = req.body;
    const { receiverId } = req.params;

    const user = await dbService.findById({
        model: UserModel,
        id: receiverId,
    });
    if (!user) return next (new Error("Receiver not found", { cause: 404 }));

    const message = await dbService.create({
        model: MessageModel,
        data: [
            {
                content,
                receiverId: user._id,
            },
        ],
    });

    return successResponse({
        res,
        status: 201,
        message: "Message created sucessfully",
        data: { message },
    });
};

export const getMessages = async (req, res) => {

    const messages = await dbService.find({
        model: MessageModel,
        populate: [
            { path: "receiverId", select: "firstName lastName email gender -_id" },
        ]
    });
    if (!user) return next (new Error("Receiver not found", { cause: 404 }));

    return successResponse({
        res,
        status: 200,
        message: "Message Fetched sucessfully",
        data: { messages },
    });
};