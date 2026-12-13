import express from "express";

import { signup, signin } from "../../controllers/auth.controller.js";

import validate from "../../middlewares/validate.middleware.js";

import { signupSchema, signinSchema } from "../../validators/auth.validator.js";

const router = express.Router();

router.post("/signup", validate(signupSchema), signup);

router.post("/signin", validate(signinSchema), signin);

export default router;