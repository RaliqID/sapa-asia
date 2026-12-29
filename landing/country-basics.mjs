import { createHash } from 'node:crypto';
import { countrySlug } from './profile/slug.mjs';

const topicsByLocale = {
  id: {
    geografi: { label: 'Geografi', goal: 'Kenali kawasan dan identitas negara.' },
    tempat: { label: 'Tempat', goal: 'Kenali satu tempat dan ciri yang membedakannya.' },
    budaya: { label: 'Budaya', goal: 'Pahami satu praktik budaya dalam konteksnya.' },
    frasa: { label: 'Frasa', goal: 'Ketahui arti frasa dan kapan frasa itu digunakan.' },
  },
  en: {
    geografi: { label: 'Geography', goal: 'Discover the region and national identity.' },
    tempat: { label: 'Places', goal: 'Explore one landmark and what makes it unique.' },
    budaya: { label: 'Culture', goal: 'Understand one cultural practice in its context.' },
    frasa: { label: 'Phrases', goal: 'Learn what the phrase means and when to use it.' },
  },
};

function photoFor(photos, topicId) {
  return photos.find(photo => photo.chapter === topicId) ?? null;
}

export function buildCountryBasics(country, editorial, classification, locale = 'id') {
  const isEn = locale === 'en';
  const topics = isEn ? topicsByLocale.en : topicsByLocale.id;
  const displayName = country.displayName || country.name;
  const displayRegion = country.displayRegion || country.region;
  const { summary, facts, sections, photos, location } = editorial;
  const subjects = [{
    id: 'geografi',
    ...topics.geografi,
    title: isEn ? `${displayName} in ${displayRegion}` : `${country.name} di ${country.region}`,
    body: isEn
      ? `In the UN statistical classification, ${displayName} belongs to the ${displayRegion} subregion.`
      : `Dalam pembagian statistik PBB, ${country.name} berada di kawasan ${country.region}.`,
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
    name: displayName,
    region: displayRegion,
    profileHref: `/profil/${countrySlug(country.name)}`,
    summary,
    photo: photos[0] ?? null,
    subjects,
    complete,
  };
  const revision = createHash('sha256').update(JSON.stringify(basics)).digest('hex');
  return { ...basics, revision };
}
