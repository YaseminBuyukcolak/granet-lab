import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { buildPublications } from './build-publications.mjs';

const dist = new URL('./dist/', import.meta.url);
const source = new URL('./', import.meta.url);
const languages = ['en', 'tr'];
const mainPages = ['index', 'research', 'projects', 'publications', 'people'];
const directorId = 'didem-gozupek';
const directorProfile = `people/${directorId}.html`;

const labels = {
  en: {
    siteTitle: 'GRANET Lab', home: 'GRANET Lab home', brandLab: 'Lab', mainNav: 'Main navigation', skip: 'Skip to content',
    language: 'Site language', contact: 'Contact', contactTitle: 'Contact GRANET',
    contactBlurb: 'I’m Prof. Dr. Didem Gözüpek, the director of GRANET. You can email me about research collaboration or graduate study.',
    email: 'Email the lab', department: 'Department of Computer Engineering', university: 'Gebze Technical University',
    research: 'Research', projects: 'Projects', publications: 'Publications', people: 'People',
    announcements: 'Announcements', navAnnouncements: 'News',
    projectNavigation: 'Project navigation', allProjects: 'All projects', onPage: 'On this page',
    projectTeam: 'Project team', projectOutputs: 'Publications and presentations', projectInformation: 'Project information',
    projectNumber: 'Project number', noNumber: 'Not stated in the public record', funding: 'Funding program',
    period: 'Project period', overview: 'Overview', findings: 'Research findings', relatedResearch: 'Related research',
    noOutputs: 'No publications or presentations are listed in the available project records.',
    groups: { active: 'Active lab projects', 'collaborator-led': 'Collaborator-led projects', completed: 'Completed lab projects' },
    profileNavigation: 'Profile navigation', researchCollaborators: 'Research collaborators',
    researchAreas: 'Research areas', director: 'Lab director', websitePending: 'Personal website · link forthcoming'
  },
  tr: {
    siteTitle: 'GRANET Laboratuvarı', home: 'GRANET ana sayfası', brandLab: 'Lab', mainNav: 'Ana menü', skip: 'İçeriğe geç',
    language: 'Site dili', contact: 'İletişim', contactTitle: 'GRANET ile iletişim',
    contactBlurb: 'Ben Prof. Dr. Didem Gözüpek, GRANET’in yürütücüsüyüm. Araştırma iş birlikleri veya lisansüstü çalışmalar için bana e-posta gönderebilirsiniz.',
    email: 'E-posta gönder', department: 'Bilgisayar Mühendisliği Bölümü', university: 'Gebze Teknik Üniversitesi',
    research: 'Araştırma', projects: 'Projeler', publications: 'Yayınlar', people: 'Ekip',
    announcements: 'Duyurular', navAnnouncements: 'Duyurular',
    projectNavigation: 'Proje menüsü', allProjects: 'Tüm projeler', onPage: 'Bu sayfada',
    projectTeam: 'Proje ekibi', projectOutputs: 'Yayınlar ve bildiriler', projectInformation: 'Proje bilgileri',
    projectNumber: 'Proje numarası', noNumber: 'Kamuya açık kayıtta belirtilmemiş', funding: 'Destek programı',
    period: 'Proje dönemi', overview: 'Proje özeti', findings: 'Araştırma sonuçları', relatedResearch: 'Bağlantılı araştırma',
    noOutputs: 'Erişilebilir proje kayıtlarında yayın veya bildiri bilgisi yer almıyor.',
    groups: { active: 'Süren laboratuvar projeleri', 'collaborator-led': 'İş birliği yaptığımız araştırmacıların projeleri', completed: 'Tamamlanan laboratuvar projeleri' },
    profileNavigation: 'Profil menüsü', researchCollaborators: 'İş birliği yaptığımız araştırmacılar',
    researchAreas: 'Araştırma alanları', director: 'Laboratuvar yürütücüsü', websitePending: 'Kişisel web sitesi · bağlantı eklenecek'
  }
};

