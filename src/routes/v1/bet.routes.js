import express from "express";

import { placeBet } from "../../controllers/bet.controller.js";

import authMiddleware from "../../middlewares/auth.middleware.js";
import validate from "../../middlewares/validate.middleware.js";

import { placeBetSchema } from "../../validators/bet.validator.js";

const router = express.Router();

router.post(
    "/placeBet",
    authMiddleware,
    validate(placeBetSchema),
    placeBet
);

export default router;