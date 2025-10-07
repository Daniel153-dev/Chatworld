#!/usr/bin/env node
const db = require('./config/database');
const { hashPassword, generateVerificationCode, generateUniqueUsername } = require('./utils/helpers');

async function testInsertSpeed() {
  console.time('⏱️  Temps total inscription');

  try {
    // Données de test
    const testData = {
      nom: 'Test',
      prenom: 'User',
      email: `test${Date.now()}@example.com`,
      mot_de_passe: 'password123',
      numero_de_telephone: `+237${Math.floor(Math.random() * 1000000000)}`,
      pays: 'Cameroun',
      sexe: 'homme',
      date_de_naissance: '1990-01-01',
      username: `user${Date.now()}`
    };

    console.time('1. Hash password');
    const hashedPassword = await hashPassword(testData.mot_de_passe);
    console.timeEnd('1. Hash password');

    console.time('2. Generate code');
    const verificationCode = generateVerificationCode();
    console.timeEnd('2. Generate code');

    console.time('3. Check existing user');
    const existingUser = await db.query(
      'SELECT id FROM utilisateurs WHERE email = $1 OR numero_de_telephone = $2',
      [testData.email, testData.numero_de_telephone]
    );
    console.timeEnd('3. Check existing user');

    console.time('4. Insert user');
    const result = await db.query(
      `INSERT INTO utilisateurs (
        nom, prenom, email, mot_de_passe, numero_de_telephone,
        pays, sexe, date_de_naissance, username, full_name,
        verification_code, verification_code_expires
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
      RETURNING id, nom, prenom, email, username, photo, badge_verified, is_pro, pays, sexe, created_at`,
      [
        testData.nom,
        testData.prenom,
        testData.email,
        hashedPassword,
        testData.numero_de_telephone,
        testData.pays,
        testData.sexe,
        testData.date_de_naissance,
        testData.username,
        `${testData.nom} ${testData.prenom}`,
        verificationCode,
        new Date(Date.now() + 10 * 60 * 1000)
      ]
    );
    console.timeEnd('4. Insert user');

    console.log('✅ Utilisateur créé:', result.rows[0]);

    console.timeEnd('⏱️  Temps total inscription');

    // Cleanup
    await db.query('DELETE FROM utilisateurs WHERE id = $1', [result.rows[0].id]);
    console.log('🧹 Test user supprimé');

    process.exit(0);
  } catch (error) {
    console.error('❌ Erreur:', error);
    process.exit(1);
  }
}

testInsertSpeed();
