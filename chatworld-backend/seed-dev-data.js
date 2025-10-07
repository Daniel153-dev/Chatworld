#!/usr/bin/env node

/**
 * =============================================================================
 * CHATWORLD DEVELOPMENT DATA SEEDER
 * =============================================================================
 * Generates realistic fake data for local development
 *
 * USAGE:
 *   npm run seed:dev          # Generate and seed fake data
 *   npm run seed:dev -- --clean  # Clean existing data first
 *
 * SAFETY:
 *   - Only works with development environment
 *   - Will refuse to run against production database
 *   - All data is completely fictional
 * =============================================================================
 */

require('dotenv').config();
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

// ANSI Colors
const RESET = '\x1b[0m';
const BOLD = '\x1b[1m';
const GREEN = '\x1b[32m';
const YELLOW = '\x1b[33m';
const RED = '\x1b[31m';
const CYAN = '\x1b[36m';

// Fake data generators
const FAKE_DATA = {
  firstNames: [
    'Marie', 'Jean', 'Sophie', 'Thomas', 'Julie', 'Pierre', 'Emma', 'Lucas',
    'Léa', 'Hugo', 'Chloé', 'Louis', 'Camille', 'Alexandre', 'Manon', 'Nicolas',
    'Sarah', 'Antoine', 'Laura', 'Julien', 'Alice', 'Mathieu', 'Inès', 'Maxime',
    'Charlotte', 'Romain', 'Pauline', 'Benjamin', 'Zoé', 'Théo', 'Clara', 'Nathan'
  ],
  lastNames: [
    'Martin', 'Bernard', 'Dubois', 'Thomas', 'Robert', 'Richard', 'Petit', 'Durand',
    'Leroy', 'Moreau', 'Simon', 'Laurent', 'Lefebvre', 'Michel', 'Garcia', 'David',
    'Bertrand', 'Roux', 'Vincent', 'Fournier', 'Morel', 'Girard', 'Andre', 'Mercier'
  ],
  countries: [
    'France', 'Belgique', 'Suisse', 'Canada', 'Luxembourg', 'Maroc', 'Tunisie',
    'Algérie', 'Sénégal', 'Côte d\'Ivoire', 'Cameroun', 'Madagascar'
  ],
  bios: [
    '🎨 Créatif passionné | Amoureux de la vie',
    '📸 Photographe amateur | Voyageur dans l\'âme',
    '🎵 Mélomane | Fan de concerts',
    '📚 Lecteur compulsif | Écrivain en herbe',
    '🏃 Sportif | Healthy lifestyle',
    '🍕 Foodie | À la recherche des meilleurs restos',
    '🎮 Gamer | Tech enthusiast',
    '🌍 Explorateur | Digital nomad',
    '💼 Entrepreneur | Startup founder',
    '🎭 Artiste | Créateur de contenu',
    '🌱 Éco-responsable | Nature lover',
    '☕ Coffee addict | Remote worker'
  ],
  postCaptions: [
    'Belle journée aujourd\'hui ! ☀️',
    'Profiter de chaque instant 🌟',
    'Nouveau projet en cours... 🚀',
    'Weekend vibes 🎉',
    'Moment de bonheur ❤️',
    'La vie est belle 🌈',
    'Inspiration du jour 💡',
    'Pause café bien méritée ☕',
    'Souvenir inoubliable 📸',
    'Nouvelle aventure commence ! 🌍',
    'Merci pour votre soutien ! 🙏',
    'Journée productive ✅'
  ],
  messageSamples: [
    'Salut ! Comment ça va ?',
    'Tu as vu mon dernier post ?',
    'On se fait un café cette semaine ?',
    'Merci pour ton message !',
    'Super nouvelle ! 🎉',
    'À bientôt !',
    'Génial ! 😊',
    'Pas de souci',
    'Je suis d\'accord',
    'Trop cool !',
    'Merci beaucoup',
    'Excellente idée'
  ]
};

class DevDataSeeder {
  constructor() {
    this.pool = null;
    this.config = {
      users: parseInt(process.env.SEED_FAKE_USERS) || 50,
      posts: parseInt(process.env.SEED_FAKE_POSTS) || 200,
      messages: parseInt(process.env.SEED_FAKE_MESSAGES) || 500
    };
  }

  /**
   * Safety check: Ensure we're in development environment
   */
  checkEnvironment() {
    const env = process.env.NODE_ENV || process.env.ENVIRONMENT;
    const dbHost = process.env.DB_HOST;
    const dbName = process.env.DB_NAME;

    console.log(`${BOLD}Environment Safety Check${RESET}`);
    console.log(`  Environment: ${env}`);
    console.log(`  DB Host:     ${dbHost}`);
    console.log(`  DB Name:     ${dbName}`);
    console.log('');

    // CRITICAL: Block if production
    if (env === 'production' || dbHost.includes('amazonaws.com') || dbHost.includes('digitalocean.com')) {
      console.error(`${RED}${BOLD}❌ SAFETY BLOCK: Cannot seed data in production!${RESET}`);
      console.error(`${RED}This script only works with local development database${RESET}`);
      process.exit(1);
    }

    if (dbHost !== 'localhost' && dbHost !== '127.0.0.1') {
      console.error(`${RED}${BOLD}❌ SAFETY BLOCK: DB host must be localhost${RESET}`);
      console.error(`${RED}Current host: ${dbHost}${RESET}`);
      process.exit(1);
    }

    console.log(`${GREEN}✅ Safety check passed - Development environment confirmed${RESET}`);
    console.log('');
  }