const titleAndDescription = {
  en: {
    index: ['Graph Theory & Network Optimization', 'The Graph Theory and Network Optimization Research Lab at Gebze Technical University, led by Prof. Dr. Didem Gözüpek.'],
    research: ['Research', 'Research in structural graph theory, graph algorithms and network optimization at GRANET Lab.'],
    projects: ['Projects', 'Funded projects at GRANET Lab and research led by its collaborators, with funding information and research outputs.'],
    publications: ['Publications', 'Publications by Didem Gözüpek, GRANET researchers, and collaborators, and research outputs from GRANET projects.'],
    people: ['People', 'Meet director Prof. Dr. Didem Gözüpek, the lab team and GRANET research collaborators.']
  },
  tr: {
    index: ['Çizge Kuramı ve Ağ Optimizasyonu', 'Gebze Teknik Üniversitesi bünyesinde Prof. Dr. Didem Gözüpek’in yürüttüğü Çizge Kuramı ve Ağ Optimizasyonu Araştırma Laboratuvarı.'],
    research: ['Araştırma', 'GRANET Laboratuvarı’nda yapısal çizge kuramı, çizge algoritmaları ve ağ optimizasyonu.'],
    projects: ['Projeler', 'GRANET’in ve iş birliği yaptığı araştırmacıların projeleri, destek bilgileri ve araştırma çıktıları.'],
    publications: ['Yayınlar', 'Didem Gözüpek’in, GRANET ekibinin ve iş birliği yapılan araştırmacıların yayınları ile GRANET projelerinin araştırma çıktıları.'],
    people: ['Ekip', 'Laboratuvar yürütücüsü Prof. Dr. Didem Gözüpek, GRANET ekibi ve araştırma iş birlikçileri.']
  }
};

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
}

function anchor(label, url) {
  return `<a href="${escapeHtml(url)}">${escapeHtml(label)}</a>`;
}

function renderPage({ lang, path, title, description, main, scripts = [] }) {
  const t = labels[lang];
  const directory = '../'.repeat(path.split('/').length - 1);
  const shared = lang === 'tr' ? `${directory}../` : directory;
  const alternate = lang === 'tr' ? `${shared}${path}` : `${directory}tr/${path}`;
  const current = path.split('/')[0].replace('.html', '');
  const homePath = path === 'index.html' ? '' : `${directory}index.html`;
  const targeting = path.includes('/') ? 'location' : 'page';
  const gtu = lang === 'tr' ? 'https://www.gtu.edu.tr/' : 'https://www.gtu.edu.tr/en';
  const department = `${gtu.replace(/\/$/, '')}/kategori/91/3/computer-engineering.aspx`;
  const readerTitle = path === 'index.html' ? `${t.siteTitle} | ${title}` : `${title} | ${t.siteTitle}`;
  const menu = mainPages.slice(1).map(key => {
    const active = current === key ? ` aria-current="${targeting}"` : '';
    return `        <a href="${directory}${key}.html"${active}>${t[key]}</a>`;
  }).join('\n');
  const switcher = languages.map(option => {
    const visible = option.toUpperCase();
    return lang === option
      ? `<span lang="${option}" aria-current="true">${visible}</span>`
      : `<a data-language-link href="${alternate}" lang="${option}" hreflang="${option}" aria-label="${option === 'tr' ? 'Türkçe' : 'English'}">${visible}</a>`;
  }).join(' ');

  return `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#faf5ed">
  <meta name="description" content="${escapeHtml(description)}">
  <title>${escapeHtml(readerTitle)}</title>
  <link rel="alternate" hreflang="${lang === 'en' ? 'tr' : 'en'}" href="${alternate}">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&amp;family=Instrument+Serif:ital@0;1&amp;display=swap" rel="stylesheet">
  <link rel="stylesheet" href="${shared}styles.css">
  <script src="${shared}language-navigation.js" defer></script>
${scripts.map(script => `  <script src="${shared}${script}" defer></script>\n`).join('')}</head>
<body>
  <a class="skip-link" href="#main">${t.skip}</a>
  <header class="site-header">
    <div class="container header-inner">
      <a class="brand" href="${directory}index.html"${path === 'index.html' ? ' aria-current="page"' : ''} aria-label="${t.home}">
        <span class="brand-mark" aria-hidden="true"><i></i><i></i><i></i></span>
        <span>GRANET<span class="brand-lab"> ${t.brandLab}</span></span>
      </a>
      <nav aria-label="${t.mainNav}">
${menu}
        <a href="${homePath}#announcements">${t.navAnnouncements}</a>
      </nav>
      <div class="header-actions">
        <div class="language-switch" role="group" aria-label="${t.language}">${switcher}</div>
        <a class="button button-outline contact-nav" href="${homePath}#contact">${t.contact}</a>
      </div>
    </div>
  </header>

${main}

  <footer class="contact-band" id="contact">
    <div class="container contact-inner">
      <div>
        <h2>${t.contactTitle}</h2>
        <p>${t.contactBlurb}</p>
        <a class="button button-light" href="mailto:didem.gozupek@gtu.edu.tr">${t.email}</a>
      </div>
      <address>
        <a href="${department}">${t.department}</a><br>
        <a href="${gtu}">${t.university}</a><br>
        41400 Gebze, Kocaeli, Türkiye<br>
        <a href="mailto:didem.gozupek@gtu.edu.tr">didem.gozupek@gtu.edu.tr</a>
      </address>
    </div>
    <div class="container footer-bottom">
      <span>${t.siteTitle}</span>
    </div>
  </footer>
</body>
</html>
`;
}

