import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import defaultAvatar from '../assets/default.png'; // Vérifiez ce chemin d'importation

interface HeaderProps {
    otherUserPrenom?: string;
    otherUserNom?: string;
    otherUserPhoto?: string | null;
    otherUserVerified?: boolean;
    otherUserIsOnline?: boolean;
    otherUserIsTyping?: boolean; // Ajouté pour l'indicateur de frappe
    onGoBack: () => void;
    onViewProfile: () => void;
    // Ajoutez d'autres props si votre header gère des actions spécifiques
}

const Header: React.FC<HeaderProps> = ({
    otherUserPrenom,
    otherUserNom,
    otherUserPhoto,
    otherUserVerified,
    otherUserIsOnline,
    otherUserIsTyping,
    onGoBack,
    onViewProfile,
}) => {
    const displayName = otherUserPrenom && otherUserNom ? `${otherUserPrenom} ${otherUserNom}` : otherUserPrenom || 'Utilisateur';

    const renderStatus = () => {
        if (otherUserIsTyping) {
            return <Text style={styles.statusTextTyping}>est en train d'écrire...</Text>;
        }
        if (otherUserIsOnline) {
            return <Text style={styles.statusTextOnline}>En ligne</Text>;
        }
        return <Text style={styles.statusTextOffline}>Hors ligne</Text>; // Ou ne rien afficher si offline
    };

    return (
        <View style={styles.headerContainer}>
            <TouchableOpacity onPress={onGoBack} style={styles.backButton}>
                <Ionicons name="arrow-back" size={24} color="#fff" />
            </TouchableOpacity>

            <TouchableOpacity onPress={onViewProfile} style={styles.userInfoContainer}>
                <Image
                    source={otherUserPhoto ? { uri: otherUserPhoto } : defaultAvatar}
                    style={styles.avatar}
                />
                <View style={styles.textContainer}>
                    <Text style={styles.userName}>{displayName}</Text>
                    {renderStatus()}
                </View>
                {otherUserVerified && (
                    <Ionicons name="checkmark-circle" size={18} color="#007BFF" style={styles.verifiedIcon} />
                )}
            </TouchableOpacity>

            {/* Vous pouvez ajouter d'autres boutons d'action ici (ex: appel vidéo, options...) */}
            <View style={styles.rightIcons}>
                {/* <TouchableOpacity style={styles.iconButton}>
                    <Ionicons name="call-outline" size={24} color="#fff" />
                </TouchableOpacity>
                <TouchableOpacity style={styles.iconButton}>
                    <Ionicons name="videocam-outline" size={24} color="#fff" />
                </TouchableOpacity> */}
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    headerContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
        paddingHorizontal: 15,
        backgroundColor: '#8A2BE2', // Couleur de votre barre d'en-tête
        paddingTop: 40, // Pour gérer la découpe des téléphones (notch)
        justifyContent: 'space-between',
    },
    backButton: {
        padding: 5,
    },
    userInfoContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1, // Prend l'espace disponible
        marginLeft: 15,
    },
    avatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        marginRight: 10,
        backgroundColor: '#ccc', // Couleur de fond si l'image ne charge pas
    },
    textContainer: {
        flexDirection: 'column',
    },
    nameWithBadgeContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    userName: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
    },
    verifiedBadgeHeader: {
        width: 16,
        height: 16,
        marginLeft: 6,
    },
    statusTextOnline: {
        color: '#A0F0A0', // Vert clair pour en ligne
        fontSize: 12,
    },
    statusTextOffline: {
        color: '#ccc', // Gris pour hors ligne
        fontSize: 12,
    },
    statusTextTyping: {
        color: '#FFD700', // Jaune pour "est en train d'écrire..."
        fontSize: 12,
        fontStyle: 'italic',
    },
    verifiedIcon: {
        marginLeft: 5,
    },
    rightIcons: {
        flexDirection: 'row',
    },
    iconButton: {
        marginLeft: 15,
        padding: 5,
    },
});

export default Header;