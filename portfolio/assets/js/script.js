/* 최성훈 포트폴리오 — 탭 이동 · 프로젝트 필터 */
(function () {
  "use strict";

  var navLinks = Array.prototype.slice.call(document.querySelectorAll("[data-nav-link]"));
  var pages = Array.prototype.slice.call(document.querySelectorAll("[data-page]"));
  var filters = Array.prototype.slice.call(document.querySelectorAll("[data-filter]"));
  var projects = Array.prototype.slice.call(document.querySelectorAll(".project"));

  var PAGE_TITLES = {
    about: "최성훈 | AI Creator · 1인 풀스택 개발자",
    resume: "이력 | 최성훈 포트폴리오",
    portfolio: "포트폴리오 | 최성훈",
    notes: "학습노트 | 최성훈",
    contact: "연락처 | 최성훈"
  };

  function showPage(name, updateHash) {
    if (!PAGE_TITLES[name]) name = "about";

    pages.forEach(function (page) {
      page.classList.toggle("active", page.dataset.page === name);
    });
    navLinks.forEach(function (link) {
      var on = link.dataset.target === name;
      link.classList.toggle("active", on);
      link.setAttribute("aria-current", on ? "page" : "false");
    });

    document.title = PAGE_TITLES[name];
    if (updateHash !== false) {
      history.replaceState(null, "", "#" + name);
    }
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  navLinks.forEach(function (link) {
    link.addEventListener("click", function () {
      showPage(link.dataset.target);
    });
  });

  /* 새로고침·뒤로가기가 해시를 따라가게 */
  window.addEventListener("hashchange", function () {
    showPage(location.hash.replace("#", ""), false);
  });

  /* 프로젝트 필터 */
  filters.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var key = btn.dataset.filter;
      filters.forEach(function (b) { b.classList.toggle("active", b === btn); });
      projects.forEach(function (item) {
        var show = key === "all" || item.dataset.category === key;
        if (show) {
          item.removeAttribute("hidden");
        } else {
          item.setAttribute("hidden", "");
        }
      });
    });
  });

  /* 첫 진입: 해시가 있으면 그 탭 */
  if (location.hash) {
    showPage(location.hash.replace("#", ""), false);
  }
})();
