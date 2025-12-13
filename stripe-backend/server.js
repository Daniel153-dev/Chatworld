require('dotenv').config();
const express = require('express');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const bodyParser = require('body-parser');
const cors = require('cors');
const app = express();
const port = process.env.PORT || 3000;

// Middleware
app.use(bodyParser.json());
app.use(cors());

// Vérification des variables d'environnement
if (!process.env.STRIPE_SECRET_KEY || !process.env.STRIPE_PUBLISHABLE_KEY) {
  console.error("Erreur: Les variables d'environnement STRIPE_SECRET_KEY et STRIPE_PUBLISHABLE_KEY doivent être définies.");
  process.exit(1);
}

// Route de test
app.get('/', (req, res) => {
  res.send('Serveur backend Stripe est bien en marche !');
});

// Route pour les vidéos
app.post('/create-payment-sheet', async (req, res) => {
  try {
    console.log("Requête reçue pour /create-payment-sheet:", req.body);
    const { amount, currency, videoId } = req.body;
    if (!amount || !currency || !videoId) {
      console.error("Paramètres manquants pour /create-payment-sheet:", req.body);
      return res.status(400).json({ error: "Paramètres manquants: amount, currency, videoId" });
    }

    const customer = await stripe.customers.create();
    console.log("Client Stripe créé:", customer.id);

    const ephemeralKey = await stripe.ephemeralKeys.create(
      { customer: customer.id },
      { apiVersion: '2022-11-15' }
    );
    console.log("Clé éphémère créée");

    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(parseFloat(amount) * 100), // Convertit le montant en cents
      currency: currency,
      customer: customer.id,
      payment_method_types: ['card'],
      metadata: { video_id: videoId },
    });
    console.log("PaymentIntent créé:", paymentIntent.id);

    res.json({
      paymentIntent: paymentIntent.client_secret,
      ephemeralKey: ephemeralKey.secret,
      customer: customer.id,
      publishableKey: process.env.STRIPE_PUBLISHABLE_KEY,
    });
  } catch (error) {
    console.error("Erreur détaillée dans /create-payment-sheet:", error);
    res.status(500).json({ error: error.message || "Erreur interne du serveur." });
  }
});

// Route pour les produits
app.post('/create-payment-sheet-products', async (req, res) => {
  try {
    console.log("Requête reçue pour /create-payment-sheet-products:", req.body);
    const { amount, currency } = req.body;
    if (!amount || !currency) {
      console.error("Paramètres manquants pour /create-payment-sheet-products:", req.body);
      return res.status(400).json({ error: "Paramètres manquants: amount, currency" });
    }

    const customer = await stripe.customers.create();
    console.log("Client Stripe créé:", customer.id);

    const ephemeralKey = await stripe.ephemeralKeys.create(
      { customer: customer.id },
      { apiVersion: '2022-11-15' }
    );
    console.log("Clé éphémère créée");

    // Utilise directement la valeur envoyée (en cents)
    const paymentIntent = await stripe.paymentIntents.create({
      amount: amount, // Utilise directement la valeur envoyée (3200 cents)
      currency: currency,
      customer: customer.id,
      payment_method_types: ['card'],
      metadata: { purpose: 'product_promotion' },
    });
    console.log("PaymentIntent créé:", paymentIntent.id);

    res.json({
      paymentIntent: paymentIntent.client_secret,
      ephemeralKey: ephemeralKey.secret,
      customer: customer.id,
      publishableKey: process.env.STRIPE_PUBLISHABLE_KEY,
    });
  } catch (error) {
    console.error("Erreur détaillée dans /create-payment-sheet-products:", error);
    res.status(500).json({ error: error.message || "Erreur interne du serveur." });
  }
});

// Route pour les donations
app.post('/create-payment-sheet-donation', async (req, res) => {
  try {
    console.log("Requête reçue pour /create-payment-sheet-donation:", req.body);
    const { amount, currency, userId } = req.body;
    if (!amount || !currency) {
      console.error("Paramètres manquants pour /create-payment-sheet-donation:", req.body);
      return res.status(400).json({ error: "Paramètres manquants: amount, currency" });
    }

    const customer = await stripe.customers.create();
    console.log("Client Stripe créé pour donation:", customer.id);

    const ephemeralKey = await stripe.ephemeralKeys.create(
      { customer: customer.id },
      { apiVersion: '2022-11-15' }
    );
    console.log("Clé éphémère créée pour donation");

    // Convertit le montant en cents
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(parseFloat(amount) * 100),
      currency: currency,
      customer: customer.id,
      payment_method_types: ['card'],
      metadata: { 
        purpose: 'donation',
        user_id: userId || 'anonymous'
      },
    });
    console.log("PaymentIntent créé pour donation:", paymentIntent.id);

    res.json({
      paymentIntent: paymentIntent.client_secret,
      ephemeralKey: ephemeralKey.secret,
      customer: customer.id,
      publishableKey: process.env.STRIPE_PUBLISHABLE_KEY,
    });
  } catch (error) {
    console.error("Erreur détaillée dans /create-payment-sheet-donation:", error);
    res.status(500).json({ error: error.message || "Erreur interne du serveur." });
  }
});

