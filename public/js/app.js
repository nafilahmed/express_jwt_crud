const TOKEN_KEY = 'taskgrid_token';
const token = localStorage.getItem(TOKEN_KEY);
const protectedPaths = ['/dashboard', '/tasks'];
const isProtectedPage = protectedPaths.some((path) => window.location.pathname.startsWith(path));

if (window.axios && token) {
    axios.defaults.headers.common.Authorization = `Bearer ${token}`;
}

const escapeHtml = (value = '') => String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');

const showMessage = (element, text, type = 'error') => {
    if (!element) {
        return;
    }

    element.textContent = text;
    element.className = `message ${type}`;
};

const requireToken = () => {
    if (isProtectedPage && !token) {
        window.location.href = '/login';
    }
};

const handleApiError = (error, fallback = 'Request failed') => {
    if (error.response?.status === 401) {
        localStorage.removeItem(TOKEN_KEY);
        window.location.href = '/login';
        return 'Please login again.';
    }

    return error.response?.data?.message || error.response?.data?.error || error.message || fallback;
};

const statsFromTasks = (tasks) => {
    const done = tasks.filter((task) => task.completed).length;

    return {
        total: tasks.length,
        done,
        open: tasks.length - done
    };
};

const updateStats = (tasks) => {
    const stats = statsFromTasks(tasks);
    const totalTasks = document.querySelector('#totalTasks');
    const openTasks = document.querySelector('#openTasks');
    const doneTasks = document.querySelector('#doneTasks');

    if (totalTasks) totalTasks.textContent = stats.total;
    if (openTasks) openTasks.textContent = stats.open;
    if (doneTasks) doneTasks.textContent = stats.done;
};

const loadTasks = async () => {
    const response = await axios.get('/api/tasks');

    return response.data;
};

const initAuthForms = () => {
    const loginForm = document.querySelector('#loginForm');
    const registerForm = document.querySelector('#registerForm');
    const authMessage = document.querySelector('#authMessage');

    if ((loginForm || registerForm) && token) {
        window.location.href = '/dashboard';
        return;
    }

    loginForm?.addEventListener('submit', async (event) => {
        event.preventDefault();

        try {
            const payload = Object.fromEntries(new FormData(loginForm));
            const response = await axios.post('/api/auth/login', payload);

            localStorage.setItem(TOKEN_KEY, response.data.token);
            window.location.href = '/dashboard';
        } catch (error) {
            showMessage(authMessage, handleApiError(error, 'Invalid credentials'));
        }
    });

    registerForm?.addEventListener('submit', async (event) => {
        event.preventDefault();

        try {
            const payload = Object.fromEntries(new FormData(registerForm));

            await axios.post('/api/auth/register', payload);
            showMessage(authMessage, 'Account created. Please login.', 'success');
            registerForm.reset();

            setTimeout(() => {
                window.location.href = '/login';
            }, 700);
        } catch (error) {
            showMessage(authMessage, handleApiError(error, 'Registration failed'));
        }
    });
};

const initLogout = () => {
    const logoutForm = document.querySelector('#logoutForm');

    logoutForm?.addEventListener('submit', (event) => {
        event.preventDefault();
        localStorage.removeItem(TOKEN_KEY);
        window.location.href = '/login';
    });
};

const initDashboard = async () => {
    const recentTasks = document.querySelector('#recentTasks');
    const emptyState = document.querySelector('#dashboardEmpty');

    if (!recentTasks) {
        return;
    }

    try {
        const tasks = await loadTasks();

        updateStats(tasks);
        recentTasks.innerHTML = '';
        emptyState?.classList.toggle('hidden', tasks.length > 0);

        tasks.slice(0, 5).forEach((task) => {
            recentTasks.insertAdjacentHTML('beforeend', `
                <article class="compact-item">
                    <div>
                        <h3>${escapeHtml(task.title)}</h3>
                        <p>${escapeHtml(task.description || 'No description')}</p>
                    </div>
                    <span class="status-pill ${task.completed ? 'done' : 'open'}">
                        ${task.completed ? 'Completed' : 'Open'}
                    </span>
                </article>
            `);
        });
    } catch (error) {
        handleApiError(error, 'Could not load dashboard');
    }
};

const taskActions = (task) => `
    <div class="row-actions">
        <button class="small-btn" type="button" data-action="toggle" data-id="${task.id}">
            ${task.completed ? 'Reopen' : 'Done'}
        </button>
        <a class="small-btn" href="/tasks/${task.id}/edit">Edit</a>
        <button class="small-btn danger" type="button" data-action="delete" data-id="${task.id}">
            Delete
        </button>
    </div>
`;

