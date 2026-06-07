const express = require('express');

const router = express.Router();

const guestLocals = (title, currentPath) => ({
    title,
    currentPath,
    user: null,
    error: null,
    values: {}
});

const appLocals = (title, currentPath) => ({
    title,
    currentPath,
    user: {},
    error: null
});

router.get('/', (req, res) => {
    res.redirect('/dashboard');
});

router.get('/login', (req, res) => {
    res.render('auth/login', guestLocals('Login', '/login'));
});

router.get('/register', (req, res) => {
    res.render('auth/register', guestLocals('Register', '/register'));
});

router.post('/logout', (req, res) => {
    res.redirect('/login');
});

router.get('/dashboard', (req, res) => {
    res.render('dashboard', {
        ...appLocals('Dashboard', '/dashboard'),
        tasks: [],
        stats: {
            total: 0,
            open: 0,
            done: 0
        }
    });
});

router.get('/tasks', (req, res) => {
    res.render('tasks/index', {
        ...appLocals('Tasks', '/tasks'),
        tasks: [],
        stats: {
            total: 0,
            open: 0,
            done: 0
        }
    });
});

router.get('/tasks/create', (req, res) => {
    res.render('tasks/create', {
        ...appLocals('Create Task', '/tasks/create'),
        values: {}
    });
});

router.get('/tasks/:id/edit', (req, res) => {
    res.render('tasks/edit', {
        ...appLocals('Edit Task', '/tasks'),
        taskId: req.params.id
    });
});

module.exports = router;
