export function initializeNavigation({ renderers, isMonitoring }) {
  const buttons = Array.from(document.querySelectorAll(".nav-link"));
  const title = document.getElementById("page-title");
  const main = document.querySelector(".main-content");
  let workspace = document.getElementById("module-message");

  if (!workspace) {
    workspace = document.createElement("section");
    workspace.id = "module-message";
    workspace.className = "module-workspace";
    main.appendChild(workspace);
  }
  workspace.className = "module-workspace";

  const dashboardSections = Array.from(main.querySelectorAll(
    ":scope > .welcome:not(#module-message), :scope > .stats-grid, :scope > .panel, :scope > .bottom-grid"
  ));

  function show(page) {
    title.textContent = page;
    workspace.dataset.page = page;
    buttons.forEach(button => button.classList.toggle("active", button.dataset.page === page));
    dashboardSections.forEach(section => {
      section.style.display = page === "Dashboard" ? "" : "none";
    });
    workspace.style.display = page === "Dashboard" ? "none" : "block";

    if (page === "Dashboard") return;
    const render = renderers[page];
    if (render) render(workspace, isMonitoring());
    else workspace.innerHTML = `<h2>${page}</h2><p>This module is not available yet.</p>`;
  }

  buttons.forEach(button => {
    button.addEventListener("click", () => show(button.dataset.page));
  });

  return { show };
}