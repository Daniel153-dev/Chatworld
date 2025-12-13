import { format, isToday, isYesterday } from 'date-fns';
import { fr } from 'date-fns/locale';

/**
 * Formate une date de message pour l'affichage.
 * @param date Le timestamp, Date, ou la chaîne de date.
 * @returns La chaîne de date formatée.
 */
export const formatMessageDateTime = (date: any): string => {
    // Étape 1 : Vérifiez si la date est manquante ou invalide
    if (!date) {
        return '';
    }

    let parsedDate: Date;

    // Étape 2 : Convertissez la date en objet Date
    if (date.toDate) { // Gère le cas où c'est un objet Timestamp de Firebase
        parsedDate = date.toDate();
    } else if (typeof date === 'string') {
        // Gère le cas où c'est une chaîne de caractères ISO (comme dans vos logs)
        parsedDate = new Date(date);
    } else {
        // Gère le cas où c'est déjà un objet Date
        parsedDate = date;
    }

    // Si la conversion échoue, retournez une chaîne vide pour éviter une erreur
    if (isNaN(parsedDate.getTime())) {
        
        return '';
    }

    const now = new Date();
    const dateToFormat = new Date(parsedDate);

    // Étape 3 : Gérez les formats selon votre logique
    if (isToday(dateToFormat)) {
        return format(dateToFormat, 'HH:mm', { locale: fr });
    }

    if (isYesterday(dateToFormat)) {
        return 'Hier';
    }

    // Pour les dates de la même année
    if (dateToFormat.getFullYear() === now.getFullYear()) {
        return format(dateToFormat, 'dd MMM', { locale: fr });
    }

    // Pour les années précédentes
    return format(dateToFormat, 'dd/MM/yyyy', { locale: fr });
};