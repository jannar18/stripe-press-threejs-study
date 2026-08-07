const texture = (name) => `/textures/stripe/${name}.webp`;
const substrate = (name) => texture(`shared_bump_${name}`);
const STANDARD_SUBSTRATE_GRAIN = 0.008;

function book({
  id, title, railTitle = title, author, price, purchaseUrl, description, thickness = 3.4,
  palette, diffuse, bump, base = 'buckram', foil, gloss, glitter,
  clothBump = 0.04, customBump = 0.07, foilStrength = foil ? 0.82 : 0,
  foilSpecular = 0.1, foilDetail = 0.5, foilEmissive = 0,
  glossStrength = gloss ? 0.28 : 0, glitterStrength = glitter ? 0.28 : 0,
  reflectiveness = 0.1, roughness = 0.68, brightness = 1, overlayStrength = 0.12,
  shadowLift = 0, lightFloor, gradeDark = '#000000', gradeLight = '#ffffff', gradeStrength = 0,
  foilViewStrength = 0.2,
}) {
  return {
    id, title, railTitle, author, price, purchaseUrl, description, thickness, palette,
    maps: {
      diffuse: texture(diffuse),
      diffuseOverlay: texture('shared_diffuse_overlay'),
      substrateHeight: substrate(base),
      customHeight: texture(bump),
      foil: foil ? texture(foil) : undefined,
      gloss: gloss ? texture(gloss) : undefined,
      glitter: glitter ? texture(glitter) : undefined,
    },
    surface: {
      clothBump: clothBump === 0 ? 0 : STANDARD_SUBSTRATE_GRAIN,
      customBump, foilStrength, foilSpecular, foilDetail, foilEmissive,
      glossStrength, glitterStrength, reflectiveness, roughness, brightness, overlayStrength, shadowLift, lightFloor,
      gradeDark, gradeLight, gradeStrength,
      foilViewStrength,
    },
  };
}

