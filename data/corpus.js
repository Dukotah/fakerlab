// corpus.js — the word banks the faker draws from. Kept deliberately small but
// varied enough to look real. All plain data, no logic. Everything here is
// public-domain-style generic vocabulary (no real people).

export const FIRST_NAMES = [
  'Ava', 'Liam', 'Mia', 'Noah', 'Emma', 'Ethan', 'Olivia', 'Lucas', 'Sofia',
  'Mason', 'Isabella', 'Leo', 'Amelia', 'James', 'Zoe', 'Elijah', 'Harper',
  'Aiden', 'Nora', 'Diego', 'Priya', 'Kenji', 'Fatima', 'Omar', 'Ines',
  'Hana', 'Marco', 'Yuki', 'Sana', 'Tariq', 'Lena', 'Nikolai', 'Chloe',
  'Ravi', 'Elena', 'Mateo', 'Aisha', 'Bjorn', 'Camila', 'Dmitri',
];

export const LAST_NAMES = [
  'Reyes', 'Nguyen', 'Kim', 'Patel', 'Silva', 'Andersen', 'Okafor', 'Rossi',
  'Fischer', 'Kowalski', 'Tanaka', 'Haddad', 'Novak', 'Costa', 'Weber',
  'Moreau', 'Ibrahim', 'Larsen', 'Bauer', 'Santos', 'Volkov', 'Mendez',
  'Cohen', 'Sato', 'Dubois', 'Hansen', 'Bianchi', 'Yilmaz', 'Marino',
  'Sharma', 'Petrov', 'Lindqvist', 'Osei', 'Fontaine', 'Nakamura',
];

export const EMAIL_DOMAINS = [
  'example.com', 'mail.test', 'demo.dev', 'inbox.example', 'corp.example',
  'sample.io', 'mailinator.test',
];

export const STREET_NAMES = [
  'Maple', 'Oak', 'Cedar', 'Elm', 'Pine', 'Birch', 'Willow', 'Aspen',
  'Chestnut', 'Sycamore', 'Juniper', 'Magnolia', 'Linden', 'Poplar', 'Hazel',
];

export const STREET_SUFFIX = ['St', 'Ave', 'Blvd', 'Ln', 'Rd', 'Way', 'Ct', 'Dr'];

export const CITIES = [
  'Portland', 'Austin', 'Denver', 'Madison', 'Boulder', 'Asheville', 'Raleigh',
  'Bend', 'Missoula', 'Burlington', 'Fort Collins', 'Santa Fe', 'Ann Arbor',
  'Boise', 'Chattanooga', 'Savannah', 'Bozeman', 'Sedona',
];

export const STATES = [
  ['CA', 'California'], ['NY', 'New York'], ['TX', 'Texas'], ['OR', 'Oregon'],
  ['WA', 'Washington'], ['CO', 'Colorado'], ['MA', 'Massachusetts'],
  ['IL', 'Illinois'], ['FL', 'Florida'], ['NC', 'North Carolina'],
  ['AZ', 'Arizona'], ['MT', 'Montana'], ['VT', 'Vermont'], ['GA', 'Georgia'],
];

export const COUNTRIES = [
  'United States', 'Canada', 'United Kingdom', 'Germany', 'France', 'Japan',
  'Australia', 'Brazil', 'Netherlands', 'Sweden', 'Spain', 'Italy',
];

// Product vocabulary
export const PRODUCT_ADJ = [
  'Ergonomic', 'Rustic', 'Sleek', 'Refined', 'Handcrafted', 'Compact',
  'Modular', 'Premium', 'Portable', 'Wireless', 'Insulated', 'Recycled',
  'Adjustable', 'Ultralight', 'Vintage', 'Smart', 'Foldable', 'Waterproof',
];

export const PRODUCT_MATERIAL = [
  'Steel', 'Bamboo', 'Cotton', 'Leather', 'Ceramic', 'Aluminum', 'Walnut',
  'Silicone', 'Linen', 'Copper', 'Granite', 'Wool', 'Titanium', 'Cork',
];

export const PRODUCT_NOUN = [
  'Chair', 'Backpack', 'Bottle', 'Lamp', 'Keyboard', 'Mug', 'Notebook',
  'Headphones', 'Wallet', 'Watch', 'Speaker', 'Jacket', 'Tent', 'Kettle',
  'Planter', 'Blender', 'Desk', 'Charger', 'Umbrella', 'Cutting Board',
];

export const PRODUCT_CATEGORIES = [
  'Electronics', 'Home & Kitchen', 'Outdoors', 'Office', 'Apparel',
  'Sports', 'Toys', 'Beauty', 'Automotive', 'Garden',
];

export const DEPARTMENTS = [
  'Engineering', 'Sales', 'Marketing', 'Support', 'Finance', 'Operations',
  'Human Resources', 'Design', 'Product', 'Legal', 'Data', 'Security',
];

export const JOB_TITLES = [
  'Software Engineer', 'Product Manager', 'Designer', 'Data Analyst',
  'Account Executive', 'Support Specialist', 'DevOps Engineer', 'Recruiter',
  'Controller', 'Marketing Lead', 'QA Engineer', 'Operations Manager',
];

export const ORDER_STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'];

export const CURRENCIES = ['USD', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD'];

// Blog vocabulary
export const BLOG_TOPICS = [
  'shipping faster', 'clean architecture', 'testing in production',
  'remote teams', 'design systems', 'observability', 'edge computing',
  'accessibility', 'developer experience', 'type safety', 'caching strategies',
  'migrating databases', 'onboarding engineers', 'writing docs that last',
];

export const BLOG_VERBS = [
  'Rethinking', 'A Guide to', 'The Case for', 'Lessons From', 'Understanding',
  'Getting Started With', 'Why We Moved to', 'Notes on', 'Scaling',
];

export const TAGS = [
  'javascript', 'css', 'testing', 'devops', 'react', 'node', 'design',
  'performance', 'security', 'tutorial', 'opinion', 'career', 'tooling',
  'databases', 'ai', 'open-source',
];

export const LOREM = (
  'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod ' +
  'tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam ' +
  'quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo ' +
  'consequat duis aute irure in reprehenderit voluptate velit esse cillum ' +
  'fugiat nulla pariatur excepteur sint occaecat cupidatat non proident'
).split(' ');

export const DOMAINS_TLD = ['com', 'io', 'dev', 'app', 'co', 'net', 'org'];

export const COMPANY_SUFFIX = ['Labs', 'Systems', 'Group', 'Works', 'Studio', 'Collective', 'Co', 'Technologies'];

export const COMPANY_WORDS = [
  'North', 'Bright', 'Iron', 'Cedar', 'Pulse', 'Vertex', 'Lumen', 'Atlas',
  'Nimbus', 'Forge', 'Harbor', 'Cobalt', 'Quill', 'Summit', 'Delta',
];
