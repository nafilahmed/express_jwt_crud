const pool = require('../config/db');

const createTask = async (title, description, userId) => {
    const result = await pool.query(
        `INSERT INTO tasks(title,description,user_id)
         VALUES($1,$2,$3)
         RETURNING *`,
        [title, description, userId]
    );

    return result.rows[0];
};

const getTasks = async (userId) => {
    const result = await pool.query(
        `SELECT * FROM tasks
         WHERE user_id=$1
         ORDER BY id DESC`,
        [userId]
    );

    return result.rows;
};

const getTaskById = async (id, userId) => {
    const result = await pool.query(
        `SELECT * FROM tasks
         WHERE id=$1
         AND user_id=$2`,
        [id, userId]
    );

    return result.rows[0];
};

const updateTask = async (
    id,
    title,
    description,
    completed,
    userId
) => {
    const result = await pool.query(
        `UPDATE tasks
         SET title=$1,
             description=$2,
             completed=$3
         WHERE id=$4
         AND user_id=$5
         RETURNING *`,
        [title, description, completed, id, userId]
    );

    return result.rows[0];
};

const deleteTask = async (id, userId) => {
    const result = await pool.query(
        `DELETE FROM tasks
         WHERE id=$1
         AND user_id=$2
         RETURNING *`,
        [id, userId]
    );

    return result.rows[0];
};

module.exports = {
    createTask,
    getTasks,
    getTaskById,
    updateTask,
    deleteTask
};
