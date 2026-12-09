function publicationKey(url) {
  return url.replace(/^(https:\/\/arxiv\.org\/abs\/\d+\.\d+)v\d+$/, '$1');
}

export function buildPublications(profiles, projects, translatedProjects, directorId) {
  const catalog = new Map();
  const relatedPublications = new Map();

  for (const profile of profiles) {
    const collection = profile.id === directorId ? 'lab' : 'collaborators';
    for (const publication of profile.publications) {
      const key = publicationKey(publication.url);
      const record = catalog.get(key) ?? { ...publication, collections: [], related: [] };
      if (!record.collections.includes(collection)) record.collections.push(collection);
      for (const reference of publication.related ?? []) {
        const referenceKey = publicationKey(reference.url);
        if (!record.related.some(item => publicationKey(item.url) === referenceKey)) record.related.push(reference);
        if (!relatedPublications.has(referenceKey)) relatedPublications.set(referenceKey, record);
      }
      catalog.set(key, record);
    }
  }

  for (const project of projects) {
    const translations = translatedProjects.find(item => item.slug === project.slug).outputs;
    const collection = project.group === 'collaborator-led' ? 'collaborators' : 'lab';
    for (const output of project.outputs) {
      const key = publicationKey(output.publicationUrl ?? output.url);
      let record = catalog.get(key) ?? relatedPublications.get(key);
      if (!record && output.bibliography) {
        record = {
          ...output.bibliography,
          title: output.title,
          url: output.url,
          type: { en: output.type, tr: translations.find(item => item.url === output.url).type },
          collections: [],
          related: []
        };
        catalog.set(key, record);
      }
      const linkedRecords = (output.related ?? []).map(reference => catalog.get(publicationKey(reference.publicationUrl ?? reference.url)));
      for (const entry of [record, ...linkedRecords].filter(Boolean)) {
        if (!entry.collections.includes(collection)) entry.collections.push(collection);
        if (!entry.project) {
          entry.project = project.slug;
          entry.projectName = project.shortTitle ?? (project.slug === 'cover' ? project.title : project.grant || project.title);
        }
      }
    }
  }

  for (const record of catalog.values()) {
    record.related = record.related.filter(reference => !catalog.has(publicationKey(reference.url)));
  }

  return [...catalog.values()].sort((left, right) => right.year - left.year || left.title.localeCompare(right.title, 'en'));
}
