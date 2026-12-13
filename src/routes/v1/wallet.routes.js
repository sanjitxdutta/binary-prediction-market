import express from "express";

import {
    onramp,
    getTransactions
} from "../../controllers/wallet.controller.js";

import authMiddleware from "../../middlewares/auth.middleware.js";
import validate from "../../middlewares/validate.middleware.js";

import { onrampSchema } from "../../validators/wallet.validator.js";

const router = express.Router();

router.post(
    "/onramp",
    authMiddleware,
    validate(onrampSchema),
    onramp
);

router.get(
    "/transaction",
    authMiddleware,
    getTransactions
);

export default router;