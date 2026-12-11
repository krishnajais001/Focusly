import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { sendResponse } from '../utils/apiResponse.js';

const signToken = (userId) => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not defined in environment variables');
  }
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

const formatUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

const getCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000,
});

export const signup = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return sendResponse(res, 400, 'Name, email, and password are required');
    }

    const normalizedEmail = email.toLowerCase().trim();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return sendResponse(res, 409, 'Email is already registered');
    }

    const user = await User.create({
      name,
      email: normalizedEmail,
      password,
    });

    return sendResponse(res, 201, 'User registered successfully', {
      user: formatUser(user),
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      return sendResponse(res, 400, error.message);
    }
    if (error.code === 11000) {
      return sendResponse(res, 409, 'Email is already registered');
    }
    return sendResponse(res, 500, 'Internal server error');
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return sendResponse(res, 400, 'Email and password are required');
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      return sendResponse(res, 401, 'Invalid email or password');
    }

    const token = signToken(user._id);
    res.cookie('token', token, getCookieOptions());

    return sendResponse(res, 200, 'Logged in successfully', {
      user: formatUser(user),
      token,
    });
  } catch (error) {
    return sendResponse(res, 500, 'Internal server error');
  }
};

export const logout = (req, res) => {
  res.clearCookie('token', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
  });

  return sendResponse(res, 200, 'Logged out successfully');
};