function personRow(person) {
  let url = person.url;
  if (person.name.endsWith('Didem Gözüpek')) url = `../${directorProfile}`;
  if (person.name.endsWith('Yasemin Büyükçolak')) url = '../people/yasemin-buyukcolak.html';
  if (person.name.endsWith('Fatih Yetgin')) url = '../people/fatih-yetgin.html';
  if (person.name.endsWith('Tülay Ayyıldız')) url = '../people/tulay-ayyildiz.html';
  const name = url ? anchor(person.name, url) : escapeHtml(person.name);
  return `<li><strong>${name}</strong><span>${escapeHtml(person.role)}</span></li>`;
}

function outputRow(output) {
  const citation = [output.type, output.venue, output.year].filter(Boolean).join(' · ');
  const title = output.url ? anchor(output.title, output.url) : `<strong>${escapeHtml(output.title)}</strong>`;
  const references = output.related?.map(item => anchor(item.label, item.url)).join(' ');
  return `<li>${title}${citation ? `<span>${escapeHtml(citation)}</span>` : ''}${references ? `<div class="profile-output-related">${references}</div>` : ''}</li>`;
}

const projectCovers = {
  cover: 'cover',
  '124F114': 'coloring',
  '126F284': 'domination',
  '126F399': 'coloring',
  '124F435': 'paths',
  '2025-A-113-13': 'routing',
  'prestij-sdp': 'paths',
  '122F138': 'paths',
  '119F211': 'coloring',
  '118E799': 'domination',
  '114E731': 'paths',
  '114E245': 'routing',
  '113E567': 'routing',
  '2014-A27': 'routing',
  'argela-virtual-networks': 'routing',
  '2013-A24': 'paths'
};

