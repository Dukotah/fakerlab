// corpus.js — the word banks the faker draws from. Deliberately large and
// locale-aware so regenerating hundreds of rows does not visibly recycle the
// same few dozen names. All plain data, no logic. Everything here is generic,
// public-domain-style vocabulary (no real, identifiable people).
//
// Names are tagged by gender (male / female) so that a downstream email or
// username derived from a name stays coherent with that name. Each locale pack
// bundles its own first/last names, cities, states/regions, street names and a
// phone format so non-US output actually looks non-US.

// ── Locale packs ─────────────────────────────────────────────────────────────
// A locale pack is pure data:
//   firstNamesMale, firstNamesFemale : string[]
//   lastNames                        : string[]
//   cities                           : string[]
//   states                           : [code, name][]   (may be empty)
//   streetNames                      : string[]
//   streetSuffix                     : string[]
//   country                          : string
//   phone(rng)-shaped format is handled in fields.js via `phoneFormat`

export const LOCALES = {
  'en-US': {
    label: 'English (US)',
    country: 'United States',
    phoneFormat: 'us',
    firstNamesMale: [
      'Liam', 'Noah', 'Ethan', 'Lucas', 'Mason', 'Leo', 'James', 'Elijah',
      'Aiden', 'Diego', 'Omar', 'Marco', 'Tariq', 'Nikolai', 'Ravi', 'Mateo',
      'Bjorn', 'Dmitri', 'Henry', 'Oscar', 'Julian', 'Caleb', 'Nathan', 'Isaac',
      'Owen', 'Samuel', 'Gabriel', 'Adrian', 'Miles', 'Theo', 'Felix', 'Hugo',
      'Xavier', 'Malik', 'Andre', 'Victor', 'Simon', 'Elias', 'Roman', 'Dante',
      'Kian', 'Reza', 'Cyrus', 'Nadir', 'Sven', 'Aldo', 'Bruno', 'Cole',
    ],
    firstNamesFemale: [
      'Ava', 'Mia', 'Emma', 'Olivia', 'Sofia', 'Isabella', 'Amelia', 'Zoe',
      'Harper', 'Nora', 'Priya', 'Fatima', 'Ines', 'Hana', 'Yuki', 'Sana',
      'Lena', 'Chloe', 'Elena', 'Aisha', 'Camila', 'Nadia', 'Layla', 'Ruby',
      'Iris', 'Maya', 'Clara', 'Vera', 'Alba', 'Freya', 'Nina', 'Talia',
      'Esme', 'Leila', 'Zara', 'Mila', 'Anaya', 'Rosa', 'Delia', 'Sasha',
      'Lucia', 'Farah', 'Amara', 'Noor', 'Sienna', 'Thea', 'Wren', 'Juno',
    ],
    lastNames: [
      'Reyes', 'Nguyen', 'Kim', 'Patel', 'Silva', 'Andersen', 'Okafor', 'Rossi',
      'Fischer', 'Kowalski', 'Tanaka', 'Haddad', 'Novak', 'Costa', 'Weber',
      'Moreau', 'Ibrahim', 'Larsen', 'Bauer', 'Santos', 'Volkov', 'Mendez',
      'Cohen', 'Sato', 'Dubois', 'Hansen', 'Bianchi', 'Yilmaz', 'Marino',
      'Sharma', 'Petrov', 'Lindqvist', 'Osei', 'Fontaine', 'Nakamura',
      'Johnson', 'Garcia', 'Martinez', 'Robinson', 'Clarke', 'Adeyemi',
      'Delgado', 'Fitzgerald', 'Kaur', 'Nowak', 'Romero', 'Vargas', 'Whitfield',
      'Bennett', 'Carrington', 'Donovan', 'Ellsworth', 'Fairbanks', 'Holloway',
    ],
    cities: [
      'Portland', 'Austin', 'Denver', 'Madison', 'Boulder', 'Asheville',
      'Raleigh', 'Bend', 'Missoula', 'Burlington', 'Fort Collins', 'Santa Fe',
      'Ann Arbor', 'Boise', 'Chattanooga', 'Savannah', 'Bozeman', 'Sedona',
      'Providence', 'Spokane', 'Tacoma', 'Boca Raton', 'Naperville', 'Eugene',
      'Flagstaff', 'Duluth', 'Lincoln', 'Wichita', 'Fresno', 'Tulsa',
    ],
    states: [
      ['CA', 'California'], ['NY', 'New York'], ['TX', 'Texas'], ['OR', 'Oregon'],
      ['WA', 'Washington'], ['CO', 'Colorado'], ['MA', 'Massachusetts'],
      ['IL', 'Illinois'], ['FL', 'Florida'], ['NC', 'North Carolina'],
      ['AZ', 'Arizona'], ['MT', 'Montana'], ['VT', 'Vermont'], ['GA', 'Georgia'],
      ['MN', 'Minnesota'], ['OH', 'Ohio'], ['MI', 'Michigan'], ['PA', 'Pennsylvania'],
    ],
    streetNames: [
      'Maple', 'Oak', 'Cedar', 'Elm', 'Pine', 'Birch', 'Willow', 'Aspen',
      'Chestnut', 'Sycamore', 'Juniper', 'Magnolia', 'Linden', 'Poplar', 'Hazel',
      'Sunset', 'Lakeview', 'Ridgeway', 'Meadow', 'Highland', 'Riverside',
      'Franklin', 'Jefferson', 'Madison', 'Chestnut', 'Winter', 'Union',
    ],
    streetSuffix: ['St', 'Ave', 'Blvd', 'Ln', 'Rd', 'Way', 'Ct', 'Dr'],
  },

  'en-GB': {
    label: 'English (UK)',
    country: 'United Kingdom',
    phoneFormat: 'uk',
    firstNamesMale: [
      'Oliver', 'George', 'Harry', 'Jack', 'Charlie', 'Thomas', 'Oscar',
      'William', 'Henry', 'Freddie', 'Archie', 'Alfie', 'Theo', 'Arthur',
      'Edward', 'Alexander', 'Louie', 'Hugo', 'Rory', 'Finlay', 'Callum',
      'Reuben', 'Sonny', 'Reggie', 'Elliot', 'Nathaniel', 'Rupert', 'Sebastian',
    ],
    firstNamesFemale: [
      'Olivia', 'Amelia', 'Isla', 'Ava', 'Emily', 'Grace', 'Poppy', 'Ella',
      'Sophie', 'Freya', 'Lily', 'Willow', 'Isabelle', 'Florence', 'Evie',
      'Charlotte', 'Elsie', 'Daisy', 'Rosie', 'Maisie', 'Matilda', 'Imogen',
      'Beatrice', 'Harriet', 'Martha', 'Nancy', 'Penelope', 'Delilah',
    ],
    lastNames: [
      'Smith', 'Jones', 'Taylor', 'Brown', 'Williams', 'Wilson', 'Davies',
      'Evans', 'Thomas', 'Roberts', 'Walker', 'Wright', 'Thompson', 'White',
      'Hughes', 'Green', 'Hall', 'Wood', 'Harris', 'Clarke', 'Jackson',
      'Wells', 'Baker', 'Turner', 'Fletcher', 'Hunt', 'Chapman', 'Middleton',
      'Ashworth', 'Blackwood', 'Cavendish', 'Pemberton', 'Radcliffe', 'Sinclair',
    ],
    cities: [
      'London', 'Manchester', 'Bristol', 'Leeds', 'Sheffield', 'Liverpool',
      'Edinburgh', 'Glasgow', 'Cardiff', 'Nottingham', 'Newcastle', 'Brighton',
      'Cambridge', 'Oxford', 'York', 'Bath', 'Durham', 'Exeter', 'Norwich',
      'Reading', 'Plymouth', 'Southampton', 'Leicester', 'Coventry',
    ],
    states: [
      ['ENG', 'England'], ['SCT', 'Scotland'], ['WLS', 'Wales'],
      ['NIR', 'Northern Ireland'],
    ],
    streetNames: [
      'High', 'Church', 'Station', 'Victoria', 'King', 'Queen', 'Mill',
      'Park', 'Kingsway', 'Albert', 'George', 'Windsor', 'Grange', 'Manor',
      'Abbey', 'Rectory', 'Meadow', 'Elmswood', 'Bramble', 'Ashfield',
    ],
    streetSuffix: ['Street', 'Road', 'Lane', 'Avenue', 'Close', 'Way', 'Gardens', 'Terrace'],
  },

  'de': {
    label: 'German',
    country: 'Germany',
    phoneFormat: 'de',
    firstNamesMale: [
      'Lukas', 'Leon', 'Felix', 'Maximilian', 'Paul', 'Jonas', 'Elias',
      'Noah', 'Ben', 'Finn', 'Luis', 'Emil', 'Anton', 'Oskar', 'Moritz',
      'Jakob', 'Julian', 'David', 'Matteo', 'Henri', 'Theo', 'Erik',
      'Fabian', 'Sebastian', 'Tobias', 'Florian', 'Niklas', 'Simon',
    ],
    firstNamesFemale: [
      'Emma', 'Mia', 'Hannah', 'Sofia', 'Lea', 'Lena', 'Marie', 'Lina',
      'Anna', 'Emilia', 'Clara', 'Ida', 'Frieda', 'Johanna', 'Charlotte',
      'Greta', 'Paula', 'Luisa', 'Elena', 'Amelie', 'Nele', 'Mathilda',
      'Josephine', 'Antonia', 'Helena', 'Theresa', 'Katharina', 'Franziska',
    ],
    lastNames: [
      'Müller', 'Schmidt', 'Schneider', 'Fischer', 'Weber', 'Meyer', 'Wagner',
      'Becker', 'Schulz', 'Hoffmann', 'Koch', 'Bauer', 'Richter', 'Klein',
      'Wolf', 'Schröder', 'Neumann', 'Braun', 'Zimmermann', 'Krüger', 'Hartmann',
      'Lange', 'Werner', 'Krause', 'Lehmann', 'Schmitt', 'Meier', 'Frank',
      'Vogel', 'Friedrich', 'Keller', 'Günther', 'Berger', 'Winkler',
    ],
    cities: [
      'Berlin', 'Hamburg', 'München', 'Köln', 'Frankfurt', 'Stuttgart',
      'Düsseldorf', 'Leipzig', 'Dresden', 'Hannover', 'Nürnberg', 'Bremen',
      'Bonn', 'Münster', 'Freiburg', 'Heidelberg', 'Mainz', 'Augsburg',
      'Kiel', 'Rostock', 'Erfurt', 'Regensburg', 'Würzburg', 'Lübeck',
    ],
    states: [
      ['BY', 'Bayern'], ['BW', 'Baden-Württemberg'], ['NW', 'Nordrhein-Westfalen'],
      ['HE', 'Hessen'], ['SN', 'Sachsen'], ['BE', 'Berlin'], ['HH', 'Hamburg'],
      ['NI', 'Niedersachsen'], ['RP', 'Rheinland-Pfalz'], ['TH', 'Thüringen'],
    ],
    streetNames: [
      'Haupt', 'Bahnhof', 'Garten', 'Kirch', 'Schul', 'Berg', 'Wald',
      'Linden', 'Rosen', 'Birken', 'Ahorn', 'Mühlen', 'Feld', 'Sonnen',
      'Ring', 'Markt', 'Wiesen', 'Brunnen', 'Eichen', 'Tannen',
    ],
    streetSuffix: ['straße', 'weg', 'allee', 'platz', 'gasse', 'ring'],
  },

  'fr': {
    label: 'French',
    country: 'France',
    phoneFormat: 'fr',
    firstNamesMale: [
      'Gabriel', 'Louis', 'Raphaël', 'Jules', 'Adam', 'Lucas', 'Léo', 'Hugo',
      'Arthur', 'Nathan', 'Ethan', 'Paul', 'Sacha', 'Noah', 'Tom', 'Aaron',
      'Victor', 'Maxime', 'Antoine', 'Théo', 'Nolan', 'Timéo', 'Baptiste',
      'Clément', 'Mathis', 'Valentin', 'Quentin', 'Romain',
    ],
    firstNamesFemale: [
      'Emma', 'Jade', 'Louise', 'Alice', 'Chloé', 'Lina', 'Léa', 'Manon',
      'Rose', 'Anna', 'Inès', 'Juliette', 'Camille', 'Zoé', 'Léonie',
      'Mila', 'Ambre', 'Agathe', 'Julia', 'Sarah', 'Margaux', 'Charlotte',
      'Clémence', 'Éléonore', 'Océane', 'Amélie', 'Constance', 'Capucine',
    ],
    lastNames: [
      'Martin', 'Bernard', 'Dubois', 'Thomas', 'Robert', 'Richard', 'Petit',
      'Durand', 'Leroy', 'Moreau', 'Simon', 'Laurent', 'Lefebvre', 'Michel',
      'Garcia', 'David', 'Bertrand', 'Roux', 'Vincent', 'Fournier', 'Morel',
      'Girard', 'Andre', 'Mercier', 'Blanc', 'Guerin', 'Boyer', 'Garnier',
      'Chevalier', 'Francois', 'Legrand', 'Gauthier', 'Perrin', 'Robin',
    ],
    cities: [
      'Paris', 'Lyon', 'Marseille', 'Toulouse', 'Nice', 'Nantes', 'Strasbourg',
      'Bordeaux', 'Lille', 'Rennes', 'Montpellier', 'Grenoble', 'Dijon',
      'Angers', 'Nîmes', 'Reims', 'Le Havre', 'Tours', 'Annecy', 'Avignon',
      'La Rochelle', 'Biarritz', 'Aix-en-Provence', 'Metz',
    ],
    states: [
      ['IDF', 'Île-de-France'], ['ARA', 'Auvergne-Rhône-Alpes'],
      ['PAC', "Provence-Alpes-Côte d'Azur"], ['OCC', 'Occitanie'],
      ['NAQ', 'Nouvelle-Aquitaine'], ['HDF', 'Hauts-de-France'],
      ['BRE', 'Bretagne'], ['GES', 'Grand Est'], ['NOR', 'Normandie'],
    ],
    streetNames: [
      'de la République', 'Victor Hugo', 'des Fleurs', 'de la Gare', 'du Moulin',
      'des Écoles', 'de la Paix', 'du Château', 'des Tilleuls', 'de Paris',
      'Jean Jaurès', 'du Général de Gaulle', 'de la Liberté', 'des Roses',
      'du Marché', 'de la Fontaine', 'des Lilas', 'Pasteur',
    ],
    streetSuffix: ['Rue', 'Avenue', 'Boulevard', 'Impasse', 'Allée', 'Place'],
  },

  'es': {
    label: 'Spanish',
    country: 'Spain',
    phoneFormat: 'es',
    firstNamesMale: [
      'Hugo', 'Martín', 'Lucas', 'Mateo', 'Leo', 'Daniel', 'Alejandro',
      'Pablo', 'Manuel', 'Álvaro', 'Adrián', 'Enzo', 'Diego', 'David',
      'Marcos', 'Mario', 'Javier', 'Marco', 'Bruno', 'Miguel', 'Gonzalo',
      'Ángel', 'Sergio', 'Carlos', 'Nicolás', 'Antonio', 'Rodrigo', 'Iker',
    ],
    firstNamesFemale: [
      'Lucía', 'Sofía', 'Martina', 'María', 'Julia', 'Paula', 'Valeria',
      'Emma', 'Daniela', 'Carla', 'Alba', 'Noa', 'Sara', 'Vega', 'Carmen',
      'Alma', 'Valentina', 'Chloe', 'Olivia', 'Claudia', 'Elena', 'Marta',
      'Rocío', 'Adriana', 'Nora', 'Aitana', 'Jimena', 'Candela',
    ],
    lastNames: [
      'García', 'Rodríguez', 'González', 'Fernández', 'López', 'Martínez',
      'Sánchez', 'Pérez', 'Gómez', 'Martín', 'Jiménez', 'Ruiz', 'Hernández',
      'Díaz', 'Moreno', 'Álvarez', 'Muñoz', 'Romero', 'Alonso', 'Gutiérrez',
      'Navarro', 'Torres', 'Domínguez', 'Vázquez', 'Ramos', 'Gil', 'Ramírez',
      'Serrano', 'Blanco', 'Molina', 'Morales', 'Suárez', 'Ortega', 'Delgado',
    ],
    cities: [
      'Madrid', 'Barcelona', 'Valencia', 'Sevilla', 'Zaragoza', 'Málaga',
      'Murcia', 'Bilbao', 'Alicante', 'Granada', 'Córdoba', 'Valladolid',
      'Vigo', 'Gijón', 'Salamanca', 'Santander', 'Toledo', 'Pamplona',
      'San Sebastián', 'Cádiz', 'Girona', 'Tarragona', 'Burgos', 'León',
    ],
    states: [
      ['MD', 'Madrid'], ['CT', 'Cataluña'], ['AN', 'Andalucía'],
      ['VC', 'Comunidad Valenciana'], ['GA', 'Galicia'], ['PV', 'País Vasco'],
      ['CL', 'Castilla y León'], ['CM', 'Castilla-La Mancha'], ['AR', 'Aragón'],
      ['CN', 'Canarias'],
    ],
    streetNames: [
      'Mayor', 'Real', 'de la Iglesia', 'del Sol', 'de la Constitución',
      'Gran Vía', 'de Cervantes', 'de la Paz', 'del Carmen', 'de Goya',
      'de la Rosa', 'del Prado', 'de Colón', 'de la Estación', 'de las Flores',
      'de San Juan', 'del Río', 'de la Fuente',
    ],
    streetSuffix: ['Calle', 'Avenida', 'Paseo', 'Plaza', 'Camino', 'Ronda'],
  },
};

