import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
    email: { type: String, required: true, unique: true },
    password: { type: String, select: false },
    name: { type: String, required: true },
    avatar: { type: String },
    role: { type: String, enum: ['user', 'admin', "assignee"], default: 'user' },
    scopes: [
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Scope"
        }
    ],
    refreshTokens: { type: [String], select: false }
}, { timestamps: true });

// Also protect newly created documents and queries that explicitly select credentials.
const redactCredentials = (_document, result) => {
    delete result.password;
    delete result.refreshTokens;
    return result;
};
userSchema.set('toJSON', { transform: redactCredentials });
userSchema.set('toObject', { transform: redactCredentials });

export default mongoose.model('User', userSchema);
