// This file controls the interactive parts of the public website.

// Read the public Supabase settings from config.js. The website still displays
// example products when the project has not been connected yet.
const projectConfig = window.DEEDERT_CONFIG || {};
const supabaseClient =
  projectConfig.supabaseUrl && projectConfig.supabaseAnonKey && window.supabase
    ? window.supabase.createClient(
        projectConfig.supabaseUrl,
        projectConfig.supabaseAnonKey,
      )
    : null;

// Example products make it easier to preview the store before connecting data.
const exampleProducts = [
  {
    name: 'EliteBook 840 G8',
    brand: 'HP',
    category: 'Laptop',
    condition: 'Fairly Used',
    processor: 'Intel Core i5',
    ram: '16GB',
    storage: '512GB SSD',
    screen: '14” FHD',
    price: 475000,
    image_url:
      'https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?auto=format&fit=crop&w=900&q=80',
    availability: 'Available',
  },
  {
    name: 'ThinkPad X1 Carbon',
    brand: 'Lenovo',
    category: 'Laptop',
    condition: 'Brand New',
    processor: 'Intel Core i7',
    ram: '16GB',
    storage: '512GB SSD',
    screen: '14”',
    price: 1250000,
    image_url:
      'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=900&q=80',
    availability: 'Available',
  },
  {
    name: 'Latitude 5420',
    brand: 'Dell',
    category: 'Laptop',
    condition: 'Fairly Used',
    processor: 'Intel Core i5',
    ram: '8GB',
    storage: '256GB SSD',
    screen: '14” FHD',
    price: 385000,
    image_url:
      'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=900&q=80',
    availability: 'Available',
  },
  {
    name: 'MacBook Air M2',
    brand: 'Apple',
    category: 'Laptop',
    condition: 'Brand New',
    processor: 'Apple M2',
    ram: '8GB',
    storage: '256GB SSD',
    screen: '13.6” Retina',
    price: 1850000,
    image_url:
      'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=900&q=80',
    availability: 'Available',
  },
];

// These example services are used until the Supabase services table is filled.
const exampleServices = [
  {
    name: 'Computer Repairs',
    description:
      'Careful diagnosis and reliable hardware and software repairs to get you back up and running.',
    icon: '⌘',
  },
  {
    name: 'Hardware Troubleshooting',
    description:
      'We find the source of performance and hardware problems and explain the best way forward.',
    icon: '⚙',
  },
  {
    name: 'Software Installation',
    description:
      'Operating systems, drivers, essential apps and configuration, installed and set up correctly.',
    icon: '▣',
  },
  {
    name: 'Computer Maintenance',
    description:
      'Cleaning, tune-ups and preventative care that help your computer stay dependable.',
    icon: '✧',
  },
  {
    name: 'System Upgrades',
    description:
      'Make your computer work harder with considered RAM, SSD and storage upgrades.',
    icon: '↗',
  },
  {
    name: 'Virus & Malware Removal',
    description:
      'Security checks, threat removal and practical guidance to keep your files safer.',
    icon: '⬡',
  },
];

// Public business settings are loaded from Supabase and applied below.
const websiteSettings = {
  business_name: 'Deedert_Tech',
  whatsapp_number: 'https://wa.me/message/KJ456V7MAWP5F1',
  phone: '',
  email: 'hello@deedert.tech',
  address: '',
  hours: 'Monday – Saturday · 9:00am – 6:00pm',
};

let productsForFiltering = [];

// Common helpers keep element lookups, currency display, and escaping consistent.
function findElement(selector) {
  return document.querySelector(selector);
}

function formatPrice(price) {
  return price ? `₦${Number(price).toLocaleString('en-NG')}` : 'Contact for price';
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => {
    const entities = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };
    return entities[character];
  });
}

