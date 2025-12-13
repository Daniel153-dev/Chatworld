#!/bin/bash
echo "🔄 Test de connexion AWS RDS en cours..."
echo ""
for i in {1..20}; do
    echo "Tentative $i/20..."
    if timeout 10 psql "postgresql://postgres:rReVAhX0Ygfok4Z1Fj2l@chatworld.cvemqky6k6xv.eu-north-1.rds.amazonaws.com:5432/postgres?sslmode=require" -c "SELECT 1;" > /dev/null 2>&1; then
        echo ""
        echo "✅ CONNEXION AWS RDS RÉUSSIE !"
        echo ""
        exit 0
    fi
    sleep 30
done
echo ""
echo "❌ Connexion toujours impossible après 10 minutes"
echo "Vérifiez que 'Accès public' est bien sur 'Oui' dans AWS Console"
exit 1
