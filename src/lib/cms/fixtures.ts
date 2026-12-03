// Demo content used when no Firebase credentials are configured, so the site
// can be built and previewed locally. Shapes match the real CMS exactly.

import type { Locale } from '~/i18n/config';
import type {
  BlogPost,
  Category,
  CmsSource,
  Course,
  CourseSummary,
  CustomOffer,
  LandingImage,
  Partner,
  Review,
  TeamMember,
} from './types';
import { isLightLogo } from './logoTone';

// Demo copy exists in en/pt; other locales fall back to English, like Firestore locale docs.
type L<T> = { en: T } & Partial<Record<Locale, T>>;
const pick = <T>(value: L<T>, locale: Locale): T => value[locale] ?? value.en;
const photo = (seed: string, w = 1600, h = 1067) => `https://picsum.photos/seed/ar-${seed}/${w}/${h}`;
const text = (value: string) => [{ type: 'text' as const, value }];

const assets: Record<string, L<string>> = {
  'landingpage-title': {
    en: 'Algarve beyond the beaches',
    pt: 'Algarve para além das praias',
  },
  'head-title': {
    en: 'AlgarvianRoots — Ecotourism experiences in the Algarve',
    pt: 'AlgarvianRoots — Experiências de ecoturismo no Algarve',
  },
  'head-description': {
    en: 'Hikes, workshops and birdwatching with local guides in the inland Algarve. Small groups, real people, authentic places.',
    pt: 'Caminhadas, workshops e observação de aves com guias locais no Algarve interior. Grupos pequenos, pessoas reais, lugares autênticos.',
  },
  offers: { en: 'What we offer', pt: 'O que oferecemos' },
  'find-more': { en: 'Meet the team', pt: 'Conheça a equipa' },
};

const aboutUs: L<[string, string]> = {
  en: [
    'Rooted in the Algarve',
    'We are a small team of locals from Silves who grew up between the serra and the sea. We share the Algarve we love — the cork forests, the potters, the riverside villages and the birds of the Ria — in small groups, at a slow pace, with the people who keep these traditions alive.',
  ],
  pt: [
    'Com raízes no Algarve',
    'Somos uma pequena equipa de Silves que cresceu entre a serra e o mar. Partilhamos o Algarve que amamos — os montados de sobro, os oleiros, as aldeias ribeirinhas e as aves da Ria — em grupos pequenos, ao ritmo certo, com as pessoas que mantêm estas tradições vivas.',
  ],
};

const categories: Array<Omit<Category, 'name'> & { name: L<string> }> = [
  { id: 'cat-hikes', custom_id: 'hikes', priority: 0, image: photo('hikes'), name: { en: 'Guided hikes', pt: 'Caminhadas guiadas' } },
  { id: 'cat-workshops', custom_id: 'workshops', priority: 1, image: photo('pottery'), name: { en: 'Craft workshops', pt: 'Workshops de artesanato' } },
  { id: 'cat-birds', custom_id: 'birdwatching', priority: 2, image: photo('birds'), name: { en: 'Birdwatching', pt: 'Observação de aves' } },
  { id: 'cat-food', custom_id: 'food', priority: 3, image: photo('food'), name: { en: 'Food & wine', pt: 'Gastronomia e vinho' } },
  { id: 'cat-transport', custom_id: 'transportation', priority: 4, image: photo('van'), name: { en: 'Private transfers', pt: 'Transferes privados' } },
  { id: 'cat-tailormade', custom_id: 'tailormade', priority: 5, image: photo('tailor'), name: { en: 'Tailor-made trips', pt: 'Viagens à medida' } },
];

type CourseFixture = Omit<CourseSummary, 'title' | 'hidden' | 'priceOnRequest'> & {
  priceOnRequest?: boolean;
  title: L<string>;
  lead: L<string>;
  description: L<string>;
};