  /**
   * Initialize database connection
   */
  async initialize() {
    this.pool = new Pool({
      host: process.env.DB_HOST,
      port: process.env.DB_PORT,
      database: process.env.DB_NAME,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      ssl: process.env.DB_SSL === 'require' ? { rejectUnauthorized: false } : false
    });

    try {
      await this.pool.query('SELECT NOW()');
      console.log(`${GREEN}✅ Database connection established${RESET}`);
    } catch (error) {
      console.error(`${RED}❌ Database connection failed:${RESET}`, error.message);
      process.exit(1);
    }
  }

  /**
   * Clean existing development data
   */
  async cleanData() {
    console.log(`${YELLOW}🧹 Cleaning existing development data...${RESET}`);

    const tables = [
      'notifications',
      'messages',
      'conversations',
      'story_views',
      'stories',
      'video_comments',
      'likes',
      'commentaires',
      'videos',
      'photos',
      'followers',
      'utilisateurs'
    ];

    for (const table of tables) {
      try {
        await this.pool.query(`TRUNCATE TABLE ${table} CASCADE`);
        console.log(`  ${GREEN}✓${RESET} Cleaned ${table}`);
      } catch (error) {
        console.log(`  ${YELLOW}⚠${RESET} Could not clean ${table}: ${error.message}`);
      }
    }

    console.log('');
  }

  /**
   * Generate random element from array
   */
  random(array) {
    return array[Math.floor(Math.random() * array.length)];
  }

  /**
   * Generate random number between min and max
   */
  randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  /**
   * Generate random date within last N days
   */
  randomDate(daysAgo) {
    const now = new Date();
    const past = new Date(now.getTime() - (daysAgo * 24 * 60 * 60 * 1000));
    return new Date(past.getTime() + Math.random() * (now.getTime() - past.getTime()));
  }

  /**
   * Generate fake users
   */
  async seedUsers() {
    console.log(`${CYAN}${BOLD}👥 Generating ${this.config.users} fake users...${RESET}`);

    const users = [];
    const hashedPassword = await bcrypt.hash('dev123456', 10); // Default dev password

    for (let i = 0; i < this.config.users; i++) {
      const firstName = this.random(FAKE_DATA.firstNames);
      const lastName = this.random(FAKE_DATA.lastNames);
      const username = `${firstName.toLowerCase()}.${lastName.toLowerCase()}${this.randomInt(1, 999)}`;
      const email = `${username}@devmail.test`;

      const user = {
        id: uuidv4(),
        prenom: firstName,
        nom: lastName,
        full_name: `${firstName} ${lastName}`,
        username: username,
        email: email,
        mot_de_passe: hashedPassword,
        pays: this.random(FAKE_DATA.countries),
        sexe: Math.random() > 0.5 ? 'homme' : 'femme',
        bio: this.random(FAKE_DATA.bios),
        photo: `https://i.pravatar.cc/300?img=${this.randomInt(1, 70)}`,
        badge_verified: Math.random() > 0.8,
        is_pro: Math.random() > 0.7,
        date_de_naissance: new Date(1980 + this.randomInt(0, 30), this.randomInt(0, 11), this.randomInt(1, 28)),
        numero_de_telephone: `+336${this.randomInt(10000000, 99999999)}`,
        is_online: Math.random() > 0.5,
        created_at: this.randomDate(180)
      };

      try {
        await this.pool.query(`
          INSERT INTO utilisateurs (
            id, prenom, nom, full_name, username, email, mot_de_passe, pays, sexe,
            bio, photo, badge_verified, is_pro, date_de_naissance, numero_de_telephone,
            is_online, created_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
        `, [
          user.id, user.prenom, user.nom, user.full_name, user.username, user.email,
          user.mot_de_passe, user.pays, user.sexe, user.bio, user.photo,
          user.badge_verified, user.is_pro, user.date_de_naissance,
          user.numero_de_telephone, user.is_online, user.created_at
        ]);

        users.push(user);

        if ((i + 1) % 10 === 0) {
          process.stdout.write(`  ${GREEN}✓${RESET} Generated ${i + 1}/${this.config.users} users\r`);
        }
      } catch (error) {
        console.error(`  ${RED}✗${RESET} Failed to create user ${username}:`, error.message);
      }
    }

    console.log(`  ${GREEN}✓${RESET} Generated ${users.length}/${this.config.users} users      `);
    console.log('');
    return users;
  }