function projectMain(project, lang, t) {
  const assetRoot = lang === 'tr' ? '../../' : '../';
  const coverName = '<strong>C</strong>ombinatorial <strong>O</strong>ptimisation for <strong>V</strong>ersatile Applications to <strong>E</strong>merging u<strong>r</strong>ban Problems';
  const findings = project.findings ?? [];
  const related = project.relatedResearch;
  const teamLabel = escapeHtml(project.teamTitle ?? t.projectTeam);
  const outputLabel = related && !project.outputs.length ? t.relatedResearch : t.projectOutputs;
  return `  <main id="main" tabindex="-1">
    <section class="page-intro grant-intro" aria-labelledby="grant-title">
      <img class="grant-hero-photo" src="${assetRoot}assets/project-covers/${projectCovers[project.slug]}.webp" alt="" fetchpriority="high">
      <div class="container">
        <nav class="grant-breadcrumb" aria-label="${t.projectNavigation}">
          <a href="../projects.html">${t.allProjects}</a>
          <span aria-hidden="true">/</span>
          <a href="../projects.html#${project.group}">${t.groups[project.group]}</a>
        </nav>
        <h1 id="grant-title">${escapeHtml(project.title)}</h1>${project.slug === 'cover' ? `
        <p class="grant-subtitle" lang="en">${coverName}</p>` : ''}${project.slug === 'cover' && lang === 'tr' ? '\n        <p class="grant-title-translation">Yeni kent sorunlarına yönelik kombinatorik optimizasyon</p>' : ''}
        <p>${escapeHtml([project.program, project.grant].filter(Boolean).join(' · '))}</p>
        <nav class="section-jumps" aria-label="${t.onPage}">
          <a href="#grant-team-title">${teamLabel}</a>${findings.length ? `
          <a href="#grant-findings">${t.findings}</a>` : ''}
          <a href="#grant-outputs">${outputLabel}</a>
        </nav>
      </div>
    </section>

    <div class="container section grant-content">
      <aside class="grant-sidebar" aria-labelledby="grant-record">
        <section class="grant-facts">
          <h2 id="grant-record">${t.projectInformation}</h2>
          <dl>
            <div><dt>${t.projectNumber}</dt><dd>${escapeHtml(project.grant || t.noNumber)}</dd></div>
            <div><dt>${t.funding}</dt><dd>${escapeHtml(project.program)}</dd></div>
            <div><dt>${t.period}</dt><dd>${escapeHtml(project.period)}</dd></div>
          </dl>
        </section>
        <section class="grant-team" aria-labelledby="grant-team-title">
          <h2 id="grant-team-title">${teamLabel}</h2>
          <ul class="grant-team-list">
            ${[...project.leads, ...project.team].map(personRow).join('\n            ')}
          </ul>${project.teamNote ? `
          <p>${escapeHtml(project.teamNote)}</p>` : ''}
        </section>
      </aside>

      <div class="grant-main">
        <section aria-labelledby="grant-overview">
          <h2 id="grant-overview">${t.overview}</h2>
          ${project.description.map(paragraph => `<p>${escapeHtml(paragraph)}</p>`).join('\n          ')}
        </section>${findings.length ? `

        <section aria-labelledby="grant-findings">
          <h2 id="grant-findings">${t.findings}</h2>
          <ul class="grant-findings">
            ${findings.map(finding => `<li>${escapeHtml(finding)}</li>`).join('\n            ')}
          </ul>
        </section>` : ''}

        <section aria-labelledby="grant-outputs">
          <h2 id="grant-outputs">${outputLabel}</h2>
          ${project.outputs.length ? `<ul class="grant-output-list">\n            ${project.outputs.map(outputRow).join('\n            ')}\n          </ul>` : related ? `<p>${escapeHtml(related.description)}</p>
          <p><a class="text-link" href="${escapeHtml(related.url)}">${escapeHtml(related.label)}</a></p>` : `<p>${t.noOutputs}</p>`}
        </section>
      </div>
    </div>
  </main>`;
}

function projectCard(project) {
  const titleId = `project-title-${project.slug}`;
  const program = [project.program, project.grant].filter(Boolean).join(' · ');
  const lead = project.group === 'collaborator-led' ? project.leads[0]?.name : '';
  const fundingPeriod = [lead, project.period].filter(Boolean).join(' · ');
  return `        <a class="project-card project-card-link" id="project-${project.slug}" href="projects/${project.slug}.html" aria-labelledby="${titleId}">
          <p class="project-program">${escapeHtml(program)}</p>
          <h3 id="${titleId}">${escapeHtml(project.title)}</h3>
          <p class="project-period">${escapeHtml(fundingPeriod)}</p>
          <p>${escapeHtml(project.summary)}</p>
        </a>`;
}

