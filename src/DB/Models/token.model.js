import mongoose from "mongoose";

const tokenSchema = new mongoose.Schema(
    {
        jwtid: {
            type: String,
            required: true,
            unique: true,
        },
        expiresIn: {
            type: Date,
            required: true,
        },
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
        }
    }, 
{timestamps: true}
);


const tokenModel = mongoose.models.Token || mongoose.model("Token", tokenSchema);

export default TokenModel;