export const BOOKS = [
  book({
    id: 'poor-charlies-almanack', title: 'Poor Charlie’s Almanack: The Essential Wit and Wisdom of Charles T. Munger',
    railTitle: 'Poor Charlie’s Almanack', author: 'Edited by Peter D. Kaufman', price: '$30',
    purchaseUrl: 'https://bookshop.org/p/books/poor-charlie-s-almanack-the-essential-wit-and-wisdom-of-charles-t-munger-charles-t-munger/52a309f806d085b2?ean=9781953953230', thickness: 3.4,
    description: 'From the legendary vice-chairman of Berkshire Hathaway, lessons in investment strategy, philanthropy, and living a rational and ethical life.',
    palette: { color: '#18185E', foilColor: '#B8AD68', backgroundColor: '#C1B676', coverColor: '#1D1D62' },
    diffuse: 'PCA_diffuse', bump: 'PCA_bump', base: 'none', foil: 'PCA_foil', glitter: 'shared_glitter',
    clothBump: -0.02, customBump: -0.04, foilStrength: 0.84, foilSpecular: 1.35, foilDetail: 3.2, glitterStrength: 0.08, reflectiveness: 0.78, roughness: 0.58, brightness: 1.14, overlayStrength: 0.02, lightFloor: 0.96, gradeDark: '#3b2f8c', gradeLight: '#f3efc8', gradeStrength: 0.86, foilViewStrength: 1.35,
  }),
  book({
    id: 'maintenance-part-one', title: 'Maintenance: Of Everything, Part One', railTitle: 'Maintenance',
    author: 'Stewart Brand', price: '$40', purchaseUrl: 'https://bookshop.org/p/books/maintenance-of-everything-part-one-stewart-brand/6bfbd17733d0374c', thickness: 3,
    description: 'An in-depth exploration of maintenance, and a powerful argument for its civilizational importance.',
    palette: { color: '#DFC78E', backgroundColor: '#6E665B', coverColor: '#6E665B' },
    diffuse: 'MOE_diffuse', bump: 'MOE_bump', foil: 'MOE_foil', clothBump: 0.025, customBump: 0.16, foilStrength: 0.6, foilSpecular: 1, foilDetail: 2.6, reflectiveness: 0.1, roughness: 0.76, brightness: 1.18, overlayStrength: 0.05,
  }),
  book({
    id: 'origins-of-efficiency', title: 'The Origins of Efficiency', author: 'Brian Potter', price: '$40',
    purchaseUrl: 'https://bookshop.org/p/books/the-origins-of-efficiency/21590569',
    description: 'An examination of how production processes—from penicillin to steel to semiconductors—get more efficient over time, and a powerful argument for efficiency as an underrated driver of progress.',
    palette: { color: '#D0D1D4', backgroundColor: '#0d121f', coverColor: '#0d121f' },
    diffuse: 'OOE_diffuse', bump: 'OOE_bump', base: 'paper', foil: 'OOE_foil', clothBump: 0.015, customBump: 0.1, foilStrength: 0.34, foilSpecular: 0.58, foilDetail: 1.5, reflectiveness: 0.8, roughness: 0.68, brightness: 1.08, overlayStrength: 0.05,
  }),
  book({
    id: 'scaling', title: 'The Scaling Era: An Oral History of AI, 2019–2025', railTitle: 'The Scaling Era',
    author: 'Dwarkesh Patel with Gavin Leech', price: '$35', purchaseUrl: 'https://bookshop.org/p/books/an-oral-history-of-the-scaling-era/94c88049d240f97b?ean=9781953953551&next=t',
    description: 'An inside view of the AI revolution, from the people and companies making it happen.',
    palette: { color: '#504F4F', backgroundColor: '#E2E2E2', coverColor: '#6D2B3F' },
    diffuse: 'SCALING_diffuse', bump: 'SCALING_bump', base: 'paper', foil: 'SCALING_foil', clothBump: 0.01, customBump: 0.08, foilStrength: 1.12, foilSpecular: -0.86, foilDetail: 1.8, foilEmissive: 0.5, reflectiveness: 0.82, roughness: 0.54, brightness: 1.24, overlayStrength: 0.01, shadowLift: 0.08, lightFloor: 1.06, gradeDark: '#94959a', gradeLight: '#fafafa', gradeStrength: 0.92, foilViewStrength: 0.72,
  }),
  book({
    id: 'boom', title: 'Boom: Bubbles and the End of Stagnation', railTitle: 'Boom',
    author: 'Byrne Hobart and Tobias Huber', price: '$35', purchaseUrl: 'https://bookshop.org/p/books/boom-bubbles-busts-and-bringing-about-the-great-acceleration/21029022',
    description: 'A timely investigation of the causes of technological and scientific stagnation, and a radical blueprint for accelerating innovation.',
    palette: { color: '#EBADCB', backgroundColor: '#4D1A28', coverColor: '#6D2B3F' },
    diffuse: 'BOOM_diffuse', bump: 'BOOM_bump', base: 'paper', foil: 'BOOM_foil', clothBump: 0.025, customBump: -0.035, foilStrength: 1.3, foilSpecular: -1.3, foilDetail: 0.8, foilEmissive: 0.14, reflectiveness: 0.6, roughness: 0.72, overlayStrength: 0.05,
  }),
  book({
    id: 'scaling-people', title: 'Scaling People: Tactics for Management and Company Building', railTitle: 'Scaling People',
    author: 'Claire Hughes Johnson', price: '$35', purchaseUrl: 'https://bookshop.org/p/books/scaling-people-a-tactical-guide-to-company-building/18750589?ean=9781953953216',
    description: 'From a Stripe and Google executive, a practical guide to company building and scaling the most important resource it has: its people.',
    palette: { color: '#dee6ff', backgroundColor: '#143199', coverColor: '#9a6e45' },
    diffuse: 'SP_diffuse', bump: 'SP_bump', base: 'paper', foil: 'SP_foil', gloss: 'SP_gloss', clothBump: 0.025, customBump: 0.04, foilStrength: 1.15, foilSpecular: 0.48, foilDetail: 2.4, foilEmissive: 0.12, glossStrength: 0.03, reflectiveness: 0.6, roughness: 0.6, brightness: 1.12, overlayStrength: 0.04, lightFloor: 0.72,
  }),
  book({
    id: 'pieces-of-the-action', title: 'Pieces of the Action', author: 'Vannevar Bush', price: '$24',
    purchaseUrl: 'https://bookshop.org/books/pieces-of-the-action/9781953953209',
    description: 'An inside account of one of the most innovative R&D ecosystems of the 20th century, from the man who was at the center of it all.',
    palette: { color: '#333032', backgroundColor: '#93935F', coverColor: '#231f20' },
    diffuse: 'POTA_diffuse', bump: 'POTA_bump', base: 'paper', foil: 'POTA_foil', gloss: 'POTA_gloss', clothBump: 0.04, customBump: 0.07, foilStrength: 0.9, foilSpecular: 0.6, foilDetail: 2, glossStrength: 0.05, reflectiveness: 0.2, roughness: 0.55,
  }),
  book({
    id: 'where-is-my-flying-car', title: 'Where Is My Flying Car?', author: 'J. Storrs Hall', price: '$24',
    purchaseUrl: 'https://bookshop.org/books/where-is-my-flying-car/9781953953186', thickness: 2.85,
    description: 'An impassioned account of technological stagnation that outlines a blueprint for a bolder future.',
    palette: { color: '#3D3D3D', backgroundColor: '#96DCED', coverColor: '#7F8181' },
    diffuse: 'WIMFC_diffuse', bump: 'WIMFC_bump', foil: 'WIMFC_foil', clothBump: 0.04, customBump: 0.1, foilStrength: 0.85, foilSpecular: 0.3, foilDetail: 1, reflectiveness: 0.1, roughness: 0.6,
  }),
  book({
    id: 'the-big-score', title: 'The Big Score: The Billion Dollar Story of Silicon Valley', railTitle: 'The Big Score',
    author: 'Michael S. Malone', price: '$24', purchaseUrl: 'https://bookshop.org/books/the-big-score-the-billion-dollar-story-of-silicon-valley/9781953953162',
    description: 'A panoramic history of Silicon Valley, from the birth of the semiconductor to the rise of the personal computer.',
    palette: { color: '#E48244', backgroundColor: '#442C25', coverColor: '#2C3344' },
    diffuse: 'TBS_diffuse', bump: 'TBS_bump', foil: 'TBS_foil', clothBump: 0.035, customBump: 0.05, foilStrength: 1.5, foilSpecular: 0.92, foilDetail: 3.8, foilEmissive: 0.18, reflectiveness: 0.38, roughness: 0.54, brightness: 1.14, overlayStrength: 0.035, lightFloor: 0.76, gradeDark: '#0c1525', gradeLight: '#dc8248', gradeStrength: 0.18,
  }),
  book({
    id: 'scientific-freedom', title: 'Scientific Freedom: The Elixir of Civilization', railTitle: 'Scientific Freedom',
    author: 'Donald W. Braben', price: '$23', purchaseUrl: 'https://bookshop.org/books/scientific-freedom-the-elixir-of-civilization/9780578675916', thickness: 2.4,
    description: 'A revolutionary and timely framework to find and support scientific innovation.',
    palette: { color: '#FF4445', backgroundColor: '#222222', coverColor: '#999C9F' },
    diffuse: 'SF_diffuse', bump: 'SF_bump', foil: 'SF_foil', clothBump: 0.03, customBump: 0.02, foilStrength: 1.5, foilSpecular: 0.6, foilDetail: 4, reflectiveness: 0.1, roughness: 0.56,
  }),
  book({
    id: 'working-in-public', title: 'Working in Public: The Making and Maintenance of Open Source Software', railTitle: 'Working in Public',
    author: 'Nadia Eghbal', price: '$22', purchaseUrl: 'https://bookshop.org/books/working-in-public-the-making-and-maintenance-of-open-source-software/9780578675862', thickness: 2.4,
    description: 'An inside look at modern open source software developers—and their influence on our online world.',
    palette: { color: '#0B1743', backgroundColor: '#FFB55E', coverColor: '#ED4B37' },
    diffuse: 'WIP_diffuse', bump: 'WIP_bump', clothBump: 0.04, customBump: 0.1, reflectiveness: 0.1, roughness: 0.61,
  }),
  book({
    id: 'the-art-of-doing-science-and-engineering', title: 'The Art of Doing Science and Engineering: Learning to Learn', railTitle: 'The Art of Doing Science and Engineering',
    author: 'Richard W. Hamming', price: '$35', purchaseUrl: 'https://bookshop.org/books/the-art-of-doing-science-and-engineering-learning-to-learn/9781732265172',
    description: 'A groundbreaking treatise by one of the great mathematicians of our time, who argues that highly effective thinking can be learned.',
    palette: { color: '#F9C350', backgroundColor: '#303328', coverColor: '#50514A' },
    diffuse: 'TADSE_diffuse', bump: 'TADSE_bump', foil: 'TADSE_foil', clothBump: 0.05, customBump: 0.1, foilStrength: 0.75, foilSpecular: 0.4, foilDetail: 1, reflectiveness: 0.1, roughness: 0.55,
  }),
  book({
    id: 'the-making-of-prince-of-persia', title: 'The Making of Prince of Persia: Journals 1985–1993', railTitle: 'The Making of Prince of Persia',
    author: 'Jordan Mechner', price: '$23', purchaseUrl: 'https://bookshop.org/books/the-making-of-prince-of-persia-journals-1985-1993/9780578627311',
    description: 'An illustrated and annotated edition of the journals kept by the iconic video game’s creator, offering an unvarnished look at the creative process.',
    palette: { color: '#EF9E40', backgroundColor: '#2328A0', coverColor: '#5460B0' },
    diffuse: 'POP_diffuse', bump: 'POP_bump', clothBump: 0.05, customBump: 0.1, reflectiveness: 0.03, roughness: 0.57,
  }),
  book({
    id: 'get-together', title: 'Get Together: How to Build a Community With Your People', railTitle: 'Get Together',
    author: 'Bailey Richardson, Kevin Huynh, and Kai Elmer Sotto', price: '$23', purchaseUrl: 'https://bookshop.org/books/get-together-how-to-build-a-community-with-your-people/9781732265196', thickness: 2.4,
    description: 'A practical and heartfelt guide to cultivating a community: people who come together over shared passions.',
    palette: { color: '#452121', backgroundColor: '#ff9e5a', backgroundGradient: 'linear-gradient(#ff815a, #ffaf5b, #ffdf5b)', coverColor: '#FFDF5E' },
    diffuse: 'GT_diffuse', bump: 'GT_bump', base: 'paper', foil: 'GT_foil', clothBump: 0.035, customBump: 0.07, foilStrength: 1, foilSpecular: -0.1, foilDetail: 1.5, foilEmissive: 0.22, reflectiveness: 0.1, roughness: 0.55, overlayStrength: 0,
  }),
  book({
    id: 'an-elegant-puzzle', title: 'An Elegant Puzzle: Systems of Engineering Management', railTitle: 'An Elegant Puzzle',
    author: 'Will Larson', price: '$35', purchaseUrl: 'https://bookshop.org/books/an-elegant-puzzle-systems-of-engineering-management/9781732265189',
    description: 'A guide to engineering management that helps leaders create organizations where engineers can thrive.',
    palette: { color: '#dbdbdb', backgroundColor: '#2F2F2F', coverColor: '#D7D7D7' },
    diffuse: 'AEP_diffuse', bump: 'AEP_bump', foil: 'AEP_foil', clothBump: 0.018, customBump: 0.035, foilStrength: 0.78, foilSpecular: 0.34, foilDetail: 1, reflectiveness: 0.08, roughness: 0.66, brightness: 0.96, overlayStrength: 0,
  }),
  book({
    id: 'the-revolt-of-the-public', title: 'The Revolt of the Public and the Crisis of Authority in the New Millennium', railTitle: 'The Revolt of the Public',
    author: 'Martin Gurri', price: '$35', purchaseUrl: 'https://bookshop.org/books/the-revolt-of-the-public-and-the-crisis-of-authority-in-the-new-millenium/9781732265141',
    description: 'How digital devices and a vast information sphere mobilized millions of ordinary people and transformed their relationship to institutional authority.',
    palette: { color: '#F366FF', backgroundColor: '#201E8E', coverColor: '#4756E5' },
    diffuse: 'ROTP_diffuse', bump: 'ROTP_bump', foil: 'ROTP_foil', clothBump: 0.05, customBump: 0.05, foilStrength: 1.2, foilSpecular: -0.3, foilDetail: 3, foilEmissive: 0.2, reflectiveness: 0.1, roughness: 0.56,
  }),
  book({
    id: 'stubborn-attachments', title: 'Stubborn Attachments: A Vision for a Society of Free, Prosperous, and Responsible Individuals', railTitle: 'Stubborn Attachments',
    author: 'Tyler Cowen', price: '$17', purchaseUrl: 'https://bookshop.org/books/stubborn-attachments-a-vision-for-a-society-of-free-prosperous-and-responsible-individuals/9781732265134', thickness: 2.4,
    description: 'The contemporary moral case for economic growth, and a road map for forward-looking, ambitious, and altruistic thinking.',
    palette: { color: '#222222', backgroundColor: '#FFA6A6', coverColor: '#F9DDE3' },
    diffuse: 'SA_diffuse', bump: 'SA_bump', foil: 'SA_foil', clothBump: 0.06, customBump: 0.3, foilStrength: 0.2, foilSpecular: 0.35, foilDetail: 4, reflectiveness: 0.1, roughness: 0.53,
  }),
  book({
    id: 'the-dream-machine', title: 'The Dream Machine', author: 'M. Mitchell Waldrop', price: '$22',
    purchaseUrl: 'https://bookshop.org/books/the-dream-machine-9781732265110/9781732265110',
    description: 'A biography of J. C. R. Licklider, the visionary who inspired the work that led to the internet and shifted our understanding of computers.',
    palette: { color: '#222222', backgroundColor: '#cad9e5', backgroundGradient: 'linear-gradient(#e7d4e5,#cad9e5,#eeebcc,#e9d8e3,#dbd4ed)', coverColor: '#FBE1DF' },
    diffuse: 'TDM_diffuse', bump: 'TDM_bump', foil: 'TDM_foil', clothBump: 0.03, customBump: 0.075, foilStrength: 0.8, foilSpecular: -0.25, foilDetail: 1, foilEmissive: 0.16, reflectiveness: 0.3, roughness: 0.58, overlayStrength: 0.05,
  }),
  book({
    id: 'high-growth-handbook', title: 'High Growth Handbook: Scaling Startups from 10 to 10,000 People', railTitle: 'High Growth Handbook',
    author: 'Elad Gil', price: '$20', purchaseUrl: 'https://bookshop.org/books/high-growth-handbook-scaling-startups-from-10-to-10-000-people/9781732265103',
    description: 'The playbook for turning a startup into a unicorn and navigating the most complex challenges in high-growth environments.',
    palette: { color: '#0AEB9A', backgroundColor: '#353f54', coverColor: '#262D3A' },
    diffuse: 'HGH_diffuse', bump: 'HGH_bump', clothBump: 0.05, customBump: 0.3, reflectiveness: 0.1, roughness: 0.56,
  }),
];

export const BOOK_BY_ID = new Map(BOOKS.map((item) => [item.id, item]));