const courses: CourseFixture[] = [
  {
    id: 'c1', custom_id: 'monchique-summit-hike', categoryId: 'cat-hikes', color: 'green', price: 45, priority: 10, image: photo('monchique'),
    title: { en: 'Monchique summit hike', pt: 'Caminhada ao cume da Fóia' },
    lead: { en: 'Cork oaks, chestnut groves and the highest view in the Algarve', pt: 'Sobreiros, castanheiros e a vista mais alta do Algarve' },
    description: {
      en: 'A half-day walk through the **Serra de Monchique**, from village terraces to the Fóia summit.\n\nWe stop for medronho tasting with a local producer and finish with a picnic of regional products.',
      pt: 'Meio dia a caminhar pela **Serra de Monchique**, dos socalcos da aldeia até ao cume da Fóia.\n\nParamos para uma prova de medronho com um produtor local e terminamos com um piquenique de produtos regionais.',
    },
  },
  {
    id: 'c2', custom_id: 'arade-river-walk', categoryId: 'cat-hikes', color: 'blue', price: 35, priority: 8, image: photo('river'),
    title: { en: 'Arade river walk', pt: 'Passeio no rio Arade' },
    lead: { en: 'Orange groves and Moorish history along the river to Silves', pt: 'Laranjais e história moura ao longo do rio até Silves' },
    description: {
      en: 'An easy riverside walk into Silves, the old Moorish capital, with stories of the river trade.',
      pt: 'Um passeio fácil junto ao rio até Silves, a antiga capital moura, com histórias do comércio fluvial.',
    },
  },
  {
    id: 'c3', custom_id: 'pottery-workshop', categoryId: 'cat-workshops', color: 'brown', price: 60, priority: 9, image: photo('clay'),
    title: { en: 'Traditional pottery workshop', pt: 'Workshop de olaria tradicional' },
    lead: { en: 'Shape clay with a master potter in Porches', pt: 'Molde barro com um mestre oleiro em Porches' },
    description: {
      en: 'Learn to throw on the wheel and paint in the Algarvian style. Your piece is fired and shipped home.',
      pt: 'Aprenda a trabalhar na roda e a pintar ao estilo algarvio. A sua peça é cozida e enviada para casa.',
    },
  },
  {
    id: 'c4', custom_id: 'basket-weaving', categoryId: 'cat-workshops', color: 'yellow', price: 40, priority: 5, image: photo('basket'),
    title: { en: 'Palm basket weaving', pt: 'Empreita de palma' },
    lead: { en: 'An ancient craft from the barrocal, taught by the women who keep it alive', pt: 'Um ofício antigo do barrocal, ensinado por quem o mantém vivo' },
    description: { en: 'Weave your own palm-leaf piece with local artisans.', pt: 'Teça a sua própria peça em palma com artesãs locais.' },
  },
  {
    id: 'c5', custom_id: 'ria-formosa-birds', categoryId: 'cat-birds', color: 'blue', price: 55, priority: 7, image: photo('flamingo'),
    title: { en: 'Ria Formosa birdwatching', pt: 'Aves da Ria Formosa' },
    lead: { en: 'Flamingos, spoonbills and the purple swamphen', pt: 'Flamingos, colhereiros e o caimão' },
    description: { en: 'A morning in the lagoon with an ornithologist, binoculars and scope included.', pt: 'Uma manhã na lagoa com um ornitólogo, binóculos e telescópio incluídos.' },
  },
  {
    id: 'c6', custom_id: 'wine-and-cheese', categoryId: 'cat-food', color: 'yellow-darker', price: 50, priceOnRequest: true, priority: 6, image: photo('wine'),
    title: { en: 'Wine & goat cheese afternoon', pt: 'Tarde de vinho e queijo de cabra' },
    lead: { en: 'Small family wineries and a shepherd in the serra', pt: 'Pequenas adegas familiares e um pastor na serra' },
    description: { en: 'Taste natural wines and fresh cheese where they are made.', pt: 'Prove vinhos naturais e queijo fresco onde são feitos.' },
  },
];