function insertProjectCards(main, projects, groups) {
  const seen = new Set();
  for (const { slug, group } of projects) {
    if (!/^[A-Za-z0-9-]+$/.test(slug) || seen.has(slug) || !Object.hasOwn(groups, group)) {
      throw new Error(`Invalid or duplicate project: ${slug}`);
    }
    seen.add(slug);
  }
  for (const group of Object.keys(groups)) {
    const open = `<!-- project-cards:${group} -->`;
    const close = `<!-- /project-cards:${group} -->`;
    const start = main.indexOf(open);
    const end = main.indexOf(close);
    if (start === -1 || end < start) throw new Error(`Missing project index section: ${group}`);
    const cards = projects.filter(project => project.group === group).map(projectCard).join('\n');
    main = `${main.slice(0, start)}${open}\n${cards}\n        ${main.slice(end)}`;
  }
  return main;
}

function profileLink(url) {
  return url.startsWith('https://') ? url : `../${url}`;
}

function profileMain(profile, lang, t, projectInfo) {
  const assetRoot = lang === 'tr' ? '../../' : '../';
  const local = value => typeof value === 'string' ? value : value[lang];
  const initials = local(profile.name).split(' ').slice(-2).map(word => word[0]).join('');
  const externalLinks = profile.external.map(entry => entry.url
    ? anchor(local(entry.label), local(entry.url))
    : `<span class="profile-link-pending">${t.websitePending}</span>`).join('\n              ');
  const interests = profile.topics.map(topic => {
    const title = local(topic);
    return `<li>${topic.url ? anchor(title, profileLink(topic.url)) : escapeHtml(title)}</li>`;
  }).join('\n            ');
  const directoryLink = profile.id === directorId
    ? anchor(t.director, '../people.html#lab-director')
    : anchor(t.researchCollaborators, '../people.html#research-collaborators');
  const publications = profile.publications.map(publication => outputRow({
    ...publication,
    type: publication.type && local(publication.type),
    related: publication.related?.map(reference => ({ label: local(reference.label), url: reference.url }))
  })).join('\n          ');
  const projects = profile.projects.map(project => {
    const role = escapeHtml(local(project.role));
    const details = project.funding
      ? `<span class="profile-project-role">${role}</span><span>${escapeHtml(local(project.funding))}</span>`
      : `<span>${role}</span>`;
    const period = projectInfo.get(project.url)?.period || local(project.period ?? '');
    return `<li>${anchor(local(project.title), profileLink(project.url))}${details}${period ? `<span>${escapeHtml(period)}</span>` : ''}</li>`;
  }).join('\n            ');

  return `  <main id="main" tabindex="-1">
    <section class="page-intro profile-intro" aria-labelledby="profile-name">
      <img class="profile-hero-photo" src="${assetRoot}assets/profile-covers/${escapeHtml(profile.id)}.webp" alt="" fetchpriority="high">
      <div class="container">
        <nav class="grant-breadcrumb" aria-label="${t.profileNavigation}">
          ${directoryLink}
        </nav>
        <div class="profile-intro-grid">
          <div>
            <h1 id="profile-name">${escapeHtml(local(profile.name))}</h1>
            <p class="profile-role">${escapeHtml(local(profile.role))}</p>
            <p class="profile-affiliation">${escapeHtml(local(profile.affiliation))}</p>
            <p class="profile-summary">${escapeHtml(local(profile.summary))}</p>
            <div class="profile-external">
              ${externalLinks}
            </div>
          </div>
          <div class="profile-portrait" aria-hidden="true">
            <span>${escapeHtml(initials)}</span>
            <img src="${escapeHtml(profile.photo)}" alt="" width="240" height="240">
          </div>
        </div>
        <nav class="section-jumps" aria-label="${t.onPage}">
          <a href="#research-areas">${t.researchAreas}</a>
          <a href="#profile-projects">${t.projects}</a>
          <a href="#profile-publications">${t.publications}</a>
        </nav>
      </div>
    </section>

    <div class="container section profile-content">
      <div class="profile-sidebar">
        <section aria-labelledby="research-areas">
          <h2 id="research-areas">${t.researchAreas}</h2>
          <ul class="profile-topics">
            ${interests}
          </ul>
        </section>
        <section aria-labelledby="profile-projects">
          <h2 id="profile-projects">${t.projects}</h2>
          <ul class="grant-output-list profile-projects">
            ${projects}
          </ul>
        </section>
      </div>
      <section aria-labelledby="profile-publications">
        <h2 id="profile-publications">${t.publications}</h2>
        <ul class="grant-output-list">
          ${publications}
        </ul>
      </section>
    </div>
  </main>`;
}