// Create WhatsApp links from the number saved in public website settings.
function makeWhatsAppLink(message) {
  if (!websiteSettings.whatsapp_number) return '#contact';

  const phoneNumber = websiteSettings.whatsapp_number.replace(/\D/g, '');
  return `https://wa.me/message/KJ456V7MAWP5F1${phoneNumber}?text=${encodeURIComponent(message)}`;
}

// Fetch the public content from Supabase. Fall back to examples for a fresh setup.
async function loadPublicWebsite() {
  if (!supabaseClient) {
    renderProducts(exampleProducts);
    renderServices(exampleServices);
    renderNews([]);
    renderGallery([]);
    return;
  }

  try {
    const [productsResult, servicesResult, newsResult, settingsResult, galleryResult] =
      await Promise.all([
        supabaseClient
          .from('products')
          .select('*')
          .eq('is_active', true)
          .order('created_at', { ascending: false }),
        supabaseClient
          .from('services')
          .select('*')
          .eq('is_active', true)
          .order('created_at', { ascending: true }),
        supabaseClient
          .from('news')
          .select('*')
          .eq('is_published', true)
          .order('created_at', { ascending: false })
          .limit(3),
        supabaseClient
          .from('settings')
          .select('key, value')
          .in('key', [
            'business_name',
            'homepage_title',
            'homepage_description',
            'whatsapp_number',
            'phone',
            'email',
            'address',
            'hours',
            'primary_color',
            'secondary_color',
            'banner_url',
          ]),
        supabaseClient
          .from('gallery')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(8),
      ]);

    renderProducts(
      productsResult.data?.length ? productsResult.data : exampleProducts,
    );
    renderServices(
      servicesResult.data?.length ? servicesResult.data : exampleServices,
    );
    renderNews(newsResult.data || []);
    renderGallery(galleryResult.data || []);

    for (const setting of settingsResult.data || []) {
      websiteSettings[setting.key] = setting.value;
    }

    applyWebsiteSettings();
  } catch (error) {
    console.error('Could not load public website content:', error);
    renderProducts(exampleProducts);
    renderServices(exampleServices);
    renderNews([]);
    renderGallery([]);
  }
}

// Build one product card. Keeping this markup in one place avoids duplicated cards.
function createProductCard(product) {
  const productName = escapeHtml(product.name);
  const modelName = product.model ? ` · ${escapeHtml(product.model)}` : '';
  const productImage =
    product.image_url ||
    product.images?.[0] ||
    'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=800&q=75';
  const inquiry = `Hello Deedert_Tech, I'm interested in ${product.name}${product.model ? ` (${product.model})` : ''}. Please share more details.`;

  return `
    <article class="product-card">
      <a class="product-image" href="${makeWhatsAppLink(inquiry)}" target="_blank" rel="noreferrer">
        <img loading="lazy" src="${escapeHtml(productImage)}" alt="${productName}" />
        <span class="product-tag">${escapeHtml(product.condition || product.category || 'Computer')}</span>
      </a>
      <div class="product-content">
        <div class="product-brand">${escapeHtml(product.brand || 'DEEDERT TECH')} · ${escapeHtml(product.availability || 'Available')}</div>
        <h3>${productName}${modelName}</h3>
        <div class="product-spec">${[product.processor, product.ram, product.storage, product.screen].filter(Boolean).map(escapeHtml).join(' · ')}</div>
        <div class="product-bottom">
          <strong class="product-price">${formatPrice(product.price)}</strong>
          <a href="${makeWhatsAppLink(inquiry)}" target="_blank" rel="noreferrer">Ask about it ↗</a>
        </div>
      </div>
    </article>`;
}

// Render product cards and refresh the brand filter options.
function renderProducts(products) {
  productsForFiltering = products;
  const brandNames = [...new Set(products.map((product) => product.brand).filter(Boolean))];
  findElement('#brand-filter').innerHTML =
    '<option value="">All brands</option>' +
    brandNames.map((brand) => `<option>${escapeHtml(brand)}</option>`).join('');

  filterProducts();
}

