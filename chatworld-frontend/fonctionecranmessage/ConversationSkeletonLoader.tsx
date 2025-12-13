import React from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import LinearGradient from 'react-native-linear-gradient'; // Assurez-vous d'installer cette dépendance

const { width } = Dimensions.get('window');

const SkeletonItem: React.FC = () => (
    <View style={styles.skeletonItem}>
        <View style={styles.avatarPlaceholder} />
        <View style={styles.contentPlaceholder}>
            <View style={styles.linePlaceholderShort} />
            <View style={styles.linePlaceholderLong} />
        </View>
    </View>
);

const ConversationSkeletonLoader: React.FC = () => {
    // Rendre plusieurs SkeletonItem pour simuler une liste
    return (
        <View style={styles.container}>
            <SkeletonItem />
            <SkeletonItem />
            <SkeletonItem />
            <SkeletonItem />
            <SkeletonItem />
            <SkeletonItem />
            <SkeletonItem />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        paddingHorizontal: 15,
        paddingTop: 10,
    },
    skeletonItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
    },
    avatarPlaceholder: {
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: '#e0e0e0', // Couleur de base du gris pour le placeholder
        marginRight: 15,
    },
    contentPlaceholder: {
        flex: 1,
        justifyContent: 'center',
    },
    linePlaceholderShort: {
        width: '60%',
        height: 16,
        backgroundColor: '#e0e0e0',
        borderRadius: 4,
        marginBottom: 8,
    },
    linePlaceholderLong: {
        width: '90%',
        height: 14,
        backgroundColor: '#e0e0e0',
        borderRadius: 4,
    },
    // Si vous souhaitez un effet de "vague" de chargement (shimmer effect), vous aurez besoin de LinearGradient
    // et vous devrez envelopper vos placeholders avec :
    // <LinearGradient
    //     colors={['#e0e0e0', '#f0f0f0', '#e0e0e0']}
    //     start={{ x: 0, y: 0 }}
    //     end={{ x: 1, y: 0 }}
    //     style={{ /* votre style de placeholder */ }}
    // />
});

export default ConversationSkeletonLoader;