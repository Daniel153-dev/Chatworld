// Constantes partagées pour l'espace éducatif

export const CLASSES = [
  'Toutes',
  // Collège
  '6eme', '5eme', '4eme', '3eme',
  // Lycée
  'seconde', 'premiere', 'terminale',
  // Université - Licence
  'licence1', 'licence2', 'licence3',
  // Université - Master
  'master1', 'master2',
  // Doctorat
  'doctorat'
];

export const CLASSES_SANS_TOUTES = CLASSES.filter(c => c !== 'Toutes');

export const PAYS = [
  'Tous',

  // === AFRIQUE ===
  // Afrique du Nord (Maghreb)
  'Algérie',
  'Égypte',
  'Libye',
  'Maroc',
  'Tunisie',

  // Afrique de l\'Ouest - Francophone
  'Bénin',
  'Burkina Faso',
  'Côte d\'Ivoire',
  'Guinée',
  'Mali',
  'Mauritanie',
  'Niger',
  'Sénégal',
  'Togo',

  // Afrique de l\'Ouest - Anglophone & Autres
  'Cap-Vert',
  'Gambie',
  'Ghana',
  'Guinée-Bissau',
  'Liberia',
  'Nigeria',
  'Sierra Leone',

  // Afrique Centrale
  'Cameroun',
  'Centrafrique',
  'Congo',
  'Congo (RDC)',
  'Gabon',
  'Guinée équatoriale',
  'São Tomé-et-Príncipe',
  'Tchad',

  // Afrique de l\'Est
  'Burundi',
  'Comores',
  'Djibouti',
  'Érythrée',
  'Éthiopie',
  'Kenya',
  'Madagascar',
  'Maurice',
  'Ouganda',
  'Rwanda',
  'Seychelles',
  'Somalie',
  'Soudan',
  'Soudan du Sud',
  'Tanzanie',

  // Afrique Australe
  'Afrique du Sud',
  'Angola',
  'Botswana',
  'Eswatini',
  'Lesotho',
  'Malawi',
  'Mozambique',
  'Namibie',
  'Zambie',
  'Zimbabwe',

  // === AMÉRIQUE DU NORD ===
  'Canada',
  'États-Unis',
  'Mexique',

  // === AMÉRIQUE CENTRALE & CARAÏBES ===
  'Bahamas',
  'Barbade',
  'Belize',
  'Costa Rica',
  'Cuba',
  'Dominique',
  'El Salvador',
  'Grenade',
  'Guatemala',
  'Haïti',
  'Honduras',
  'Jamaïque',
  'Nicaragua',
  'Panama',
  'République dominicaine',
  'Saint-Christophe-et-Niévès',
  'Sainte-Lucie',
  'Saint-Vincent-et-les-Grenadines',
  'Trinité-et-Tobago',

  // === AMÉRIQUE DU SUD ===
  'Argentine',
  'Bolivie',
  'Brésil',
  'Chili',
  'Colombie',
  'Équateur',
  'Guyana',
  'Paraguay',
  'Pérou',
  'Suriname',
  'Uruguay',
  'Venezuela',

  // === EUROPE DE L\'OUEST ===
  'Allemagne',
  'Autriche',
  'Belgique',
  'France',
  'Irlande',
  'Liechtenstein',
  'Luxembourg',
  'Monaco',
  'Pays-Bas',
  'Royaume-Uni',
  'Suisse',

  // === EUROPE DU NORD ===
  'Danemark',
  'Estonie',
  'Finlande',
  'Islande',
  'Lettonie',
  'Lituanie',
  'Norvège',
  'Suède',

  // === EUROPE DU SUD ===
  'Albanie',
  'Andorre',
  'Bosnie-Herzégovine',
  'Chypre',
  'Croatie',
  'Espagne',
  'Grèce',
  'Italie',
  'Macédoine du Nord',
  'Malte',
  'Monténégro',
  'Portugal',
  'Saint-Marin',
  'Serbie',
  'Slovénie',
  'Vatican',

  // === EUROPE DE L\'EST ===
  'Biélorussie',
  'Bulgarie',
  'Hongrie',
  'Moldavie',
  'Pologne',
  'Roumanie',
  'Russie',
  'Slovaquie',
  'République tchèque',
  'Ukraine',

  // === ASIE DE L\'OUEST (MOYEN-ORIENT) ===
  'Arabie saoudite',
  'Arménie',
  'Azerbaïdjan',
  'Bahreïn',
  'Émirats arabes unis',
  'Géorgie',
  'Irak',
  'Iran',
  'Israël',
  'Jordanie',
  'Koweït',
  'Liban',
  'Oman',
  'Palestine',
  'Qatar',
  'Syrie',
  'Turquie',
  'Yémen',

  // === ASIE CENTRALE ===
  'Afghanistan',
  'Kazakhstan',
  'Kirghizistan',
  'Ouzbékistan',
  'Tadjikistan',
  'Turkménistan',

  // === ASIE DU SUD ===
  'Bangladesh',
  'Bhoutan',
  'Inde',
  'Maldives',
  'Népal',
  'Pakistan',
  'Sri Lanka',

  // === ASIE DU SUD-EST ===
  'Birmanie',
  'Brunei',
  'Cambodge',
  'Indonésie',
  'Laos',
  'Malaisie',
  'Philippines',
  'Singapour',
  'Thaïlande',
  'Timor oriental',
  'Viêt Nam',

  // === ASIE DE L\'EST ===
  'Chine',
  'Corée du Nord',
  'Corée du Sud',
  'Japon',
  'Mongolie',
  'Taïwan',

  // === OCÉANIE ===
  'Australie',
  'Fidji',
  'Îles Cook',
  'Îles Marshall',
  'Îles Salomon',
  'Kiribati',
  'Micronésie',
  'Nauru',
  'Nouvelle-Zélande',
  'Palaos',
  'Papouasie-Nouvelle-Guinée',
  'Samoa',
  'Tonga',
  'Tuvalu',
  'Vanuatu',

  // Autre
  'Autre'
];

