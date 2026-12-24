import { createHash } from 'node:crypto';
import { countrySlug } from './profile/slug.mjs';

const topics = {
  geografi: { label: 'Geografi', goal: 'Kenali kawasan dan identitas negara.' },
  tempat: { label: 'Tempat', goal: 'Kenali satu tempat dan ciri yang membedakannya.' },
  budaya: { label: 'Budaya', goal: 'Pahami satu praktik budaya dalam konteksnya.' },
  frasa: { label: 'Frasa', goal: 'Ketahui arti frasa dan kapan frasa itu digunakan.' },
};

function photoFor(photos, topicId) {
  return photos.find(photo => photo.chapter === topicId) ?? null;
}

export function buildCountryBasics(country, editorial, classification) {
  const { summary, facts, sections, photos, location } = editorial;
  const subjects = [{
    id: 'geografi',
    ...topics.geografi,
    title: `${country.name} di ${country.region}`,
    body: `Dalam pembagian statistik PBB, ${country.name} berada di kawasan ${country.region}.`,
    source: { name: classification.source, url: classification.url },
    facts,
  }];
  for (const story of sections) {
    const subject = {
      id: story.id,
      ...topics[story.id],
      title: story.title,
      body: story.body,
      source: { name: story.sourceName, url: story.sourceUrl },
    };
    const photo = photoFor(photos, story.id);
    if (photo) subject.photo = photo;
    if (story.id === 'tempat' && location) subject.location = location;
    if (story.id === 'frasa' && [story.phrase?.script, story.phrase?.meaning]
      .every(value => typeof value === 'string' && value.trim())) subject.phrase = story.phrase;
    subjects.push(subject);
  }
  const complete = Boolean(summary && photos[0] && facts.length >= 3 && location
    && subjects.length === 4 && subjects.find(subject => subject.id === 'frasa')?.phrase);
  const basics = {
    version: 1,
    id: country.id,
    name: country.name,
    region: country.region,
    profileHref: `/profil/${countrySlug(country.name)}`,
    summary,
    photo: photos[0] ?? null,
    subjects,
    complete,
  };
  const revision = createHash('sha256').update(JSON.stringify(basics)).digest('hex');
  return { ...basics, revision };
}