  /**
   * Generate fake photos (posts)
   */
  async seedPhotos(users) {
    console.log(`${CYAN}${BOLD}📸 Generating ${this.config.posts} fake posts...${RESET}`);

    let created = 0;

    for (let i = 0; i < this.config.posts; i++) {
      const user = this.random(users);
      const width = this.randomInt(600, 1200);
      const height = this.randomInt(600, 1200);

      try {
        await this.pool.query(`
          INSERT INTO photos (
            id, utilisateur_id, urls, description, created_at, width, height
          ) VALUES ($1, $2, $3, $4, $5, $6, $7)
        `, [
          uuidv4(),
          user.id,
          `https://picsum.photos/${width}/${height}?random=${i}`,
          this.random(FAKE_DATA.postCaptions),
          this.randomDate(90),
          width,
          height
        ]);

        created++;

        if ((i + 1) % 20 === 0) {
          process.stdout.write(`  ${GREEN}✓${RESET} Generated ${i + 1}/${this.config.posts} posts\r`);
        }
      } catch (error) {
        // Silently skip errors
      }
    }

    console.log(`  ${GREEN}✓${RESET} Generated ${created}/${this.config.posts} posts      `);
    console.log('');
  }

  /**
   * Generate fake followers relationships
   */
  async seedFollowers(users) {
    console.log(`${CYAN}${BOLD}🤝 Generating follower relationships...${RESET}`);

    let created = 0;
    const relationshipsPerUser = this.randomInt(5, 20);

    for (const user of users) {
      const followCount = this.randomInt(1, relationshipsPerUser);

      for (let i = 0; i < followCount; i++) {
        const follower = this.random(users);

        if (follower.id !== user.id) {
          try {
            await this.pool.query(`
              INSERT INTO followers (id, utilisateur_id, following_id, created_at)
              VALUES ($1, $2, $3, $4)
              ON CONFLICT DO NOTHING
            `, [
              uuidv4(),
              user.id,
              follower.id,
              this.randomDate(180)
            ]);
            created++;
          } catch (error) {
            // Skip duplicates
          }
        }
      }
    }

    console.log(`  ${GREEN}✓${RESET} Generated ${created} follower relationships`);
    console.log('');
  }

  /**
   * Generate fake stories
   */
  async seedStories(users) {
    console.log(`${CYAN}${BOLD}📱 Generating fake stories...${RESET}`);

    let created = 0;
    const storyCount = Math.min(users.length, 30); // Only recent users have active stories

    for (let i = 0; i < storyCount; i++) {
      const user = users[i];

      try {
        await this.pool.query(`
          INSERT INTO stories (id, utilisateur_id, media_url, media_type, created_at, expires_at)
          VALUES ($1, $2, $3, $4, $5, $6)
        `, [
          uuidv4(),
          user.id,
          `https://picsum.photos/1080/1920?random=story${i}`,
          Math.random() > 0.5 ? 'photo' : 'video',
          new Date(),
          new Date(Date.now() + 24 * 60 * 60 * 1000) // 24h from now
        ]);
        created++;
      } catch (error) {
        // Skip errors
      }
    }

    console.log(`  ${GREEN}✓${RESET} Generated ${created} stories`);
    console.log('');
  }

  /**
   * Run the complete seeding process
   */
  async seed(clean = false) {
    console.log(`${BOLD}${CYAN}`);
    console.log('═══════════════════════════════════════════════════════');
    console.log('  🌱 CHATWORLD DEVELOPMENT DATA SEEDER');
    console.log('═══════════════════════════════════════════════════════');
    console.log(`${RESET}\n`);

    this.checkEnvironment();
    await this.initialize();

    if (clean) {
      await this.cleanData();
    }

    const startTime = Date.now();

    const users = await this.seedUsers();
    await this.seedPhotos(users);
    await this.seedFollowers(users);
    await this.seedStories(users);

    const duration = ((Date.now() - startTime) / 1000).toFixed(2);

    console.log(`${GREEN}${BOLD}`);
    console.log('═══════════════════════════════════════════════════════');
    console.log(`  ✅ SEEDING COMPLETED IN ${duration}s`);
    console.log('═══════════════════════════════════════════════════════');
    console.log(`${RESET}\n`);

    console.log(`${BOLD}Development credentials:${RESET}`);
    console.log(`  Username: ${users[0].username}`);
    console.log(`  Password: dev123456`);
    console.log('');
    console.log(`${YELLOW}💡 All users have the same password: dev123456${RESET}`);
    console.log('');

    await this.pool.end();
  }
}

// Main execution
const args = process.argv.slice(2);
const clean = args.includes('--clean');

const seeder = new DevDataSeeder();

seeder.seed(clean)
  .then(() => {
    console.log(`${GREEN}✅ Done!${RESET}`);
    process.exit(0);
  })
  .catch(error => {
    console.error(`${RED}❌ Seeding failed:${RESET}`, error);
    process.exit(1);
  });