export const LOCALE_IDS = Object.keys(LOCALES);
export const DEFAULT_LOCALE = 'en-US';

// ── Backwards-compatible flat exports (default = en-US) ──────────────────────
// Older code and tests import these directly. They now resolve to the US pack,
// but the union of male+female first names so variety is preserved.

const us = LOCALES['en-US'];

export const FIRST_NAMES = [...us.firstNamesMale, ...us.firstNamesFemale];
export const LAST_NAMES = us.lastNames;
export const STREET_NAMES = us.streetNames;
export const STREET_SUFFIX = us.streetSuffix;
export const CITIES = us.cities;
export const STATES = us.states;

export const EMAIL_DOMAINS = [
  'example.com', 'mail.test', 'demo.dev', 'inbox.example', 'corp.example',
  'sample.io', 'mailinator.test', 'test.example', 'example.org', 'example.net',
];

export const COUNTRIES = [
  'United States', 'Canada', 'United Kingdom', 'Germany', 'France', 'Japan',
  'Australia', 'Brazil', 'Netherlands', 'Sweden', 'Spain', 'Italy', 'Mexico',
  'Portugal', 'Poland', 'Norway', 'Denmark', 'Ireland', 'Switzerland', 'Austria',
];

// Product vocabulary
export const PRODUCT_ADJ = [
  'Ergonomic', 'Rustic', 'Sleek', 'Refined', 'Handcrafted', 'Compact',
  'Modular', 'Premium', 'Portable', 'Wireless', 'Insulated', 'Recycled',
  'Adjustable', 'Ultralight', 'Vintage', 'Smart', 'Foldable', 'Waterproof',
  'Brushed', 'Matte', 'Reinforced', 'Streamlined', 'Artisan', 'Heavy-Duty',
];

