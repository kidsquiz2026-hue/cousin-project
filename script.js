document.addEventListener("DOMContentLoaded", () => {
    const $ = (selector, root = document) => root.querySelector(selector);
    const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

    const pages = $$(".page");
    const navLinks = $$("[data-page]");
    const breadcrumb = $("#breadcrumbPage");
    const sidebar = $("#sidebar");
    const themeToggle = $("#themeToggle");
    const settingsTheme = $("#settingsTheme");
    const menuToggle = $("#menuToggle");

    const projectModal = $("#projectModal");
    const projectForm = $("#projectForm");
    const projectGrid = $("#projectGrid");
    const projectCount = $("#projectCount");
    const activityList = $("#activityList");

    const taskModal = $("#taskModal");
    const taskForm = $("#taskForm");
    const noteModal = $("#noteModal");
    const noteForm = $("#noteForm");
    const roomModal = $("#roomModal");

    const load = (key, fallback = []) => {
        try {
            const value = JSON.parse(localStorage.getItem(key));
            return Array.isArray(value) ? value : fallback;
        } catch {
            return fallback;
        }
    };
    const store = (key, value) => {
        try {
            localStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch {
            return false;
        }
    };

    let projects = load("twinbyteProjects");
    let tasks = load("twinbyteTasks");
    let notes = load("twinbyteNotes");
    let activities = load("twinbyteActivities");
    let activeTaskFilter = "all";
    let editingTaskId = null;
    let editingNoteId = null;
    let activeProjectId = null;
    let toastTimeout;

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
        })[char]);
    }

    function showToast(message) {
        $("#toastMessage").textContent = message;
        $("#toast").classList.add("show");
        clearTimeout(toastTimeout);
        toastTimeout = setTimeout(() => $("#toast").classList.remove("show"), 2600);
    }

    function addActivity(message, icon = "fa-circle-check") {
        activities.unshift({ id: Date.now() + Math.random(), message, icon, date: new Date().toLocaleString() });
        activities = activities.slice(0, 30);
        store("twinbyteActivities", activities);
        renderActivity();
    }

    function renderActivity() {
        if (!activities.length) {
            activityList.innerHTML = `<div class="empty-activity"><i class="fa-regular fa-clock"></i><strong>No activity yet</strong><span>Your activity will appear here.</span></div>`;
            return;
        }
        activityList.innerHTML = activities.slice(0, 6).map(item => `
            <div class="activity-item">
                <i class="fa-solid ${escapeHTML(item.icon || "fa-circle-check")}"></i>
                <div><strong>${escapeHTML(item.message)}</strong><small>${escapeHTML(item.date)}</small></div>
            </div>`).join("");
    }

    function navigate(pageName) {
        const target = document.getElementById(pageName);
        if (!target) return;
        pages.forEach(page => page.classList.toggle("active", page === target));
        $$(".nav-link").forEach(link => link.classList.toggle("active", link.dataset.page === pageName));
        breadcrumb.textContent = pageName === "tasks" ? "Team Tasks" : pageName === "notes" ? "Shared Notes" : pageName.charAt(0).toUpperCase() + pageName.slice(1);
        sidebar.classList.remove("open");
        window.scrollTo({ top: 0, behavior: "smooth" });
        if (pageName === "tasks") renderTasks();
        if (pageName === "notes") renderNotes();
    }

    navLinks.forEach(link => link.addEventListener("click", event => {
        event.preventDefault();
        navigate(link.dataset.page);
    }));

    function setTheme(theme) {
        document.documentElement.dataset.theme = theme;
        try { localStorage.setItem("twinbyteTheme", theme); } catch {}
        const icon = $("i", themeToggle);
        if (icon) icon.className = theme === "dark" ? "fa-solid fa-sun" : "fa-regular fa-moon";
    }
    let savedTheme = "light";
    try { savedTheme = localStorage.getItem("twinbyteTheme") || "light"; } catch {}
    setTheme(savedTheme);
    function toggleTheme() {
        setTheme(document.documentElement.dataset.theme === "light" ? "dark" : "light");
    }
    themeToggle.addEventListener("click", toggleTheme);
    settingsTheme.addEventListener("click", toggleTheme);

    menuToggle.addEventListener("click", () => sidebar.classList.toggle("open"));
    document.addEventListener("click", event => {
        if (window.innerWidth <= 760 && sidebar.classList.contains("open") &&
            !sidebar.contains(event.target) && !menuToggle.contains(event.target)) {
            sidebar.classList.remove("open");
        }
    });

    function openModal(modal) { modal.classList.add("show"); }
    function closeModal(modal, form) {
        modal.classList.remove("show");
        if (form) form.reset();
    }
    [projectModal, taskModal, noteModal, roomModal].forEach(modal => {
        modal.addEventListener("click", event => {
            if (event.target === modal) modal.classList.remove("show");
        });
    });
    document.addEventListener("keydown", event => {
        if (event.key === "Escape") [projectModal, taskModal, noteModal, roomModal].forEach(modal => modal.classList.remove("show"));
    });

    // DASHBOARD OVERVIEW
    function formatDashboardDate(dateString) {
        if (!dateString) return "No due date";
        const date = new Date(`${dateString}T00:00:00`);
        return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
    }

    function renderDashboard() {
        const projectCount = $("#dashboardProjectCount");
        const taskCount = $("#dashboardTaskCount");
        const completedCount = $("#dashboardCompletedCount");
        const noteCount = $("#dashboardNoteCount");
        if (projectCount) projectCount.textContent = projects.length;
        if (taskCount) taskCount.textContent = tasks.length;
        if (completedCount) completedCount.textContent = tasks.filter(task => task.status === "done").length;
        if (noteCount) noteCount.textContent = notes.length;

        const recentProjects = $("#dashboardRecentProjects");
        if (recentProjects) {
            recentProjects.innerHTML = projects.length ? [...projects]
                .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
                .slice(0, 4).map(project => `
                    <button class="dashboard-project-row" data-dashboard-project="${escapeHTML(project.id)}">
                        <span class="dashboard-row-icon"><i class="fa-solid fa-folder"></i></span>
                        <span class="dashboard-row-copy"><strong>${escapeHTML(project.name)}</strong><small>${escapeHTML(project.description || "Project workspace")}</small></span>
                        <i class="fa-solid fa-chevron-right dashboard-row-arrow"></i>
                    </button>`).join("")
                : `<div class="dashboard-empty"><i class="fa-regular fa-folder-open"></i><strong>No projects yet</strong><span>Create a project to see it here.</span></div>`;
        }

        const myTasks = $("#dashboardMyTasks");
        if (myTasks) {
            const openTasks = tasks.filter(task => task.status !== "done")
                .sort((a, b) => {
                    if (!a.dueDate) return 1;
                    if (!b.dueDate) return -1;
                    return a.dueDate.localeCompare(b.dueDate);
                }).slice(0, 5);
            myTasks.innerHTML = openTasks.length ? openTasks.map(task => `
                <div class="dashboard-task-row">
                    <span class="dashboard-status-dot ${task.status === "doing" ? "in-progress" : "to-do"}"></span>
                    <span class="dashboard-row-copy"><strong>${escapeHTML(task.title)}</strong><small>${task.status === "doing" ? "In progress" : "To do"} · ${escapeHTML(task.assignee || "Unassigned")}</small></span>
                    ${task.dueDate ? `<small class="dashboard-row-date">${formatDashboardDate(task.dueDate)}</small>` : ""}
                </div>`).join("")
                : `<div class="dashboard-empty"><i class="fa-solid fa-check-circle"></i><strong>You're all caught up</strong><span>There are no unfinished tasks.</span></div>`;
        }

        const deadlines = $("#dashboardDeadlines");
        if (deadlines) {
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const datedTasks = tasks.filter(task => task.dueDate && task.status !== "done")
                .sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, 5);
            deadlines.innerHTML = datedTasks.length ? datedTasks.map(task => {
                const due = new Date(`${task.dueDate}T00:00:00`);
                const overdue = due < today;
                const project = projects.find(item => String(item.id) === String(task.projectId));
                return `<div class="dashboard-deadline-row ${overdue ? "is-overdue" : ""}">
                    <span class="deadline-date"><strong>${due.toLocaleDateString(undefined, { day: "numeric" })}</strong><small>${due.toLocaleDateString(undefined, { month: "short" })}</small></span>
                    <span class="dashboard-row-copy"><strong>${escapeHTML(task.title)}</strong><small>${escapeHTML(project?.name || "General task")} · ${escapeHTML(task.assignee || "Unassigned")}</small></span>
                    <span class="deadline-label">${overdue ? "Overdue" : formatDashboardDate(task.dueDate)}</span>
                </div>`;
            }).join("") : `<div class="dashboard-empty"><i class="fa-regular fa-calendar-check"></i><strong>No upcoming deadlines</strong><span>Add due dates to your tasks to track them here.</span></div>`;
        }
    }

    // PROJECTS + PROJECT ROOMS
    function saveProjects() { return store("twinbyteProjects", projects); }
    function updateProjectSelects() {
        const options = `<option value="">No project</option>` + projects.map(p =>
            `<option value="${escapeHTML(p.id)}">${escapeHTML(p.name)}</option>`).join("");
        $("#taskProject").innerHTML = options;
        $("#noteProject").innerHTML = options;
    }
    function renderProjects() {
        if (projectCount) projectCount.textContent = projects.length;
        updateProjectSelects();
        if (!projects.length) {
            projectGrid.innerHTML = `<div class="empty-project"><div class="empty-icon"><i class="fa-solid fa-folder-open"></i></div><h3>Your workspace is ready.</h3><p>Create your first project and start building something great.</p><button class="primary-button" id="emptyAddProject"><i class="fa-solid fa-plus"></i> Create first project</button></div>`;
            $("#emptyAddProject").addEventListener("click", () => openModal(projectModal));
            return;
        }
        projectGrid.innerHTML = projects.map(project => `
            <article class="project-card" tabindex="0" role="button" data-open-project="${escapeHTML(project.id)}" aria-label="Open ${escapeHTML(project.name)} project room">
                <div class="project-symbol"><i class="fa-solid fa-folder-open"></i></div>
                <h3>${escapeHTML(project.name)}</h3>
                <p>${escapeHTML(project.description || "No description provided.")}</p>
                <small><i class="fa-regular fa-calendar"></i> Created ${escapeHTML(project.date || "")}</small>
                <small><i class="fa-solid fa-arrow-up-right-from-square"></i> Open project room</small>
            </article>`).join("");
    }
    $("#addProject").addEventListener("click", () => openModal(projectModal));
    $("#emptyAddProject").addEventListener("click", () => openModal(projectModal));
    $("#closeModal").addEventListener("click", () => closeModal(projectModal, projectForm));
    $("#cancelModal").addEventListener("click", () => closeModal(projectModal, projectForm));

    projectForm.addEventListener("submit", event => {
        event.preventDefault();
        const name = $("#projectName").value.trim();
        const description = $("#projectDescription").value.trim();
        if (!name) return;
        const project = { id: String(Date.now()), name, description, date: new Date().toLocaleDateString(), createdAt: Date.now() };
        projects.unshift(project);
        saveProjects();
        renderProjects();
        renderDashboard();
        addActivity(`Created project: ${name}`, "fa-folder-plus");
        closeModal(projectModal, projectForm);
        showToast("Project created successfully!");
        navigate("projects");
    });

    function openProjectRoom(projectId) {
        const project = projects.find(p => String(p.id) === String(projectId));
        if (!project) return;
        activeProjectId = String(project.id);
        const projectTasks = tasks.filter(t => String(t.projectId || "") === activeProjectId);
        const projectNotes = notes.filter(n => String(n.projectId || "") === activeProjectId);
        $("#roomTitle").textContent = project.name;
        $("#roomContent").innerHTML = `
            <p class="room-description">${escapeHTML(project.description || "This project room is ready for your team's ideas, tasks, and notes.")}</p>
            <div class="room-stats">
                <div class="room-stat"><span>Tasks</span><strong>${projectTasks.length}</strong></div>
                <div class="room-stat"><span>Completed</span><strong>${projectTasks.filter(t => t.status === "done").length}</strong></div>
                <div class="room-stat"><span>Notes</span><strong>${projectNotes.length}</strong></div>
            </div>
            <h3 class="room-section-title">Project tasks</h3>
            <div class="room-list">${projectTasks.length ? projectTasks.slice(0,5).map(t => `<div class="room-list-item"><span>${escapeHTML(t.title)}</span><span>${t.status === "done" ? "Completed" : t.status === "doing" ? "In progress" : "To do"}</span></div>`).join("") : `<div class="task-empty">No tasks linked to this project yet.</div>`}</div>
            <h3 class="room-section-title">Project notes</h3>
            <div class="room-list">${projectNotes.length ? projectNotes.slice(0,4).map(n => `<div class="room-list-item"><span>${escapeHTML(n.title)}</span><span>Note</span></div>`).join("") : `<div class="task-empty">No notes linked to this project yet.</div>`}</div>
            <h3 class="room-section-title">Project files</h3>
            <div class="room-list" id="roomFilesList">${(project.files || []).length ? project.files.map((file,index) => `<div class="room-list-item"><a class="room-file-link" href="${file.dataUrl}" download="${escapeHTML(file.name)}"><i class="fa-regular fa-file"></i> ${escapeHTML(file.name)}</a><span>${Math.max(1, Math.round(file.size / 1024))} KB</span></div>`).join("") : `<div class="task-empty">No files attached yet. Small files can be stored in this browser.</div>`}</div>
            <div class="room-actions">
                <button class="primary-button" id="roomAddTask"><i class="fa-solid fa-plus"></i> Add project task</button>
                <button class="outline-button" id="roomAddNote"><i class="fa-solid fa-note-sticky"></i> Add project note</button>
                <button class="outline-button" id="roomUploadFile"><i class="fa-solid fa-paperclip"></i> Attach file</button>
                <input type="file" id="roomFileInput" hidden>
            </div>`;
        openModal(roomModal);
        $("#roomAddTask").addEventListener("click", () => {
            roomModal.classList.remove("show");
            openTaskModal(null, activeProjectId);
        });
        $("#roomAddNote").addEventListener("click", () => {
            roomModal.classList.remove("show");
            openNoteModal(null, activeProjectId);
        });
        $("#roomUploadFile").addEventListener("click", () => $("#roomFileInput").click());
        $("#roomFileInput").addEventListener("change", event => {
            const file = event.target.files[0];
            if (!file) return;
            if (file.size > 350 * 1024) {
                showToast("Please choose a file smaller than 350 KB for this browser-only demo.");
                event.target.value = "";
                return;
            }
            const reader = new FileReader();
            reader.onload = () => {
                const currentProject = projects.find(p => String(p.id) === activeProjectId);
                if (!currentProject) return;
                currentProject.files = currentProject.files || [];
                currentProject.files.push({ name: file.name, type: file.type, size: file.size, dataUrl: reader.result });
                if (!saveProjects()) {
                    currentProject.files.pop();
                    showToast("Browser storage is full. Remove a file or choose a smaller one.");
                    return;
                }
                addActivity(`Attached ${file.name} to ${currentProject.name}`, "fa-paperclip");
                showToast("File attached to project!");
                openProjectRoom(activeProjectId);
            };
            reader.onerror = () => showToast("The file could not be read.");
            reader.readAsDataURL(file);
        });
    }

    projectGrid.addEventListener("click", event => {
        const card = event.target.closest("[data-open-project]");
        if (card) openProjectRoom(card.dataset.openProject);
    });
    projectGrid.addEventListener("keydown", event => {
        if ((event.key === "Enter" || event.key === " ") && event.target.matches("[data-open-project]")) {
            event.preventDefault();
            openProjectRoom(event.target.dataset.openProject);
        }
    });
    const dashboardRecentProjects = $("#dashboardRecentProjects");
    if (dashboardRecentProjects) {
        dashboardRecentProjects.addEventListener("click", event => {
            const row = event.target.closest("[data-dashboard-project]");
            if (row) openProjectRoom(row.dataset.dashboardProject);
        });
    }
    $("#closeRoomModal").addEventListener("click", () => roomModal.classList.remove("show"));

    // TEAM TASK BOARD
    function saveTasks() { store("twinbyteTasks", tasks); }
    function openTaskModal(task = null, presetProjectId = "") {
        editingTaskId = task ? task.id : null;
        $("#taskModalTitle").textContent = task ? "Edit task" : "Create a task";
        $("#taskTitle").value = task?.title || "";
        $("#taskDescription").value = task?.description || "";
        $("#taskAssignee").value = task?.assignee || "You";
        $("#taskStatus").value = task?.status || "todo";
        $("#taskDueDate").value = task?.dueDate || "";
        updateProjectSelects();
        $("#taskProject").value = task?.projectId || presetProjectId || "";
        openModal(taskModal);
        $("#taskTitle").focus();
    }
    $("#addTask").addEventListener("click", () => openTaskModal());
    $("#closeTaskModal").addEventListener("click", () => closeModal(taskModal, taskForm));
    $("#cancelTaskModal").addEventListener("click", () => closeModal(taskModal, taskForm));

    taskForm.addEventListener("submit", event => {
        event.preventDefault();
        const title = $("#taskTitle").value.trim();
        if (!title) return;
        const data = {
            title,
            description: $("#taskDescription").value.trim(),
            assignee: $("#taskAssignee").value,
            status: $("#taskStatus").value,
            dueDate: $("#taskDueDate").value,
            projectId: $("#taskProject").value,
            updatedAt: Date.now()
        };
        if (editingTaskId) {
            tasks = tasks.map(task => task.id === editingTaskId ? { ...task, ...data } : task);
            addActivity(`Updated task: ${title}`, "fa-pen");
        } else {
            tasks.unshift({ id: String(Date.now()), ...data, createdAt: Date.now() });
            addActivity(`Created task: ${title}`, "fa-list-check");
        }
        saveTasks();
        renderTasks();
        renderDashboard();
        closeModal(taskModal, taskForm);
        showToast(editingTaskId ? "Task updated!" : "Task created!");
        editingTaskId = null;
    });

    function renderTaskSummary() {
        const completed = tasks.filter(t => t.status === "done").length;
        const doing = tasks.filter(t => t.status === "doing").length;
        const remaining = tasks.length - completed;
        $("#taskSummary").innerHTML = `
            <div class="task-summary-card"><span>Total tasks</span><strong>${tasks.length}</strong></div>
            <div class="task-summary-card"><span>In progress</span><strong>${doing}</strong></div>
            <div class="task-summary-card"><span>Completed</span><strong>${completed}</strong></div>`;
    }

    function renderTasks() {
        renderTaskSummary();
        const columns = [
            { id: "todo", title: "To do" },
            { id: "doing", title: "In progress" },
            { id: "done", title: "Completed" }
        ];
        const visibleTasks = tasks.filter(task => activeTaskFilter === "all" || task.status === activeTaskFilter);
        $("#taskBoard").innerHTML = columns.map(column => {
            const columnTasks = visibleTasks.filter(task => task.status === column.id);
            return `<section class="task-column">
                <div class="task-column-heading"><strong>${column.title}</strong><span>${columnTasks.length}</span></div>
                <div class="task-column-list">${columnTasks.length ? columnTasks.map(task => {
                    const project = projects.find(p => String(p.id) === String(task.projectId));
                    const overdue = task.dueDate && task.status !== "done" && task.dueDate < new Date().toISOString().slice(0,10);
                    return `<article class="task-card" data-task-id="${escapeHTML(task.id)}">
                        <h3>${escapeHTML(task.title)}</h3>
                        ${task.description ? `<p>${escapeHTML(task.description)}</p>` : ""}
                        <div class="task-meta">
                            <span class="task-chip"><i class="fa-regular fa-user"></i>${escapeHTML(task.assignee)}</span>
                            ${task.dueDate ? `<span class="task-chip ${overdue ? "overdue" : ""}"><i class="fa-regular fa-calendar"></i>${escapeHTML(task.dueDate)}</span>` : ""}
                            ${project ? `<span class="task-chip"><i class="fa-regular fa-folder"></i>${escapeHTML(project.name)}</span>` : ""}
                        </div>
                        <div class="task-actions">
                            <select aria-label="Change task status" data-task-status="${escapeHTML(task.id)}">
                                <option value="todo" ${task.status === "todo" ? "selected" : ""}>To do</option>
                                <option value="doing" ${task.status === "doing" ? "selected" : ""}>In progress</option>
                                <option value="done" ${task.status === "done" ? "selected" : ""}>Completed</option>
                            </select>
                            <div><button class="text-action" data-edit-task="${escapeHTML(task.id)}">Edit</button><button class="text-action danger" data-delete-task="${escapeHTML(task.id)}">Delete</button></div>
                        </div>
                    </article>`;
                }).join("") : `<div class="task-empty">Nothing here yet.</div>`}</div>
            </section>`;
        }).join("");
    }

    $("#taskFilters").addEventListener("click", event => {
        const button = event.target.closest("[data-filter]");
        if (!button) return;
        activeTaskFilter = button.dataset.filter;
        $$(".filter-button").forEach(item => item.classList.toggle("active", item === button));
        renderTasks();
    });

    $("#taskBoard").addEventListener("click", event => {
        const edit = event.target.closest("[data-edit-task]");
        const remove = event.target.closest("[data-delete-task]");
        if (edit) {
            const task = tasks.find(t => t.id === edit.dataset.editTask);
            if (task) openTaskModal(task);
        }
        if (remove) {
            const task = tasks.find(t => t.id === remove.dataset.deleteTask);
            if (!task || !confirm(`Delete "${task.title}"?`)) return;
            tasks = tasks.filter(t => t.id !== task.id);
            saveTasks();
            renderTasks();
            renderDashboard();
            addActivity(`Deleted task: ${task.title}`, "fa-trash");
            showToast("Task deleted.");
        }
    });
    $("#taskBoard").addEventListener("change", event => {
        const select = event.target.closest("[data-task-status]");
        if (!select) return;
        const task = tasks.find(t => t.id === select.dataset.taskStatus);
        if (!task) return;
        task.status = select.value;
        task.updatedAt = Date.now();
        saveTasks();
        renderTasks();
        renderDashboard();
        addActivity(`Moved task "${task.title}" to ${select.options[select.selectedIndex].text}`, "fa-list-check");
    });

    // SHARED NOTES
    function saveNotes() { store("twinbyteNotes", notes); }
    function openNoteModal(note = null, presetProjectId = "") {
        editingNoteId = note ? note.id : null;
        $("#noteModalTitle").textContent = note ? "Edit note" : "Create a note";
        $("#noteTitle").value = note?.title || "";
        $("#noteBody").value = note?.body || "";
        $("#noteColor").value = note?.color || "blue";
        updateProjectSelects();
        $("#noteProject").value = note?.projectId || presetProjectId || "";
        openModal(noteModal);
        $("#noteTitle").focus();
    }
    $("#addNote").addEventListener("click", () => openNoteModal());
    $("#closeNoteModal").addEventListener("click", () => closeModal(noteModal, noteForm));
    $("#cancelNoteModal").addEventListener("click", () => closeModal(noteModal, noteForm));

    noteForm.addEventListener("submit", event => {
        event.preventDefault();
        const title = $("#noteTitle").value.trim();
        const body = $("#noteBody").value.trim();
        if (!title || !body) return;
        const data = { title, body, color: $("#noteColor").value, projectId: $("#noteProject").value, updatedAt: Date.now() };
        if (editingNoteId) {
            notes = notes.map(note => note.id === editingNoteId ? { ...note, ...data } : note);
            addActivity(`Updated note: ${title}`, "fa-note-sticky");
        } else {
            notes.unshift({ id: String(Date.now()), ...data, createdAt: Date.now() });
            addActivity(`Created note: ${title}`, "fa-note-sticky");
        }
        saveNotes();
        renderNotes();
        renderDashboard();
        closeModal(noteModal, noteForm);
        showToast(editingNoteId ? "Note updated!" : "Note saved!");
        editingNoteId = null;
    });

    function renderNotes() {
        const query = $("#noteSearch").value.trim().toLowerCase();
        const filtered = notes.filter(note => `${note.title} ${note.body}`.toLowerCase().includes(query));
        $("#noteCount").textContent = `${filtered.length} ${filtered.length === 1 ? "note" : "notes"}`;
        if (!filtered.length) {
            $("#notesGrid").innerHTML = `<div class="empty-state"><i class="fa-regular fa-note-sticky"></i><strong>${query ? "No matching notes" : "Your notes space is empty"}</strong><span>${query ? "Try another search term." : "Save your first idea, plan, or reminder."}</span></div>`;
            return;
        }
        $("#notesGrid").innerHTML = filtered.map(note => {
            const project = projects.find(p => String(p.id) === String(note.projectId));
            return `<article class="note-card ${escapeHTML(note.color || "blue")}">
                <h3>${escapeHTML(note.title)}</h3>
                <p>${escapeHTML(note.body)}</p>
                <div class="note-card-footer"><span>${project ? escapeHTML(project.name) : "General note"}</span>
                    <div class="note-card-actions"><button data-edit-note="${escapeHTML(note.id)}">Edit</button><button data-delete-note="${escapeHTML(note.id)}">Delete</button></div>
                </div>
            </article>`;
        }).join("");
    }
    $("#noteSearch").addEventListener("input", renderNotes);
    $("#notesGrid").addEventListener("click", event => {
        const edit = event.target.closest("[data-edit-note]");
        const remove = event.target.closest("[data-delete-note]");
        if (edit) {
            const note = notes.find(n => n.id === edit.dataset.editNote);
            if (note) openNoteModal(note);
        }
        if (remove) {
            const note = notes.find(n => n.id === remove.dataset.deleteNote);
            if (!note || !confirm(`Delete "${note.title}"?`)) return;
            notes = notes.filter(n => n.id !== note.id);
            saveNotes();
            renderNotes();
            renderDashboard();
            addActivity(`Deleted note: ${note.title}`, "fa-trash");
            showToast("Note deleted.");
        }
    });

    // Existing demo feature buttons remain as placeholders.
    $$(".demo-button").forEach(button => button.addEventListener("click", () => showToast("This feature is coming soon!")));

    // INITIAL PAGE RENDER
    renderProjects();
    renderTasks();
    renderNotes();
    renderDashboard();
    renderActivity();
});