(function (global) {
  if (!global) {
    return;
  }

  const toggleClass = (element, className, force) => {
    if (!element) {
      return;
    }
    if (typeof force === "boolean") {
      element.classList.toggle(className, force);
    } else {
      element.classList.toggle(className);
    }
  };

  const initSidebar = () => {
    const sidebar = document.getElementById("sidebar");
    const overlay = document.getElementById("overlay");
    const hamburger = document.querySelector(".hamburger");
    const closeButton = document.querySelector(".sidebar-close");

    const hideOnDesktop = () => {
      if (window.innerWidth >= 768) {
        toggleClass(sidebar, "sidebar-hidden", false);
        toggleClass(overlay, "hidden", true);
      } else {
        toggleClass(sidebar, "sidebar-hidden", true);
      }
    };

    const toggleSidebar = () => {
      if (!sidebar || window.innerWidth >= 768) {
        return;
      }
      const willShow = sidebar.classList.contains("sidebar-hidden");
      toggleClass(sidebar, "sidebar-hidden");
      toggleClass(overlay, "hidden", !willShow);
      if (overlay) {
        overlay.style.opacity = willShow ? "1" : "0";
      }
      if (!willShow) {
        setTimeout(() => overlay?.classList.add("hidden"), 300);
      }
    };

    hamburger?.addEventListener("click", toggleSidebar);
    closeButton?.addEventListener("click", toggleSidebar);
    overlay?.addEventListener("click", toggleSidebar);
    window.addEventListener("resize", hideOnDesktop);

    hideOnDesktop();
  };

  global.AdminLayout = {
    initSidebar,
  };
})(window);
