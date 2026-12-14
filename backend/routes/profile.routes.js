import { Router } from "express";
import { protect } from "../middlewares/auth.middleware.js";
import { getProfile, updateProfile, updateAvatar, removeAvatar, changePassword } from "../controllers/profile.controller.js";

// Every signed-in role (user, assignee, admin) manages its own profile here.
const router = Router();

router.get("/", protect, getProfile);
router.patch("/", protect, updateProfile);
router.put("/avatar", protect, updateAvatar);
router.delete("/avatar", protect, removeAvatar);
router.patch("/password", protect, changePassword);

export default router;