export const PRODUCT_MATERIAL = [
  'Steel', 'Bamboo', 'Cotton', 'Leather', 'Ceramic', 'Aluminum', 'Walnut',
  'Silicone', 'Linen', 'Copper', 'Granite', 'Wool', 'Titanium', 'Cork',
  'Oak', 'Canvas', 'Carbon', 'Marble', 'Denim', 'Rubber',
];

export const PRODUCT_NOUN = [
  'Chair', 'Backpack', 'Bottle', 'Lamp', 'Keyboard', 'Mug', 'Notebook',
  'Headphones', 'Wallet', 'Watch', 'Speaker', 'Jacket', 'Tent', 'Kettle',
  'Planter', 'Blender', 'Desk', 'Charger', 'Umbrella', 'Cutting Board',
  'Stool', 'Satchel', 'Tumbler', 'Sconce', 'Mouse', 'Journal', 'Earbuds',
  'Pouch', 'Bracelet', 'Monitor',
];

export const PRODUCT_CATEGORIES = [
  'Electronics', 'Home & Kitchen', 'Outdoors', 'Office', 'Apparel',
  'Sports', 'Toys', 'Beauty', 'Automotive', 'Garden', 'Books', 'Pet Supplies',
];

export const DEPARTMENTS = [
  'Engineering', 'Sales', 'Marketing', 'Support', 'Finance', 'Operations',
  'Human Resources', 'Design', 'Product', 'Legal', 'Data', 'Security',
  'Research', 'Customer Success', 'IT', 'Procurement',
];