// Apply the text search, brand and condition filters, and selected price sort.
function filterProducts() {
  const searchText = findElement('#product-search').value.toLowerCase();
  const selectedBrand = findElement('#brand-filter').value;
  const selectedCondition = findElement('#condition-filter').value;
  const selectedSort = findElement('#sort-filter').value;

  const matchingProducts = productsForFiltering.filter((product) => {
    const searchableText = `${product.name} ${product.brand} ${product.model} ${product.category}`.toLowerCase();
    return (
      searchableText.includes(searchText) &&
      (!selectedBrand || product.brand === selectedBrand) &&
      (!selectedCondition || product.condition === selectedCondition)
    );
  });

  if (selectedSort === 'low') {
    matchingProducts.sort((first, second) => (first.price || 0) - (second.price || 0));
  } else if (selectedSort === 'high') {
    matchingProducts.sort((first, second) => (second.price || 0) - (first.price || 0));
  }

  findElement('#products').innerHTML = matchingProducts.map(createProductCard).join('');
  findElement('#shop-empty').classList.toggle('hidden', matchingProducts.length > 0);
}

// Render service descriptions with a WhatsApp request button for each service.
function renderServices(services) {
  findElement('#services-grid').innerHTML = services
    .map((service) => {
      const requestText = `Hello Deedert_Tech, I'd like to request ${service.name}. Please let me know the next steps.`;
      return `
        <article class="service-card">
          <span class="service-icon">${escapeHtml(service.icon || '✦')}</span>
          <div><h3>${escapeHtml(service.name)}</h3><p>${escapeHtml(service.description)}</p></div>
          <a href="${makeWhatsAppLink(requestText)}" target="_blank" rel="noreferrer">Request this service ↗</a>
        </article>`;
    })
    .join('');
}

// Render recent posts, or show two useful example articles when none are published.
function renderNews(posts) {
  const exampleArticles = [
    {
      category: 'BUYING GUIDE',
      title: 'Choosing a computer that fits the way you work',
      excerpt: 'Tell us what you need and we will help you find a good fit.',
      image_url:
        'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=900&q=80',
    },
    {
      category: 'CARE & MAINTENANCE',
      title: 'Small habits that help your laptop last longer',
      excerpt: 'A few simple habits can help keep your computer dependable.',
      image_url:
        'https://images.unsplash.com/photo-1581092921461-eab62e97a780?auto=format&fit=crop&w=900&q=80',
    },
  ];
  const articles = posts.length ? posts : exampleArticles;

  findElement('#news-grid').innerHTML = articles
    .map(
      (article) => `
        <article class="news-card">
          <img loading="lazy" src="${escapeHtml(article.image_url || exampleArticles[0].image_url)}" alt="" />
          <div class="news-card-body">
            <small>${escapeHtml(article.category || 'TECHNOLOGY')}</small>
            <h3>${escapeHtml(article.title)}</h3>
            <p>${escapeHtml(article.excerpt || article.content || '')}</p>
            <a href="#contact">Ask our team ↗</a>
          </div>
        </article>`,
    )
    .join('');
}

