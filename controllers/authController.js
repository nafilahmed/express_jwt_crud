const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const {
    createUser,
    findUserByEmail
} = require('../models/userModel');

exports.register = async (req, res) => {
    try {
        const { name, email, password } = req.body;

        const existing = await findUserByEmail(email);

        if (existing) {
            return res.status(400).json({
                message: 'Email already exists'
            });
        }

        const hashedPassword =
            await bcrypt.hash(password, 10);

        const user = await createUser(
            name,
            email,
            hashedPassword
        );

        res.status(201).json(user);

    } catch (error) {
        res.status(500).json({
            error: error.message
        });
    }
};

exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;

        const user = await findUserByEmail(email);

        if (!user) {
            return res.status(400).json({
                message: 'Invalid credentials'
            });
        }

        const match =
            await bcrypt.compare(
                password,
                user.password
            );

        if (!match) {
            return res.status(400).json({
                message: 'Invalid credentials'
            });
        }

        const token = jwt.sign(
            {
                id: user.id
            },
            process.env.JWT_SECRET,
            {
                expiresIn: '1d'
            }
        );

        req.session.user = {
            id: user.id,
            name: user.name,
            email: user.email
        };

        res.json({
            token,
            user: req.session.user
        });

    } catch (error) {
        res.status(500).json({
            error: error.message
        });
    }
};