function leadContent(main, page, lang) {
  const isTr = lang === 'tr';
  if (page === 'index') {
    const lead = isTr
      ? `Laboratuvar yürütücüsü <a href="${directorProfile}">Prof. Dr. Didem Gözüpek</a>`
      : `Lab director <a href="${directorProfile}">Prof. Dr. Didem Gözüpek</a>`;
    const text = `<p class="hero-lead">${lead}</p>`;
    return main.includes('class="hero-lead"')
      ? main.replace(/<p class="hero-lead">.*?<\/p>/s, text)
      : main.replace('<div class="hero-actions">', `${text}\n          <div class="hero-actions">`);
  }

  if (page !== 'people') return main;
  const t = labels[lang];
  const person = 'Prof. Dr. Didem Gözüpek';
  const research = isTr
    ? 'Gebze Teknik Üniversitesi Bilgisayar Mühendisliği Bölümü’nde profesörüm ve GRANET’i yürütüyorum. Yapısal ve algoritmik çizge kuramı, yaklaştırma algoritmaları ve iletişim ağlarının optimizasyonu üzerine çalışıyorum.'
    : 'I’m a professor in the Department of Computer Engineering at Gebze Technical University, where I lead GRANET. My research focuses on structural and algorithmic graph theory, approximation algorithms, and communication network optimization.';
  const cover = isTr ? 'COVER projesi' : 'COVER project';
  const director = `    <section class="container section director-section" id="lab-director" aria-labelledby="director-name">
      <div class="director-card">
        <div class="director-portrait" aria-hidden="true">
          <span>DG</span>
          <img src="https://abl.gtu.edu.tr/resimler/104/t_887900896.jpg" alt="" width="160" height="160">
        </div>
        <div>
          <p class="director-role">${t.director}</p>
          <h2 id="director-name">${anchor(person, directorProfile)}</h2>
          <p>${research}</p>
          <div class="project-links">
            <a class="text-link" href="projects/cover.html">${cover}</a>
          </div>
        </div>
      </div>
    </section>`;
  if (main.includes('id="lab-director"')) return main.replace(/    <section class="container section director-section"[\s\S]*?<\/section>/, director);
  return main.replace('    <section class="container section" id="lab-team"', `${director}\n\n    <section class="container section" id="lab-team"`)
    .replace(/(<nav class="page-jumps"[^>]*>)/, `$1\n          <a class="button button-outline" href="#lab-director">${t.director}</a>`);
}