const fullCourse = (c: CourseFixture, locale: Locale): Course => ({
  id: c.id,
  custom_id: c.custom_id,
  categoryId: c.categoryId,
  color: c.color,
  price: c.priceOnRequest ? null : c.price,
  priceOnRequest: c.priceOnRequest ?? false,
  priority: c.priority,
  image: c.image,
  title: pick(c.title, locale),
  hidden: false,
  meta_description: pick(c.lead, locale),
  meta_tags: ['Algarve', 'ecotourism'],
  main_description: { label: pick(c.lead, locale), text: pick(c.description, locale) },
  images: [1, 2, 3, 4, 5].map(i => photo(`${c.custom_id}-${i}`)),
  video: '',
  bar: '',
  map_image: photo(`${c.custom_id}-map`, 1200, 900),
  pluralo_id: c.priority > 7 ? '8da0695e41db15e' : '',
  show_pluralo: c.priority > 7,
  show_whatsapp: true,
  info: [
    { type: 'text', value: locale === 'pt' ? 'Duração: 4 horas' : 'Duration: 4 hours' },
    { type: 'text', value: locale === 'pt' ? 'Grupo: até 8 pessoas' : 'Group: up to 8 people' },
    { type: 'small_text', value: locale === 'pt' ? 'Ponto de encontro em Silves' : 'Meeting point in Silves' },
    { type: 'hyperlink', value: { label: 'Google Maps', url: 'https://maps.google.com/?q=Silves' } },
  ],
  booking_highlights: [
    { icon: 'users', text: locale === 'pt' ? 'Grupo pequeno · 2–8 pessoas' : 'Small group · 2–8 people' },
    { icon: 'compass', text: locale === 'pt' ? 'Guia local · natureza e património' : 'Local guide · nature & heritage' },
    { icon: 'check', text: locale === 'pt' ? 'Cancelamento gratuito até 48h antes' : 'Free cancellation up to 48h before' },
  ],
  collapsed_section: [
    {
      title: locale === 'pt' ? 'O que está incluído' : "What's included",
      text: locale === 'pt' ? '- Guia local\n- Seguro\n- Lanche regional' : '- Local guide\n- Insurance\n- Regional snack',
    },
    {
      title: locale === 'pt' ? 'O que levar' : 'What to bring',
      text: locale === 'pt' ? 'Calçado confortável, água e protetor solar.' : 'Comfortable shoes, water and sunscreen.',
    },
    {
      title: locale === 'pt' ? 'Cancelamento' : 'Cancellation',
      text: locale === 'pt' ? 'Cancelamento gratuito até 24h antes.' : 'Free cancellation up to 24h before.',
    },
  ],
  map_view: [
    { title: locale === 'pt' ? 'Partida' : 'Start', rows: [{ text: locale === 'pt' ? 'Encontro na praça de Silves, 9h00' : 'Meet at Silves square, 9:00', images: [] }] },
    { title: locale === 'pt' ? 'Percurso' : 'Route', rows: [{ text: '8 km · 300 m D+', images: [] }] },
  ],
  full_itinerary: [
    { title: locale === 'pt' ? 'Silves e o rio Arade' : 'Silves and the Arade river', rows: [{ text: locale === 'pt' ? '**09:00** Boas-vindas e café na praça' : '**09:00** Welcome coffee in the square', images: [] }, { text: locale === 'pt' ? '**10:00** Início do percurso pelos laranjais' : '**10:00** Walk out through the orange groves', images: [] }] },
    { title: locale === 'pt' ? 'Para a serra' : 'Into the serra', rows: [{ text: locale === 'pt' ? 'Subida suave entre sobreiros e medronheiros' : 'A gentle climb through cork oaks and strawberry trees', images: [] }] },
    { title: locale === 'pt' ? 'Piquenique e regresso' : 'Picnic and return', rows: [{ text: locale === 'pt' ? 'Piquenique com produtos locais e regresso a Silves' : 'Picnic with local products, then back to Silves', images: [] }] },
  ],
});

