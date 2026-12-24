const guides = {
  guided: 'Kita mulai dari satu negara. Aku bisa menunjukkan bagian dasar saat kamu membuka atlas.',
  independent: 'Pilih negara yang ingin kamu pelajari. Kamu bisa langsung membuka profil dan memilih materi.',
  undecided: 'Semua negara bisa kamu pilih. Ganti cara belajarmu kapan saja lewat pengaturan.',
};

const catalogMessages = {
  loading: 'Memuat daftar negara…',
  error: 'Daftar negara belum bisa dimuat. Coba lagi atau masuk ke dashboard dahulu.',
  partial: 'Daftar lengkap belum bisa dimuat. Pilihan yang tersedia tetap bisa dibuka.',
};

const compareNames = new Intl.Collator('id');
const simplify = value => value.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');

export function createDashboardOnboarding({ dialog, getCatalog, retryCatalog, onComplete, onGuidanceChange }) {
  const heading = dialog.querySelector('#onboarding-heading');
  const intro = dialog.querySelector('#onboarding-intro');
  const note = dialog.querySelector('#onboarding-guide-note');
  const question = dialog.querySelector('#onboarding-question');
  const picker = dialog.querySelector('#onboarding-picker');
  const search = dialog.querySelector('#onboarding-country-search');
  const list = dialog.querySelector('#onboarding-country-list');
  const statusMessage = dialog.querySelector('#onboarding-catalog-status');
  const retry = dialog.querySelector('[data-onboarding-retry]');
  const skip = dialog.querySelector('[data-onboarding-guidance="undecided"]');
  const cancel = dialog.querySelector('[data-onboarding-cancel]');
  const answers = dialog.querySelectorAll('.onboarding-answers button');
  let guidance = 'undecided';
  let mode = 'first-run';

  function refreshCatalog() {
    if (!dialog.open || picker.hidden) return;
    const { countries, status } = getCatalog();
    const term = simplify(search.value.trim());
    const matches = countries
      .filter(country => simplify(`${country.name} ${country.region} ${country.id}`).includes(term))
      .sort((a, b) => compareNames.compare(a.name, b.name));
    const activeCountry = list.contains(document.activeElement)
      ? document.activeElement.dataset.onboardingCountry
      : null;

    list.replaceChildren(...matches.map(country => {
      const item = document.createElement('li');
      const button = document.createElement('button');
      const name = document.createElement('strong');
      const region = document.createElement('span');
      button.type = 'button';
      button.dataset.onboardingCountry = country.id;
      name.textContent = country.name;
      region.textContent = country.region;
      button.append(name, region);
      item.append(button);
      return item;
    }));

    search.disabled = !countries.length;
    retry.hidden = status !== 'error' && status !== 'partial';
    let message = catalogMessages[status];
    if (!message) {
      message = matches.length
        ? `${matches.length} negara bisa dipilih`
        : 'Tidak ada negara yang cocok. Coba nama negara atau kawasan lain.';
    }
    if (status === 'partial' && term && !matches.length) message += ' Belum ada pilihan yang cocok.';
    if (statusMessage.textContent !== message) statusMessage.textContent = message;
    if (activeCountry) {
      const active = Array.from(list.querySelectorAll('button')).find(button =>
        button.dataset.onboardingCountry === activeCountry);
      (active ?? search).focus();
    }
  }

  function showQuestion() {
    heading.textContent = mode === 'settings' ? 'Cara belajar' : 'Seberapa kenal kamu dengan Asia?';
    intro.textContent = mode === 'settings'
      ? 'Atur seberapa banyak arahan dari Nara.'
      : 'Pilih cara mulai yang paling nyaman. Semua negara tetap terbuka.';
    note.textContent = 'Halo, aku Nara. Aku bisa membantumu menemukan bacaan dan kegiatan pertama.';
    skip.hidden = mode === 'settings';
    cancel.hidden = mode !== 'settings';
    answers.forEach(button => {
      if (mode === 'settings') {
        button.setAttribute('aria-pressed', String(button.dataset.onboardingGuidance === guidance));
      } else {
        button.removeAttribute('aria-pressed');
      }
    });
    picker.hidden = true;
    question.hidden = false;
  }

  function open({ mode: initialMode = 'first-run', guidance: initialGuidance = 'undecided' } = {}) {
    if (dialog.open) return;
    mode = initialMode;
    guidance = initialGuidance;
    search.value = '';
    showQuestion();
    dialog.showModal();
    heading.focus();
  }

  function showPicker() {
    heading.textContent = 'Mau mulai dari negara mana?';
    intro.textContent = 'Pilih tujuan untuk melihat ringkasannya di Atlas.';
    note.textContent = guides[guidance];
    question.hidden = true;
    picker.hidden = false;
    refreshCatalog();
    dialog.scrollTop = 0;
    heading.focus({ preventScroll: true });
  }

  function finish(countryId = null) {
    dialog.close();
    onComplete({ guidance, countryId });
  }

  dialog.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || !dialog.open) return;
    const selection = button.dataset.onboardingGuidance;
    if (selection) {
      guidance = selection;
      if (mode === 'settings') {
        dialog.close();
        onGuidanceChange(guidance);
      } else {
        showPicker();
      }
    } else if (button.hasAttribute('data-onboarding-cancel')) {
      dialog.close();
    } else if (button.hasAttribute('data-onboarding-back')) {
      showQuestion();
      heading.focus();
    } else if (button.hasAttribute('data-onboarding-retry')) {
      void retryCatalog();
      heading.focus({ preventScroll: true });
    } else if (button.hasAttribute('data-onboarding-enter')) {
      finish();
    } else if (button.dataset.onboardingCountry) {
      finish(button.dataset.onboardingCountry);
    }
  });

  dialog.addEventListener('cancel', event => {
    if (mode === 'settings') return;
    event.preventDefault();
    finish();
  });

  search.addEventListener('input', refreshCatalog);

  return { open, refreshCatalog };
}