// Route pour les dons entre utilisateurs (avec commission 50%)
app.post('/create-payment-sheet-user-donation', async (req, res) => {
  try {
    console.log("Requête reçue pour /create-payment-sheet-user-donation:", req.body);
    const { amount, currency, fromUserId, toUserId, toUsername } = req.body;
    
    if (!amount || !currency || !fromUserId || !toUserId) {
      console.error("Paramètres manquants pour /create-payment-sheet-user-donation:", req.body);
      return res.status(400).json({ error: "Paramètres manquants: amount, currency, fromUserId, toUserId" });
    }

    // Calcul de la commission (50%)
    const COMMISSION_RATE = 0.50; // 50%
    const originalAmountCents = Math.round(parseFloat(amount) * 100);
    const commissionAmountCents = Math.round(originalAmountCents * COMMISSION_RATE);
    const recipientAmountCents = originalAmountCents - commissionAmountCents;

    console.log("💰 Calcul commission:");
    console.log(`  - Montant total: ${originalAmountCents / 100}$ (${originalAmountCents} cents)`);
    console.log(`  - Commission ChatWorld (50%): ${commissionAmountCents / 100}$ (${commissionAmountCents} cents)`);
    console.log(`  - Montant destinataire (50%): ${recipientAmountCents / 100}$ (${recipientAmountCents} cents)`);

    const customer = await stripe.customers.create();
    console.log("Client Stripe créé pour don utilisateur:", customer.id);

    const ephemeralKey = await stripe.ephemeralKeys.create(
      { customer: customer.id },
      { apiVersion: '2022-11-15' }
    );
    console.log("Clé éphémère créée pour don utilisateur");

    // Création du PaymentIntent
    // NOTE: La commission reste automatiquement sur le compte Stripe de ChatWorld
    // Seul le montant recipient sera crédité au wallet de l'utilisateur
    const paymentIntent = await stripe.paymentIntents.create({
      amount: originalAmountCents, // Montant total que l'utilisateur paie
      currency: currency,
      customer: customer.id,
      payment_method_types: ['card'],
      metadata: { 
        purpose: 'user_donation',
        from_user_id: fromUserId,
        to_user_id: toUserId,
        to_username: toUsername || 'unknown',
        original_amount_cents: originalAmountCents.toString(),
        recipient_amount_cents: recipientAmountCents.toString(),
        commission_amount_cents: commissionAmountCents.toString(),
        commission_rate: '50'
      },
      description: `Don à @${toUsername || toUserId} (50% commission ChatWorld)`,
    });
    console.log("PaymentIntent créé pour don utilisateur:", paymentIntent.id);

    res.json({
      paymentIntent: paymentIntent.client_secret,
      ephemeralKey: ephemeralKey.secret,
      customer: customer.id,
      publishableKey: process.env.STRIPE_PUBLISHABLE_KEY,
      // Informations sur la commission pour le frontend
      commissionInfo: {
        originalAmount: originalAmountCents / 100,
        recipientAmount: recipientAmountCents / 100,
        commissionAmount: commissionAmountCents / 100,
        commissionRate: 50
      }
    });
  } catch (error) {
    console.error("Erreur détaillée dans /create-payment-sheet-user-donation:", error);
    res.status(500).json({ error: error.message || "Erreur interne du serveur." });
  }
});

// Route pour sponsoriser une story (10$)
app.post('/create-payment-sheet-story-sponsorship', async (req, res) => {
  try {
    console.log("Requête reçue pour /create-payment-sheet-story-sponsorship:", req.body);
    const { storyId, userId } = req.body;
    
    if (!storyId || !userId) {
      console.error("Paramètres manquants:", req.body);
      return res.status(400).json({ error: "Paramètres manquants: storyId, userId" });
    }

    // Créer un client Stripe
    const customer = await stripe.customers.create({
      metadata: {
        userId: userId,
        storyId: storyId,
        type: 'story_sponsorship'
      }
    });
    console.log("Client Stripe créé:", customer.id);

    // Créer une clé éphémère
    const ephemeralKey = await stripe.ephemeralKeys.create(
      { customer: customer.id },
      { apiVersion: '2022-11-15' }
    );
    console.log("Clé éphémère créée");

    // Créer le PaymentIntent pour 10$
    const paymentIntent = await stripe.paymentIntents.create({
      amount: 1000, // 10$ en cents
      currency: 'usd',
      customer: customer.id,
      payment_method_types: ['card'],
      metadata: {
        story_id: storyId,
        user_id: userId,
        type: 'story_sponsorship',
        duration_days: '7'
      },
      description: `Sponsorisation de story pendant 7 jours - Story ID: ${storyId}`
    });
    console.log("PaymentIntent créé pour sponsorisation story:", paymentIntent.id);

    res.json({
      paymentIntent: paymentIntent.client_secret,
      ephemeralKey: ephemeralKey.secret,
      customer: customer.id,
      publishableKey: process.env.STRIPE_PUBLISHABLE_KEY,
      paymentIntentId: paymentIntent.id
    });
  } catch (error) {
    console.error("Erreur dans /create-payment-sheet-story-sponsorship:", error);
    res.status(500).json({ error: error.message || "Erreur interne du serveur." });
  }
});

// Démarrage du serveur
app.listen(port, '0.0.0.0', () => {
  console.log(`Serveur backend Stripe démarré sur http://localhost:${port}`);
});