const initTaskTable = async () => {
    const taskTable = document.querySelector('#taskTable');

    if (!taskTable || !window.DataTable) {
        return;
    }

    const statusFilter = document.querySelector('#statusFilter');
    const dataTable = new DataTable(taskTable, {
        data: [],
        columns: [
            {
                title: 'Task',
                data: 'title',
                render: (data) => `<strong>${escapeHtml(data)}</strong>`
            },
            {
                title: 'Description',
                data: 'description',
                defaultContent: 'No description',
                render: (data) => escapeHtml(data || 'No description')
            },
            {
                title: 'Status',
                data: 'completed',
                render: (completed, type) => {
                    const status = completed ? 'Completed' : 'Open';

                    if (type === 'filter' || type === 'sort') {
                        return status;
                    }

                    return `
                        <span class="status-pill ${completed ? 'done' : 'open'}">
                            ${status}
                        </span>
                    `;
                }
            },
            {
                title: 'Actions',
                data: null,
                orderable: false,
                searchable: false,
                render: (data, type, row) => taskActions(row)
            }
        ],
        pageLength: 10,
        lengthMenu: [
            [5, 10, 25, -1],
            [5, 10, 25, 'All']
        ],
        order: [[0, 'asc']],
        language: {
            search: 'Search tasks:',
            lengthMenu: 'Show _MENU_ tasks',
            info: 'Showing _START_ to _END_ of _TOTAL_ tasks',
            infoEmpty: 'Showing 0 tasks',
            zeroRecords: 'No matching tasks found'
        },
        createdRow: (row) => {
            row.querySelectorAll('td').forEach((cell, index) => {
                cell.dataset.label = ['Task', 'Description', 'Status', 'Actions'][index];
            });
        }
    });

    const refreshTable = async () => {
        const tasks = await loadTasks();

        updateStats(tasks);
        dataTable.clear();
        dataTable.rows.add(tasks);
        dataTable.draw();
    };

    statusFilter?.addEventListener('change', () => {
        const status = statusFilter.value;
        const searchValue = status === 'all' ? '' : `^${status === 'done' ? 'Completed' : 'Open'}$`;

        dataTable
            .column(2)
            .search(searchValue, true, false)
            .draw();
    });

    taskTable.addEventListener('click', async (event) => {
        const button = event.target.closest('button[data-action]');

        if (!button) {
            return;
        }

        const row = dataTable.row(button.closest('tr'));
        const task = row.data();

        try {
            if (button.dataset.action === 'delete') {
                if (!confirm(`Delete "${task.title}"?`)) {
                    return;
                }

                await axios.delete(`/api/tasks/${button.dataset.id}`);
            }

            if (button.dataset.action === 'toggle') {
                await axios.put(`/api/tasks/${button.dataset.id}`, {
                    title: task.title,
                    description: task.description || '',
                    completed: !task.completed
                });
            }

            await refreshTable();
        } catch (error) {
            alert(handleApiError(error, 'Could not update task'));
        }
    });

    try {
        await refreshTable();
    } catch (error) {
        handleApiError(error, 'Could not load tasks');
    }
};

const initCreateTask = () => {
    const form = document.querySelector('#createTaskForm');
    const message = document.querySelector('#taskFormMessage');

    form?.addEventListener('submit', async (event) => {
        event.preventDefault();

        try {
            const payload = Object.fromEntries(new FormData(form));

            await axios.post('/api/tasks', payload);
            window.location.href = '/tasks';
        } catch (error) {
            showMessage(message, handleApiError(error, 'Could not create task'));
        }
    });
};

const initEditTask = async () => {
    const form = document.querySelector('#editTaskForm');
    const message = document.querySelector('#taskFormMessage');

    if (!form) {
        return;
    }

    const taskId = form.dataset.taskId;

    try {
        const response = await axios.get(`/api/tasks/${taskId}`);
        const task = response.data;

        form.elements.title.value = task.title;
        form.elements.description.value = task.description || '';
        form.elements.completed.checked = Boolean(task.completed);
    } catch (error) {
        showMessage(message, handleApiError(error, 'Could not load task'));
    }

    form.addEventListener('submit', async (event) => {
        event.preventDefault();

        try {
            await axios.put(`/api/tasks/${taskId}`, {
                title: form.elements.title.value,
                description: form.elements.description.value,
                completed: form.elements.completed.checked
            });

            window.location.href = '/tasks';
        } catch (error) {
            showMessage(message, handleApiError(error, 'Could not update task'));
        }
    });
};

requireToken();
initAuthForms();
initLogout();
initDashboard();
initTaskTable();
initCreateTask();
initEditTask();
