import mongoose from 'mongoose';
import Task from '../models/Task.js';
import { sendResponse } from '../utils/apiResponse.js';

const ALLOWED_UPDATE_FIELDS = ['title', 'description', 'status', 'priority', 'dueDate'];

const handleError = (res, error) => {
  if (error.name === 'ValidationError' || error.name === 'CastError') {
    return sendResponse(res, 400, error.message);
  }
  return sendResponse(res, 500, 'Internal server error');
};

const findAuthorizedTask = async (id, userId, res) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    sendResponse(res, 400, 'Invalid task ID');
    return null;
  }

  const task = await Task.findById(id);
  if (!task) {
    sendResponse(res, 404, 'Task not found');
    return null;
  }

  if (task.user.toString() !== userId.toString()) {
    sendResponse(res, 403, 'Not authorized to access this task');
    return null;
  }

  return task;
};

export const createTask = async (req, res) => {
  try {
    const { title, description, status, priority, dueDate } = req.body;

    const task = await Task.create({
      title,
      description,
      status,
      priority,
      dueDate,
      user: req.user._id,
    });

    return sendResponse(res, 201, 'Task created successfully', task);
  } catch (error) {
    return handleError(res, error);
  }
};

export const getTasks = async (req, res) => {
  try {
    const tasks = await Task.find({ user: req.user._id }).sort({ createdAt: -1 });
    return sendResponse(res, 200, 'Tasks fetched successfully', tasks);
  } catch (error) {
    return handleError(res, error);
  }
};

export const getTaskById = async (req, res) => {
  try {
    const task = await findAuthorizedTask(req.params.id, req.user._id, res);
    if (!task) return;

    return sendResponse(res, 200, 'Task fetched successfully', task);
  } catch (error) {
    return handleError(res, error);
  }
};

export const updateTask = async (req, res) => {
  try {
    const task = await findAuthorizedTask(req.params.id, req.user._id, res);
    if (!task) return;

    for (const field of ALLOWED_UPDATE_FIELDS) {
      if (req.body[field] !== undefined) {
        task[field] = req.body[field];
      }
    }

    await task.save();
    return sendResponse(res, 200, 'Task updated successfully', task);
  } catch (error) {
    return handleError(res, error);
  }
};

export const deleteTask = async (req, res) => {
  try {
    const task = await findAuthorizedTask(req.params.id, req.user._id, res);
    if (!task) return;

    await task.deleteOne();
    return sendResponse(res, 200, 'Task deleted successfully', task);
  } catch (error) {
    return handleError(res, error);
  }
};