export const PAYS_SANS_TOUS = PAYS.filter(p => p !== 'Tous');

export const MATIERES = [
  'Toutes',
  // Sciences exactes
  'Mathématiques',
  'Physique',
  'Chimie',
  'Informatique',
  'Statistiques',

  // Sciences naturelles
  'Biologie',
  'Sciences de la Vie et de la Terre (SVT)',
  'Géologie',
  'Écologie',

  // Sciences humaines et sociales
  'Histoire',
  'Géographie',
  'Philosophie',
  'Sociologie',
  'Psychologie',
  'Anthropologie',

  // Langues
  'Français',
  'Anglais',
  'Espagnol',
  'Allemand',
  'Arabe',
  'Chinois',
  'Italien',
  'Portugais',

  // Arts et lettres
  'Littérature',
  'Arts plastiques',
  'Musique',
  'Théâtre',
  'Cinéma',

  // Sciences économiques et de gestion
  'Économie',
  'Gestion',
  'Comptabilité',
  'Finance',
  'Marketing',
  'Ressources Humaines',

  // Droit et sciences politiques
  'Droit',
  'Sciences politiques',
  'Relations internationales',

  // Médecine et santé
  'Médecine',
  'Pharmacie',
  'Sciences infirmières',
  'Kinésithérapie',
  'Dentaire',

  // Ingénierie
  'Génie civil',
  'Génie mécanique',
  'Génie électrique',
  'Génie chimique',
  'Génie informatique',
  'Génie industriel',

  // Spécialités universitaires
  'Architecture',
  'Urbanisme',
  'Communication',
  'Journalisme',
  'Agriculture',
  'Agronomie',
  'Vétérinaire',
  'Environnement',
  'Énergies renouvelables',
  'Design',
  'Mode',
  'Tourisme',
  'Hôtellerie',
  'Sport',
  'Éducation physique',

  // Autre
  'Autre'
];

export const MATIERES_SANS_TOUTES = MATIERES.filter(m => m !== 'Toutes');
