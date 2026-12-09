const isTurkish = document.documentElement.lang === 'tr';

const venueInTurkish = {
  'Discrete Applied Mathematics · Accepted for publication': 'Discrete Applied Mathematics · Yayıma kabul edildi',
  'arXiv preprint': 'arXiv ön baskısı',
  'arXiv preprint · Revised in 2026': 'arXiv ön baskısı · 2026’da güncellendi',
  'Hacettepe Journal of Mathematics and Statistics · Online first': 'Hacettepe Journal of Mathematics and Statistics · Erken görünüm'
};

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function link(text, url, className) {
  const anchor = element('a', className, text);
  anchor.href = url;
  return anchor;
}

function normalizeSearch(text) {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replaceAll('ı', 'i');
}

function publicationRow(publication) {
  const item = element('li', 'publication-row');
  const details = element('div');
  const heading = element('h3', 'publication-title');
  heading.append(link(publication.title, publication.url));
  details.append(
    heading,
    element('p', 'publication-authors', publication.authors),
    element('p', 'publication-venue', isTurkish ? venueInTurkish[publication.venue] ?? publication.venue : publication.venue)
  );
  if (publication.project) {
    const projectName = publication.project === 'cover' ? 'COVER' : publication.project;
    details.append(link(`${isTurkish ? 'Proje' : 'Project'} ${projectName}`, `projects/${publication.project}.html`, 'publication-project'));
  }
  item.append(element('span', 'publication-year', String(publication.year)), details);
  return item;
}

function setupPublications(publications) {
  const list = document.querySelector('#publication-list');
  const status = document.querySelector('#publication-status');
  const empty = document.querySelector('#publication-empty');
  const search = document.querySelector('#publication-search');
  const collection = document.querySelector('#publication-collection');
  const more = document.querySelector('#publication-more');
  const topicButtons = document.querySelectorAll('[data-topic]');
  const params = new URLSearchParams(location.search);
  const topics = new Map([
    ['graph-theory', 'Graph theory'],
    ['network-optimization', 'Network optimization']
  ]);
  const pageSize = 8;
  let topic = topics.get(params.get('topic')) ?? 'all';
  let visibleCount = pageSize;

  search.value = params.get('q') ?? '';
  const startingCollection = params.get('collection');
  if (['lab', 'collaborators'].includes(startingCollection)) collection.value = startingCollection;

  const records = publications.map(publication => ({
    publication,
    searchText: normalizeSearch(`${publication.title} ${publication.authors} ${publication.venue} ${publication.year} ${publication.project ?? ''}`)
  }));

  function render() {
    const query = normalizeSearch(search.value).trim().split(/\s+/).filter(Boolean);
    const matches = records.filter(({ publication, searchText }) =>
      (topic === 'all' || publication.topic === topic) &&
      (collection.value === 'all' || collection.value === (publication.collection ?? 'lab')) &&
      query.every(term => searchText.includes(term))
    );
    const visible = matches.slice(0, visibleCount);
    const remaining = matches.length - visible.length;
    list.replaceChildren(...visible.map(({ publication }) => publicationRow(publication)));
    const noun = matches.length === 1 ? 'publication' : 'publications';
    if (isTurkish) {
      status.textContent = remaining ? `${matches.length} yayından ${visible.length} tanesi gösteriliyor` : `${matches.length} yayın`;
    } else {
      status.textContent = remaining ? `Showing ${visible.length} of ${matches.length} publications` : `${matches.length} ${noun}`;
    }
    empty.hidden = matches.length > 0;
    more.hidden = remaining === 0;
    const nextCount = Math.min(remaining, pageSize);
    more.textContent = isTurkish ? `${nextCount} yayın daha göster` : `Show ${nextCount} more`;
    for (const button of topicButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.topic === topic));
    }
  }

  function resetResults() {
    visibleCount = pageSize;
    const url = new URL(location.href);
    const topicParameter = [...topics].find(([, label]) => label === topic)?.[0];
    const filters = {
      q: search.value.trim(),
      topic: topicParameter,
      collection: collection.value === 'all' ? '' : collection.value
    };
    for (const [key, value] of Object.entries(filters)) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    if (url.href !== location.href) {
      history.replaceState(history.state, '', url);
      window.dispatchEvent(new Event('publication-filters-changed'));
    }
    render();
  }

  for (const button of topicButtons) {
    button.addEventListener('click', () => {
      topic = button.dataset.topic;
      resetResults();
    });
  }
  search.addEventListener('input', resetResults);
  collection.addEventListener('change', resetResults);
  more.addEventListener('click', () => {
    const firstNewIndex = visibleCount;
    visibleCount += pageSize;
    render();
    list.children[firstNewIndex]?.querySelector('.publication-title a').focus();
  });
  render();
  document.querySelector('#publication-tools').hidden = false;
  status.hidden = false;
}

const collaboratorLinks = {
  'yasemin-buyukcolak': [
    [isTurkish ? 'Projeler' : 'Projects', 'people/yasemin-buyukcolak.html#profile-projects'],
    [isTurkish ? 'Yayınlar' : 'Publications', 'people/yasemin-buyukcolak.html#profile-publications']
  ],
  'fatih-yetgin': [
    [isTurkish ? 'Hamilton yolları projesi' : 'Hamiltonian paths project', 'projects/124F435.html'],
    [isTurkish ? 'Yayınlar' : 'Publications', 'people/fatih-yetgin.html#profile-publications']
  ]
};

function personCard(person) {
  const card = element('article', 'person-card');
  if (person.id) card.id = person.id;
  const initials = person.name.replace(/^(?:(?:Asst\. )?Prof\. |Dr\. )+/, '').split(' ').map(word => word[0]).slice(0, 2).join('');
  const portrait = element('div', 'person-photo', initials);
  portrait.setAttribute('aria-hidden', 'true');
  if (person.photo) {
    const image = element('img');
    image.alt = '';
    image.loading = 'lazy';
    image.addEventListener('error', () => image.remove(), { once: true });
    image.src = person.photo;
    portrait.append(image);
  }
  const details = element('div');
  const heading = element('h3');
  const localized = isTurkish ? { ...person, ...person.tr } : person;
  const profileUrl = person.id ? `people/${person.id}.html` : person.url;
  if (profileUrl) heading.append(link(localized.name, profileUrl));
  else heading.textContent = localized.name;
  details.append(heading, element('p', 'person-role', localized.role), element('p', 'person-affiliation', localized.affiliation));
  card.append(portrait, details, element('p', 'person-focus', localized.focus));
  if (collaboratorLinks[person.id]) {
    const related = element('div', 'person-links');
    related.append(...collaboratorLinks[person.id].map(([label, url]) => link(label, url, 'text-link')));
    card.append(related);
  }
  return card;
}

function collaboratorRow(collaborator) {
  const row = element('li');
  const affiliation = isTurkish ? collaborator.affiliationTr ?? collaborator.affiliation : collaborator.affiliation;
  row.append(link(collaborator.name, collaborator.url), element('p', '', affiliation));
  return row;
}

if (window.granetPublications?.length) setupPublications(window.granetPublications);
if (window.granetPeople) {
  const { team, individualCollaborators, collaborators } = window.granetPeople;
  document.querySelector('#team-list').append(...team.map(personCard));
  document.querySelector('#individual-collaborator-list').append(...individualCollaborators.map(personCard));
  document.querySelector('#collaborator-list').append(...collaborators.map(collaboratorRow));
  const target = individualCollaborators.find(person => `#${person.id}` === location.hash);
  if (target) document.getElementById(target.id).scrollIntoView({ behavior: 'instant' });
}