const offers: Array<{ id: string; custom_id: string; categoryId: string; color: CustomOffer['color']; t: L<Omit<CustomOffer, 'id' | 'custom_id' | 'slug' | 'categoryId' | 'color' | 'video' | 'images'>> }> = [
  {
    id: 'o1', custom_id: 'transportation', categoryId: 'cat-transport', color: 'blue',
    t: {
      en: { name: 'Private transfers', title: 'Private transfers', description: 'Airport pickups and day trips in comfortable vans', mainDescription: 'We pick you up at **Faro airport** or your hotel and take you anywhere in the Algarve, with a local driver who knows the back roads.', sectionTitle: 'What we offer', features: ['Faro & Lisbon airport transfers', 'Day trips with stops on request', 'Child seats available', 'Fixed prices, no surprises'] },
      pt: { name: 'Transferes privados', title: 'Transferes privados', description: 'Recolhas no aeroporto e passeios em carrinhas confortáveis', mainDescription: 'Recolhemos no **aeroporto de Faro** ou no seu hotel e levamo-lo a qualquer ponto do Algarve, com um motorista local que conhece os caminhos.', sectionTitle: 'O que oferecemos', features: ['Transferes de/para Faro e Lisboa', 'Passeios com paragens a pedido', 'Cadeiras de criança disponíveis', 'Preços fixos, sem surpresas'] },
    },
  },
  {
    id: 'o2', custom_id: 'tailormade', categoryId: 'cat-tailormade', color: 'green',
    t: {
      en: { name: 'Tailor-made trips', title: 'Tailor-made trips', description: 'Your Algarve, designed around you', mainDescription: 'Tell us what you love and we build a multi-day plan with experiences, stays and transport.', sectionTitle: 'How it works', features: ['Free first consultation', 'Hand-picked local stays', 'One contact for the whole trip'] },
      pt: { name: 'Viagens à medida', title: 'Viagens à medida', description: 'O seu Algarve, desenhado para si', mainDescription: 'Diga-nos o que gosta e criamos um plano de vários dias com experiências, alojamento e transporte.', sectionTitle: 'Como funciona', features: ['Primeira consulta gratuita', 'Alojamentos locais escolhidos a dedo', 'Um só contacto para toda a viagem'] },
    },
  },
];

const reviews: Array<Omit<Review, 'text'> & { text: L<string>; courses: string[]; offers: string[] }> = [
  { id: 'r1', name: 'Claire Martin', location: 'Lyon, France', rating: 5, date: '2026-09-14', avatar: 'CM', priority: 2, courses: ['c1'], offers: [], text: { en: 'The best day of our holiday. Our guide knew every tree and every family along the way.', pt: 'O melhor dia das nossas férias. O guia conhecia cada árvore e cada família pelo caminho.' } },
  { id: 'r2', name: 'Tom Becker', location: 'Hamburg, Germany', rating: 5, date: '2026-08-02', avatar: 'TB', priority: 1, courses: ['c3'], offers: [], text: { en: 'Getting my hands in clay with a real master potter was unforgettable. Small group, lots of laughs.', pt: 'Pôr as mãos no barro com um verdadeiro mestre oleiro foi inesquecível. Grupo pequeno, muitas gargalhadas.' } },
  { id: 'r3', name: 'Sofia Almeida', location: 'Porto, Portugal', rating: 5, date: '2026-07-21', avatar: 'SA', priority: 0, courses: ['c5'], offers: [], text: { en: 'We saw flamingos, spoonbills and even a purple swamphen. Patient, passionate guide.', pt: 'Vimos flamingos, colhereiros e até um caimão. Guia paciente e apaixonado.' } },
  { id: 'r4', name: 'James Walker', location: 'Bristol, UK', rating: 4, date: '2026-06-30', avatar: 'JW', priority: 0, courses: [], offers: ['o1'], text: { en: 'Punctual, friendly and full of tips for the rest of our trip.', pt: 'Pontual, simpático e cheio de dicas para o resto da viagem.' } },
];

