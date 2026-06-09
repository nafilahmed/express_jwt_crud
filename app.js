require('dotenv').config();

const express = require('express');
const cors = require('cors');
const session = require('express-session');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(session({
    secret: process.env.SESSION_SECRET || process.env.JWT_SECRET || 'taskgrid-session-secret',
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production'
    }
}));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/vendor/jquery', express.static(path.join(__dirname, 'node_modules/jquery/dist')));
app.use('/vendor/axios', express.static(path.join(__dirname, 'node_modules/axios/dist')));
app.use('/vendor/datatables-core', express.static(path.join(__dirname, 'node_modules/datatables.net')));
app.use('/vendor/datatables', express.static(path.join(__dirname, 'node_modules/datatables.net-dt')));

app.use('/', require('./routes/viewRoutes'));

app.use('/api/auth', require('./routes/authRoutes'));

app.use('/api/tasks', require('./routes/taskRoutes'));

// 404 Handler
app.use((req, res) => {
    const message = `Route ${req.originalUrl} not found`;

    if (req.path.startsWith('/api')) {
        return res.status(404).json({
            success: false,
            message
        });
    }

    res.status(404).render('dashboard', {
        title: 'Page not found',
        currentPath: req.path,
        user: null,
        error: message,
        tasks: [],
        stats: {
            total: 0,
            open: 0,
            done: 0
        }
    });
});

// Global Error Handler
app.use((err, req, res, next) => {
    console.error(err);

    const status = err.status || 500;
    const message = err.message || 'Internal Server Error';

    if (req.path.startsWith('/api')) {
        return res.status(status).json({
            success: false,
            message
        });
    }

    res.status(status).render('dashboard', {
        title: 'Server Error',
        currentPath: req.path,
        user: null,
        error: message,
        tasks: [],
        stats: {
            total: 0,
            open: 0,
            done: 0
        }
    });
});


app.listen(PORT, () => {
    console.log(
        `Server running on port ${PORT}`
    );
});
