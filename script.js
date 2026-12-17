
document.addEventListener("DOMContentLoaded", () => {

    // ELEMENTS
    const pages = document.querySelectorAll(".page");
    const navLinks = document.querySelectorAll("[data-page]");
    const breadcrumb = document.getElementById("breadcrumbPage");
    const themeToggle = document.getElementById("themeToggle");
    const settingsTheme = document.getElementById("settingsTheme");
    const menuToggle = document.getElementById("menuToggle");
    const sidebar = document.getElementById("sidebar");

    const modal = document.getElementById("projectModal");
    const projectForm = document.getElementById("projectForm");
    const projectGrid = document.getElementById("projectGrid");
    const projectCount = document.getElementById("projectCount");
    const activityList = document.getElementById("activityList");

    let projects = JSON.parse(localStorage.getItem("twinbyteProjects") || "[]");

    // NAVIGATION
    function navigate(pageName) {
        const target = document.getElementById(pageName);

        if (!target) return;

        pages.forEach(page => page.classList.remove("active"));
        target.classList.add("active");

        document.querySelectorAll(".nav-link").forEach(link => {
            link.classList.toggle("active", link.dataset.page === pageName);
        });

        breadcrumb.textContent =
            pageName.charAt(0).toUpperCase() + pageName.slice(1);

        sidebar.classList.remove("open");

        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    navLinks.forEach(link => {
        link.addEventListener("click", () => {
            navigate(link.dataset.page);
        });
    });

    // THEME
    function setTheme(theme) {
        document.documentElement.dataset.theme = theme;

        localStorage.setItem("twinbyteTheme", theme);

        const icon = themeToggle.querySelector("i");

        icon.className = theme === "dark"
            ? "fa-solid fa-sun"
            : "fa-regular fa-moon";
    }

    const savedTheme = localStorage.getItem("twinbyteTheme") || "light";

    setTheme(savedTheme);

    function toggleTheme() {
        const current = document.documentElement.dataset.theme;
        setTheme(current === "light" ? "dark" : "light");
    }

    themeToggle.addEventListener("click", toggleTheme);
    settingsTheme.addEventListener("click", toggleTheme);

    // MOBILE MENU
    menuToggle.addEventListener("click", () => {
        sidebar.classList.toggle("open");
    });

    document.addEventListener("click", event => {
        if (
            window.innerWidth <= 760 &&
            sidebar.classList.contains("open") &&
            !sidebar.contains(event.target) &&
            !menuToggle.contains(event.target)
        ) {
            sidebar.classList.remove("open");
        }
    });

    // TOAST NOTIFICATIONS
    let toastTimeout;

    function showToast(message) {
        const toast = document.getElementById("toast");

        document.getElementById("toastMessage").textContent = message;

        toast.classList.add("show");

        clearTimeout(toastTimeout);

        toastTimeout = setTimeout(() => {
            toast.classList.remove("show");
        }, 2800);
    }

    // PROJECT MODAL
    function openModal() {
        modal.classList.add("show");
        document.getElementById("projectName").focus();
    }

    function closeModal() {
        modal.classList.remove("show");
        projectForm.reset();
    }

    document.getElementById("addProject").addEventListener("click", openModal);
    document.getElementById("emptyAddProject").addEventListener("click", openModal);
    document.getElementById("closeModal").addEventListener("click", closeModal);
    document.getElementById("cancelModal").addEventListener("click", closeModal);

    modal.addEventListener("click", event => {
        if (event.target === modal) closeModal();
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") closeModal();
    });

    // PROJECTS
    function saveProjects() {
        localStorage.setItem("twinbyteProjects", JSON.stringify(projects));
    }

    function renderProjects() {
        projectCount.textContent = projects.length;

        if (projects.length === 0) {
            projectGrid.innerHTML = `
                <div class="empty-project">
                    <div class="empty-icon">
                        <i class="fa-solid fa-folder-open"></i>
                    </div>
                    <h3>Your workspace is ready.</h3>
                    <p>Create your first project and start building something great.</p>
                    <button class="primary-button" id="emptyAddProject">
                        <i class="fa-solid fa-plus"></i> Create first project
                    </button>
                </div>
            `;

            document.getElementById("emptyAddProject")
                .addEventListener("click", openModal);

            return;
        }

        projectGrid.innerHTML = projects.map(project => `
            <article class="project-card">
                <div class="project-symbol">
                    <i class="fa-solid fa-folder-open"></i>
                </div>
                <h3>${escapeHTML(project.name)}</h3>
                <p>${escapeHTML(project.description || "No description provided.")}</p>
                <small>
                    <i class="fa-regular fa-calendar"></i>
                    Created ${escapeHTML(project.date)}
                </small>
            </article>
        `).join("");
    }

    function escapeHTML(value) {
        return String(value).replace(/[&<>"']/g, character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[character]);
    }

    function addActivity(message) {
        const empty = activityList.querySelector(".empty-activity");

        if (empty) {
            activityList.innerHTML = "";
        }

        const item = document.createElement("div");
        item.className = "activity-item";

        const icon = document.createElement("i");
        icon.className = "fa-solid fa-folder-plus";

        const content = document.createElement("div");

        const title = document.createElement("strong");
        title.textContent = message;

        const date = document.createElement("small");
        date.textContent = "Just now";

        content.append(title, date);
        item.append(icon, content);

        activityList.prepend(item);
    }

    projectForm.addEventListener("submit", event => {
        event.preventDefault();

        const name = document.getElementById("projectName").value.trim();
        const description = document.getElementById("projectDescription").value.trim();

        if (!name) return;

        const project = {
            id: Date.now(),
            name,
            description,
            date: new Date().toLocaleDateString()
        };

        projects.unshift(project);

        saveProjects();
        renderProjects();
        addActivity(`Created project: ${name}`);

        closeModal();

        showToast("Project created successfully!");

        navigate("projects");
    });

    // DEMO BUTTONS
    document.querySelectorAll(".demo-button").forEach(button => {
        button.addEventListener("click", () => {
            showToast("This feature is coming soon!");
        });
    });

    // INITIALIZATION
    renderProjects();

});
