import bcrypt from "bcrypt";
import User from "../models/User.js";

export const signup = async (req, res) => {
    try {
        const { username, password } = req.body;

        // Check existing user
        const existingUser = await User.findOne({ username });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "Username already exists"
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Create user
        const user = await User.create({
            username,
            password: hashedPassword
        });

        return res.status(200).json({
            success: true,
            id: user._id
        });

    } catch (error) {
        // Handle duplicate username race condition
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Username already exists"
            });
        }

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};