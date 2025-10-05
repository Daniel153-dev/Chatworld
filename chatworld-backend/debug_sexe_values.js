const db = require('./config/database');

async function debugSexeValues() {
    try {
        console.log('🔍 DEBUG - Analyse des valeurs de sexe dans la base de données\n');

        // 1. Récupérer toutes les valeurs distinctes de sexe
        const distinctSexeResult = await db.query(`
            SELECT DISTINCT sexe, COUNT(*) as count
            FROM utilisateurs
            WHERE sexe IS NOT NULL
            GROUP BY sexe
            ORDER BY count DESC
        `);

        console.log('📊 VALEURS DISTINCTES DE SEXE TROUVÉES:');
        console.log('=' * 50);
        distinctSexeResult.rows.forEach(row => {
            console.log(`Sexe: "${row.sexe}" | Utilisateurs: ${row.count} | Type: ${typeof row.sexe}`);
        });

        // 2. Vérifier les utilisateurs qui ont exprimé un intérêt
        const interestsWithSexeResult = await db.query(`
            SELECT DISTINCT u.sexe, COUNT(*) as count
            FROM interets_collaboration ic
            JOIN utilisateurs u ON ic.utilisateur_id = u.id
            WHERE u.sexe IS NOT NULL
            GROUP BY u.sexe
            ORDER BY count DESC
        `);

        console.log('\n📊 VALEURS DE SEXE DES UTILISATEURS INTÉRESSÉS:');
        console.log('=' * 50);
        interestsWithSexeResult.rows.forEach(row => {
            console.log(`Sexe: "${row.sexe}" | Intérêts exprimés: ${row.count} | Type: ${typeof row.sexe}`);
        });

        // 3. Exemples d'utilisateurs avec leurs sexes
        const exampleUsersResult = await db.query(`
            SELECT id, prenom, nom, sexe
            FROM utilisateurs
            WHERE sexe IS NOT NULL
            LIMIT 10
        `);

        console.log('\n👥 EXEMPLES D\'UTILISATEURS:');
        console.log('=' * 50);
        exampleUsersResult.rows.forEach(user => {
            console.log(`${user.prenom} ${user.nom} | Sexe: "${user.sexe}"`);
        });

        // 4. Vérifier les valeurs NULL ou vides
        const nullSexeResult = await db.query(`
            SELECT
                COUNT(*) as total_users,
                COUNT(sexe) as users_with_sexe,
                COUNT(*) - COUNT(sexe) as users_without_sexe
            FROM utilisateurs
        `);

        console.log('\n📈 STATISTIQUES GÉNÉRALES:');
        console.log('=' * 50);
        const stats = nullSexeResult.rows[0];
        console.log(`Total utilisateurs: ${stats.total_users}`);
        console.log(`Avec sexe défini: ${stats.users_with_sexe}`);
        console.log(`Sans sexe (NULL): ${stats.users_without_sexe}`);

    } catch (error) {
        console.error('❌ Erreur lors de l\'analyse:', error);
    } finally {
        process.exit(0);
    }
}

console.log('🚀 Démarrage de l\'analyse des valeurs de sexe...\n');
debugSexeValues();