const blog: Array<Omit<BlogPost, 'title' | 'excerpt' | 'content' | 'metaDescription'> & { t: L<Pick<BlogPost, 'title' | 'excerpt' | 'content'>> }> = [
  { id: 'b1', featuredImage: photo('almond'), author: 'AlgarvianRoots', publishDate: '2026-10-12T09:00:00.000Z', categories: ['guides'], tags: ['spring'], link: '', t: {
    en: { title: 'When the almond trees bloom', excerpt: 'Why late January is the secret season in the inland Algarve.', content: '## A white winter\n\nLegend says a Moorish king planted almond trees so his Nordic bride could see snow.\n\n- Best walks: Alte, Querença\n- Best time: late January to mid February' },
    pt: { title: 'Quando as amendoeiras florescem', excerpt: 'Porque é que o fim de janeiro é a estação secreta do Algarve interior.', content: '## Um inverno branco\n\nDiz a lenda que um rei mouro plantou amendoeiras para a sua noiva nórdica ver neve.\n\n- Melhores passeios: Alte, Querença\n- Melhor altura: fim de janeiro a meados de fevereiro' },
  } },
  { id: 'b2', featuredImage: photo('market'), author: 'AlgarvianRoots', publishDate: '2026-09-03T09:00:00.000Z', categories: ['news', 'press_trip'], tags: [], link: '', t: {
    en: { title: 'Our new pottery partner in Porches', excerpt: 'Meet the family that has shaped Algarvian clay for four generations.', content: 'Four generations of potters, one kiln, and a lot of patience.' },
    pt: { title: 'O nosso novo parceiro de olaria em Porches', excerpt: 'Conheça a família que molda o barro algarvio há quatro gerações.', content: 'Quatro gerações de oleiros, um forno e muita paciência.' },
  } },
  { id: 'b3', featuredImage: photo('cliffs'), author: 'AlgarvianRoots', publishDate: '2026-07-18T09:00:00.000Z', categories: ['events', 'fam_trip'], tags: [], link: '', t: {
    en: { title: 'Summer nights in Silves', excerpt: 'The medieval fair is back — here is how to enjoy it like a local.', content: 'Every August the castle comes alive.' },
    pt: { title: 'Noites de verão em Silves', excerpt: 'A feira medieval está de volta — saiba como a aproveitar como um local.', content: 'Todos os agostos o castelo ganha vida.' },
  } },
];

const team: Array<Omit<TeamMember, 'role' | 'bio' | 'description'> & { role: L<string>; bio: L<string> }> = [
  { id: 't1', name: 'Francisco', order: 0, image: photo('francisco', 800, 1000), linkedin: '', role: { en: 'Founder & guide', pt: 'Fundador e guia' }, bio: { en: 'Born in Silves, biologist and storyteller.', pt: 'Nascido em Silves, biólogo e contador de histórias.' } },
  { id: 't2', name: 'Marta', order: 1, image: photo('marta', 800, 1000), linkedin: '', role: { en: 'Experiences & bookings', pt: 'Experiências e reservas' }, bio: { en: 'Connects travellers with the right local hosts.', pt: 'Liga os viajantes aos anfitriões locais certos.' } },
  { id: 't3', name: 'João', order: 2, image: photo('joao', 800, 1000), linkedin: '', role: { en: 'Nature guide', pt: 'Guia de natureza' }, bio: { en: 'Birder since he could walk.', pt: 'Observa aves desde que aprendeu a andar.' } },
];