function insertAnnouncements(main, groups, lang, heading) {
  const formatter = new Intl.DateTimeFormat(lang === 'tr' ? 'tr-TR' : 'en-GB', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'
  });
  const atMidnight = date => new Date(`${date}T00:00:00Z`);
  const links = entries => entries.map(entry => anchor(entry.label[lang], entry.url)).join(' ');
  const openPost = lang === 'tr' ? 'LinkedIn paylaşımını aç' : 'Open on LinkedIn';
  const streams = groups.map(group => {
    const items = [...group.items].sort((a, b) => b.date.localeCompare(a.date)).map(item => {
      const date = atMidnight(item.date);
      const dates = item.end ? formatter.formatRange(date, atMidnight(item.end)) : formatter.format(date);
      const photo = item.links.find(entry => entry.preview);
      return `            <li${photo ? ' class="announcement-with-preview"' : ''}>
              <div>
                <p class="announcement-date"><time datetime="${escapeHtml(item.date)}">${escapeHtml(dates)}</time></p>
                <h4>${escapeHtml(item.title[lang])}</h4>
              </div>${photo ? `
              <a class="announcement-preview" href="${escapeHtml(photo.url)}" aria-label="${escapeHtml(`${item.title[lang]} · ${openPost}`)}">
                <img src="${escapeHtml(photo.preview.src)}" alt="${escapeHtml(photo.preview.alt[lang])}" width="144" height="96" loading="lazy" decoding="async" referrerpolicy="no-referrer">
              </a>` : ''}
              <p class="announcement-summary">${escapeHtml(item.summary[lang])}</p>
              <div class="announcement-links">${links(item.links)}</div>
            </li>`;
    }).join('\n');
    const id = escapeHtml(group.id);
    return `        <section class="announcement-stream" id="${id}-updates" aria-labelledby="${id}-updates-title">
          <div class="announcement-stream-header">
            <h3 id="${id}-updates-title">${escapeHtml(group.title)}</h3>
            <div class="announcement-links">${links(group.links)}</div>
          </div>
          <ul class="announcement-list">
${items}
          </ul>
        </section>`;
  }).join('\n');
  return main.replace(/<!-- announcements:start -->[\s\S]*?<!-- announcements:end -->/, `<!-- announcements:start -->
    <section class="announcement-band" id="announcements" aria-labelledby="announcements-title">
      <div class="container">
        <div class="section-heading section-toolbar">
          <h2 id="announcements-title">${heading}</h2>
          <nav class="announcement-links announcement-jumps" aria-label="${heading}">${groups.map(group => anchor(group.title, `#${group.id}-updates`)).join(' ')}</nav>
        </div>
        <div class="announcement-grid">
${streams}
        </div>
      </div>
    </section>
    <!-- announcements:end -->`);
}

async function loadMain(page, lang) {
  const path = lang === 'en' ? `dist/${page}.html` : `translations/${page}.html`;
  const html = await readFile(new URL(path, source), 'utf8');
  const main = html.match(/  <main\b[\s\S]*?<\/main>/)?.[0];
  if (!main) throw new Error(`Could not find main content in ${path}`);
  const assets = lang === 'tr' ? main.replace('src="assets/', 'src="../assets/') : main;
  return leadContent(assets, page, lang);
}

const profiles = JSON.parse(await readFile(new URL('./profiles.json', source), 'utf8'));
const announcements = JSON.parse(await readFile(new URL('./announcements.json', source), 'utf8'));
const projectsByLanguage = {
  en: JSON.parse(await readFile(new URL('project-details.json', source), 'utf8')),
  tr: JSON.parse(await readFile(new URL('translations/project-details.json', source), 'utf8'))
};
const bibliography = buildPublications(profiles, projectsByLanguage.en, projectsByLanguage.tr, directorId);
await writeFile(new URL('publications.js', dist), `window.granetPublications = ${JSON.stringify(bibliography, null, 2)};\n`);
for (const lang of languages) {
  const t = labels[lang];
  const output = new URL(lang === 'en' ? './' : 'tr/', dist);
  await mkdir(new URL('projects/', output), { recursive: true });
  await mkdir(new URL('people/', output), { recursive: true });
  const projects = projectsByLanguage[lang];
  const projectInfo = new Map(projects.map(project => [`projects/${project.slug}.html`, project]));
  for (const page of mainPages) {
    let main = await loadMain(page, lang);
    if (page === 'index') main = insertAnnouncements(main, announcements, lang, t.announcements);
    if (page === 'projects') main = insertProjectCards(main, projects, t.groups);
    const [title, description] = titleAndDescription[lang][page];
    const scripts = page === 'people' || page === 'publications' ? [`${page}.js`, 'app.js'] : [];
    if (page === 'research') scripts.push('graph-motion.js');
    const path = `${page}.html`;
    await writeFile(new URL(path, output), renderPage({ lang, path, title, description, main, scripts }));
  }
  for (const project of projects) {
    const path = `projects/${project.slug}.html`;
    const main = projectMain(project, lang, t);
    await writeFile(new URL(path, output), renderPage({ lang, path, title: project.title, description: project.summary, main }));
  }
  for (const profile of profiles) {
    const path = `people/${profile.id}.html`;
    const main = profileMain(profile, lang, t, projectInfo);
    const title = profile.name[lang];
    await writeFile(new URL(path, output), renderPage({ lang, path, title, description: profile.summary[lang], main }));
  }
}
