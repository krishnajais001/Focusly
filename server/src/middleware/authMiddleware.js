import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { sendResponse } from '../utils/apiResponse.js';

const getTokenFromCookie = (cookieHeader) => {
  if (!cookieHeader) return null;
  const match = cookieHeader
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith('token='));
  return match ? decodeURIComponent(match.slice('token='.length)) : null;
};

export const protect = async (req, res, next) => {
  try {
    let token;

    if (req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    } else {
      token = getTokenFromCookie(req.headers.cookie);
    }

    if (!token) {
      return sendResponse(res, 401, 'Not authorized, no token provided');
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);

    if (!user) {
      return sendResponse(res, 401, 'Not authorized, user no longer exists');
    }

    req.user = user;
    return next();
  } catch (error) {
    return sendResponse(res, 401, 'Not authorized, invalid or expired token');
  }
};
