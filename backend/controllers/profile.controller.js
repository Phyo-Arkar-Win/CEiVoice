import bcrypt from "bcryptjs";
import User from "../models/user.js";

// The client crops and shrinks pictures to 256x256 before upload, so a real one is ~20-60 KB.
const AVATAR_PATTERN = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/;
const MAX_AVATAR_LENGTH = 400 * 1024;
const MAX_NAME_LENGTH = 60;
const MIN_PASSWORD_LENGTH = 8;

// Only the fields the browser needs: never the password hash or refresh tokens.
export const toPublicUser = (user) => ({
    _id: user._id,
    email: user.email,
    name: user.name,
    role: user.role,
    scopes: user.scopes,
    avatar: user.avatar || null,
    hasPassword: Boolean(user.password),
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
});

export const getProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user._id).select('+password');
        if (!user) return res.status(404).json({ message: "User not found." });
        res.status(200).json({ user: toPublicUser(user) });
    } catch (error) {
        res.status(500).json({ message: `Cannot load profile. ${error.message}` });
    }
};

export const updateProfile = async (req, res) => {
    try {
        const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
        if (!name) return res.status(400).json({ message: "Name is required." });
        if (name.length > MAX_NAME_LENGTH) {
            return res.status(400).json({ message: `Name must be ${MAX_NAME_LENGTH} characters or fewer.` });
        }

        const user = await User.findByIdAndUpdate(req.user._id, { name }, { new: true, runValidators: true }).select('+password');
        if (!user) return res.status(404).json({ message: "User not found." });
        res.status(200).json({ message: "Profile updated.", user: toPublicUser(user) });
    } catch (error) {
        res.status(500).json({ message: `Cannot update profile. ${error.message}` });
    }
};

export const updateAvatar = async (req, res) => {
    try {
        const { avatar } = req.body;
        if (typeof avatar !== "string" || !AVATAR_PATTERN.test(avatar)) {
            return res.status(400).json({ message: "Picture must be a PNG, JPEG or WebP image." });
        }
        if (avatar.length > MAX_AVATAR_LENGTH) {
            return res.status(413).json({ message: "Picture is too large." });
        }

        const user = await User.findByIdAndUpdate(req.user._id, { avatar }, { new: true }).select('+password');
        if (!user) return res.status(404).json({ message: "User not found." });
        res.status(200).json({ message: "Profile picture updated.", user: toPublicUser(user) });
    } catch (error) {
        res.status(500).json({ message: `Cannot update picture. ${error.message}` });
    }
};

export const removeAvatar = async (req, res) => {
    try {
        const user = await User.findByIdAndUpdate(req.user._id, { $unset: { avatar: 1 } }, { new: true }).select('+password');
        if (!user) return res.status(404).json({ message: "User not found." });
        res.status(200).json({ message: "Profile picture removed.", user: toPublicUser(user) });
    } catch (error) {
        res.status(500).json({ message: `Cannot remove picture. ${error.message}` });
    }
};

export const changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;
        if (typeof newPassword !== "string" || newPassword.length < MIN_PASSWORD_LENGTH) {
            return res.status(400).json({ message: `New password must be at least ${MIN_PASSWORD_LENGTH} characters.` });
        }

        const user = await User.findById(req.user._id).select('+password +refreshTokens');
        if (!user) return res.status(404).json({ message: "User not found." });

        // Accounts made with Google sign-in have no password yet; they may set one without a current password.
        if (user.password) {
            const correct = typeof currentPassword === "string" && (await bcrypt.compare(currentPassword, user.password));
            if (!correct) return res.status(400).json({ message: "Current password is incorrect." });
        }

        user.password = await bcrypt.hash(newPassword, 10);
        // Sign out every other session; keep the one making this request.
        user.refreshTokens = user.refreshTokens.filter((token) => token === req.cookies.refreshToken);
        await user.save();

        res.status(200).json({ message: "Password updated.", user: toPublicUser(user) });
    } catch (error) {
        res.status(500).json({ message: `Cannot change password. ${error.message}` });
    }
};
