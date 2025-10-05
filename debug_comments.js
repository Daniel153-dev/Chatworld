// Script de debug pour tester les commentaires
console.log('🔧 Test des endpoints de commentaires...');

const apiBaseUrl = 'http://172.20.10.3:3001/api';

// Test d'un endpoint simple d'abord
fetch(`${apiBaseUrl}/health`)
  .then(response => {
    console.log('✅ Health check status:', response.status);
    return response.json();
  })
  .then(data => console.log('Health data:', data))
  .catch(err => console.error('❌ Health check failed:', err));

// Tester l'endpoint des photos
fetch(`${apiBaseUrl}/photos`)
  .then(response => {
    console.log('Photos endpoint status:', response.status);
    return response.text(); // Utiliser text() au lieu de json() pour voir la réponse brute
  })
  .then(data => console.log('Photos data:', data.substring(0, 200)))
  .catch(err => console.error('❌ Photos endpoint failed:', err));