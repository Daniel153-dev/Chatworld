#!/usr/bin/env node

import Anthropic from "@anthropic-ai/sdk";

// Récupère ton API Key depuis les variables d'environnement
const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

// Récupère le texte passé après "claude"
const prompt = process.argv.slice(2).join(" ") || "Bonjour Claude !";

(async () => {
  try {
    const msg = await client.messages.create({
      model: "claude-sonnet-4-20250514", // modèle valide
      max_tokens: 1024,
      messages: [{ role: "user", content: prompt }],
    });

    console.log("\nClaude:\n", msg.content[0].text);
  } catch (err) {
    console.error("Erreur:", err);
  }
})();
