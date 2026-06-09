const express = require('express');

const router = express.Router();

const guestLocals = (title, currentPath) => ({
    title,
    currentPath,
    user: null,
    error: null,
    values: {}
});

const appLocals = (title, currentPath, req) => ({
    title,
    currentPath,
    user: req.session?.user || null,
    error: null
});

const requireSession = (req, res, next) => {
    if (!req.session?.user) {
        return res.redirect('/login');
    }

    next();
};

router.get('/', (req, res) => {
    res.redirect('/dashboard');
});

router.get('/login', (req, res) => {
    if (req.session?.user) {
        return res.redirect('/dashboard');
    }

    res.render('auth/login', guestLocals('Login', '/login'));
});

router.get('/register', (req, res) => {
    if (req.session?.user) {
        return res.redirect('/dashboard');
    }

    res.render('auth/register', guestLocals('Register', '/register'));
});

router.post('/logout', (req, res) => {
    req.session.destroy(() => {
        res.clearCookie('connect.sid');
        res.redirect('/login');
    });
});

router.get('/dashboard', requireSession, (req, res) => {
    res.render('dashboard', {
        ...appLocals('Dashboard', '/dashboard', req),
        tasks: [],
        stats: {
            total: 0,
            open: 0,
            done: 0
        }
    });
});

router.get('/tasks', requireSession, (req, res) => {
    res.render('tasks/index', {
        ...appLocals('Tasks', '/tasks', req),
        tasks: [],
        stats: {
            total: 0,
            open: 0,
            done: 0
        }
    });
});

router.get('/tasks/create', requireSession, (req, res) => {
    res.render('tasks/create', {
        ...appLocals('Create Task', '/tasks/create', req),
        values: {}
    });
});

router.get('/tasks/:id/edit', requireSession, (req, res) => {
    res.render('tasks/edit', {
        ...appLocals('Edit Task', '/tasks', req),
        taskId: req.params.id
    });
});

module.exports = router;