// Render saved gallery images, or three example workshop photos.
function renderGallery(images) {
  const exampleImages = [
    ['CARE IN EVERY DETAIL', 'https://images.unsplash.com/photo-1581092921461-eab62e97a780?auto=format&fit=crop&w=1000&q=80'],
    ['COMPUTERS FOR EVERYDAY', 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=1000&q=80'],
    ['TECH THAT WORKS FOR YOU', 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1000&q=80'],
  ];

  findElement('#gallery-grid').innerHTML = images.length
    ? images
        .map(
          (image) => `
            <figure class="gallery-item">
              <img loading="lazy" src="${escapeHtml(image.image_url)}" alt="${escapeHtml(image.title || image.description || 'Deedert_Tech workshop gallery')}" />
              <figcaption>${escapeHtml(image.title || image.category || 'Deedert_Tech')}</figcaption>
            </figure>`,
        )
        .join('')
    : exampleImages
        .map(
          ([label, imageUrl]) => `
            <div class="gallery-placeholder">
              <img src="${imageUrl}" alt="${label.toLowerCase()}" />
              <span>${label}</span>
            </div>`,
        )
        .join('');
}

// Apply contact details, brand settings, colors, and WhatsApp links to the page.
function applyWebsiteSettings() {
  document.title = `${websiteSettings.business_name} | Computers, Repairs & Support`;

  if (websiteSettings.homepage_title) {
    findElement('.hero h1').textContent = websiteSettings.homepage_title;
  }
  if (websiteSettings.homepage_description) {
    findElement('.hero-copy > p').textContent = websiteSettings.homepage_description;
  }
  if (websiteSettings.banner_url) {
    findElement('.hero-art > img').src = websiteSettings.banner_url;
  }
  if (websiteSettings.primary_color) {
    document.documentElement.style.setProperty('--blue', websiteSettings.primary_color);
  }
  if (websiteSettings.secondary_color) {
    document.documentElement.style.setProperty('--orange', websiteSettings.secondary_color);
  }

  const contactDetails = [
    websiteSettings.phone && `<a href="tel:${escapeHtml(websiteSettings.phone)}">${escapeHtml(websiteSettings.phone)}</a>`,
    websiteSettings.email && `<a href="mailto:${escapeHtml(websiteSettings.email)}">${escapeHtml(websiteSettings.email)}</a>`,
    websiteSettings.address && `<span>${escapeHtml(websiteSettings.address)}</span>`,
    `<span>${escapeHtml(websiteSettings.hours)}</span>`,
  ].filter(Boolean);

  findElement('#contact-details').innerHTML = contactDetails.join('');
  findElement('#footer-contact').textContent = websiteSettings.email;
  findElement('#whatsapp-float').href = makeWhatsAppLink('Hello Deedert_Tech, I have an enquiry.');
  document.querySelectorAll('.footer-whatsapp').forEach((link) => {
    link.href = makeWhatsAppLink('Hello Deedert_Tech, I have an enquiry.');
  });
}

// Save contact form messages in the database and show a clear status to customers.
async function submitContactMessage(event) {
  event.preventDefault();

  const form = event.currentTarget;
  const submitButton = form.querySelector('button');
  const status = form.querySelector('.form-status');
  const message = Object.fromEntries(new FormData(form));

  submitButton.disabled = true;
  status.textContent = 'Sending your message…';

  if (!supabaseClient) {
    status.textContent = 'The message form is not connected yet. Please contact us on WhatsApp.';
    submitButton.disabled = false;
    return;
  }

  const { error } = await supabaseClient.from('messages').insert([message]);
  status.textContent = error
    ? 'We could not send your message. Please try WhatsApp or email.'
    : 'Thanks! Your message has been sent. We will be in touch shortly.';

  if (!error) form.reset();
  submitButton.disabled = false;
}

// Connect the search, filters, mobile menu, and contact form once the page is ready.
function initializePublicWebsite() {
  findElement('#year').textContent = new Date().getFullYear();

  ['#product-search', '#brand-filter', '#condition-filter', '#sort-filter'].forEach(
    (selector) => findElement(selector).addEventListener('input', filterProducts),
  );

  findElement('.menu-toggle').addEventListener('click', () => {
    const navigation = findElement('.main-nav');
    const isOpen = navigation.classList.toggle('open');
    findElement('.menu-toggle').setAttribute('aria-expanded', isOpen);
  });

  findElement('.main-nav').addEventListener('click', (event) => {
    if (event.target.closest('a')) findElement('.main-nav').classList.remove('open');
  });

  findElement('#contact-form').addEventListener('submit', submitContactMessage);
  loadPublicWebsite();
}

initializePublicWebsite();
