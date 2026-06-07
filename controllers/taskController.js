const {
    createTask,
    getTasks,
    getTaskById,
    updateTask,
    deleteTask
} = require('../models/taskModel');

exports.create = async (req, res) => {

    const task =
        await createTask(
            req.body.title,
            req.body.description,
            req.user.id
        );

    res.status(201).json(task);
};

exports.getAll = async (req, res) => {

    const tasks =
        await getTasks(req.user.id);

    res.json(tasks);
};

exports.getOne = async (req, res) => {

    const task =
        await getTaskById(
            req.params.id,
            req.user.id
        );

    if (!task) {
        return res.status(404).json({
            message: 'Task not found'
        });
    }

    res.json(task);
};

exports.update = async (req, res) => {

    const task =
        await updateTask(
            req.params.id,
            req.body.title,
            req.body.description,
            req.body.completed,
            req.user.id
        );

    res.json(task);
};

exports.delete = async (req, res) => {

    await deleteTask(
        req.params.id,
        req.user.id
    );

    res.json({
        message: 'Deleted'
    });
};
