const languageLink = document.querySelector('[data-language-link]');

if (languageLink) {
  const alternatePage = new URL(languageLink.href);

  function updateLanguageLink() {
    alternatePage.search = location.search;
    alternatePage.hash = location.hash;
    languageLink.href = alternatePage.href;
  }

  updateLanguageLink();
  window.addEventListener('hashchange', updateLanguageLink);
  window.addEventListener('publication-filters-changed', updateLanguageLink);
}