const partners: Omit<Partner, 'light'>[] = [
  { id: 'p1', name: 'Visit Portugal', image: '/VisitPortugal.png', url: 'https://www.visitportugal.com', priority: 0 },
  { id: 'p2', name: 'Portugal 2030', image: '/pt2030.png', url: '', priority: 1 },
  { id: 'p3', name: 'Portugal 2020', image: '/pt2020.png', url: '', priority: 2 },
];

const landing: Array<Omit<LandingImage, 'title' | 'description'> & { title: L<string> }> = [
  { id: 'l1', image: photo('coast', 1400, 1750), priority: 0, title: { en: 'Benagil coast', pt: 'Costa de Benagil' } },
  { id: 'l2', image: photo('serra', 1400, 1750), priority: 1, title: { en: 'Serra do Caldeirão', pt: 'Serra do Caldeirão' } },
  { id: 'l3', image: photo('village', 1400, 1750), priority: 2, title: { en: 'Alte village', pt: 'Aldeia de Alte' } },
  { id: 'l4', image: photo('salt', 1400, 1750), priority: 3, title: { en: 'Castro Marim salt pans', pt: 'Salinas de Castro Marim' } },
  { id: 'l5', image: photo('cork', 1400, 1750), priority: 4, title: { en: 'Cork harvest', pt: 'Descortiçamento' } },
];

const reviewOut = (r: (typeof reviews)[number], locale: Locale): Review => ({ ...r, text: pick(r.text, locale) });

export const fixtureSource: CmsSource = {
  getAssetContent: async (customId, locale) => {
    if (customId === 'about-us') return pick(aboutUs, locale).map(value => ({ type: 'text' as const, value }));
    return assets[customId] ? text(pick(assets[customId], locale)) : [];
  },
  getAssetImages: async () => [],
  getCategories: async locale => categories.map(c => ({ ...c, name: pick(c.name, locale) })),
  getCourses: async locale => courses.map(c => ({ ...fullCourse(c, locale) })),
  getCourse: async (customId, locale) => {
    const c = courses.find(c => c.custom_id === customId);
    return c ? fullCourse(c, locale) : null;
  },
  getCustomOffers: async () =>
    offers.map(o => ({ id: o.id, custom_id: o.custom_id, slug: o.custom_id.replace(/_/g, '-'), categoryId: o.categoryId })),
  getCustomOffer: async (slug, locale) => {
    const o = offers.find(o => o.custom_id.replace(/_/g, '-') === slug);
    if (!o) return null;
    return {
      id: o.id, custom_id: o.custom_id, slug, categoryId: o.categoryId, color: o.color, video: '',
      images: [1, 2, 3, 4].map(i => photo(`${o.custom_id}-${i}`)),
      ...pick(o.t, locale),
    };
  },
  getLandingImages: async locale => landing.map(l => ({ ...l, title: pick(l.title, locale), description: '' })),
  getReviews: async locale => reviews.map(r => reviewOut(r, locale)),
  getReviewsByCourse: async (customId, locale) => {
    const course = courses.find(c => c.custom_id === customId);
    return reviews.filter(r => course && r.courses.includes(course.id)).map(r => reviewOut(r, locale));
  },
  getReviewsByOffer: async (customId, locale) => {
    const offer = offers.find(o => o.custom_id === customId);
    return reviews.filter(r => offer && r.offers.includes(offer.id)).map(r => reviewOut(r, locale));
  },
  getBlogPosts: async locale => blog.map(({ t, ...b }) => ({ ...b, ...pick(t, locale), metaDescription: pick(t, locale).excerpt })),
  getTeam: async locale => team.map(m => ({ ...m, role: pick(m.role, locale), bio: pick(m.bio, locale), description: '' })),
  // Empty -> TrustStrip shows its built-in items.
  getTrustItems: async () => [],
  getPartners: async () => Promise.all(partners.map(async p => ({ ...p, light: await isLightLogo(p.image) }))),
};