export const JOB_TITLES = [
  'Software Engineer', 'Product Manager', 'Designer', 'Data Analyst',
  'Account Executive', 'Support Specialist', 'DevOps Engineer', 'Recruiter',
  'Controller', 'Marketing Lead', 'QA Engineer', 'Operations Manager',
  'Solutions Architect', 'Content Strategist', 'Data Scientist', 'Scrum Master',
  'Security Analyst', 'UX Researcher', 'Sales Engineer', 'Finance Manager',
];

export const ORDER_STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'];

export const CURRENCIES = ['USD', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD', 'CHF', 'SEK'];

// Blog vocabulary
export const BLOG_TOPICS = [
  'shipping faster', 'clean architecture', 'testing in production',
  'remote teams', 'design systems', 'observability', 'edge computing',
  'accessibility', 'developer experience', 'type safety', 'caching strategies',
  'migrating databases', 'onboarding engineers', 'writing docs that last',
  'incident response', 'feature flags', 'API versioning', 'zero-downtime deploys',
  'code review culture', 'technical debt', 'monorepos', 'progressive enhancement',
];

export const BLOG_VERBS = [
  'Rethinking', 'A Guide to', 'The Case for', 'Lessons From', 'Understanding',
  'Getting Started With', 'Why We Moved to', 'Notes on', 'Scaling',
  'Demystifying', 'A Deep Dive Into', 'Practical', 'The Truth About',
];

export const TAGS = [
  'javascript', 'css', 'testing', 'devops', 'react', 'node', 'design',
  'performance', 'security', 'tutorial', 'opinion', 'career', 'tooling',
  'databases', 'ai', 'open-source', 'typescript', 'rust', 'cloud', 'frontend',
  'backend', 'accessibility', 'architecture', 'productivity',
];

export const LOREM = (
  'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod ' +
  'tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam ' +
  'quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo ' +
  'consequat duis aute irure in reprehenderit voluptate velit esse cillum ' +
  'fugiat nulla pariatur excepteur sint occaecat cupidatat non proident ' +
  'sunt culpa qui officia deserunt mollit anim id est laborum perspiciatis ' +
  'unde omnis iste natus error voluptatem accusantium doloremque laudantium'
).split(' ');

export const DOMAINS_TLD = ['com', 'io', 'dev', 'app', 'co', 'net', 'org', 'tech', 'cloud'];

export const COMPANY_SUFFIX = ['Labs', 'Systems', 'Group', 'Works', 'Studio', 'Collective', 'Co', 'Technologies', 'Digital', 'Ventures'];

export const COMPANY_WORDS = [
  'North', 'Bright', 'Iron', 'Cedar', 'Pulse', 'Vertex', 'Lumen', 'Atlas',
  'Nimbus', 'Forge', 'Harbor', 'Cobalt', 'Quill', 'Summit', 'Delta',
  'Aurora', 'Beacon', 'Cascade', 'Ember', 'Fathom', 'Granite', 'Halcyon',
  'Juniper', 'Kestrel', 'Lattice', 'Meridian', 'Onyx', 'Prism', 'Quartz', 'Zephyr',
];
