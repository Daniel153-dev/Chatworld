import React from 'react';
import { View, Text, StyleSheet, Linking, TouchableOpacity, SafeAreaView, Platform, StatusBar, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { TypeNavigation } from '../App';

// --- Import de l'image locale ---
const ServiceClientImage = require('../assets/service_client.png');

type Props = NativeStackScreenProps<TypeNavigation, 'ServiceClient'>;

// --- Palette de couleurs violet sombre (réutilisée) ---
const Colors = {
    accent: '#bb33ff',
    border: '#660066',
    black: '#000',
    buttonDisabled: '#7733cc',
    cardBackground: '#2a002a',
    danger: '#ff4d4d',
    inputBackground: '#400040',
    placeholderText: '#999999',
    primaryBackground: '#1a001a',
    primaryText: '#ffffff',
    secondaryBackground: '#330033',
    secondaryText: '#cccccc',
    success: '#4CAF50',
    tertiaryBackground: '#4d004d',
};

const EcranServiceClient = ({ navigation }: Props) => {
    return (
        <SafeAreaView style={styles.fullScreenContainer}>
            <View style={styles.header}>
                <TouchableOpacity
                    onPress={() => navigation.goBack()}
                    style={styles.backButton}
                >
                    <Ionicons name="arrow-back" size={24} color={Colors.primaryText} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Service Client</Text>
            </View>
            <View style={styles.contentContainer}>
                <Image
                    source={ServiceClientImage}
                    style={styles.headerImage}
                    resizeMode="contain"
                />
                <Text style={styles.description}>
                    Nous sommes l&apos;à pour vous aider ! Contactez-nous via les options ci-dessous.
                </Text>

                <TouchableOpacity
                    style={styles.contactButton}
                    onPress={() => Linking.openURL('mailto:chatworld237@gmail.com')}
                >
                    <Text style={styles.contactButtonText}>📧 Envoyer un e-mail</Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={styles.contactButton}
                    onPress={() => Linking.openURL('tel:+237655205136')}
                >
                    <Text style={styles.contactButtonText}>📞 Appeler le support</Text>
                </TouchableOpacity>

                <Text style={styles.info}>
                    Nos heures d&apos;ouverture : Lundi - Vendredi, 9h - 17h (heure locale).
                </Text>
            </View>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    fullScreenContainer: {
        flex: 1,
        backgroundColor: Colors.primaryBackground,
        paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 15,
        paddingHorizontal: 20,
        backgroundColor: Colors.secondaryBackground,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    headerTitle: {
        fontSize: 22,
        fontWeight: 'bold',
        color: Colors.primaryText,
        textAlign: 'center',
        flex: 1,
    },
    backButton: {
        position: 'absolute',
        left: 20,
        zIndex: 1,
    },
    contentContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
    },
    headerImage: {
        width: 200,
        height: 200,
        marginBottom: 20,
    },
    description: {
        color: Colors.secondaryText,
        fontSize: 16,
        marginBottom: 30,
        textAlign: 'center',
    },
    contactButton: {
        alignItems: 'center',
        backgroundColor: Colors.accent,
        borderRadius: 10,
        elevation: 5,
        marginBottom: 15,
        paddingHorizontal: 30,
        paddingVertical: 15,
        shadowColor: Colors.black,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
        width: '80%',
    },
    contactButtonText: {
        color: Colors.primaryText,
        fontSize: 18,
        fontWeight: '600',
    },
    info: {
        color: Colors.secondaryText,
        fontSize: 14,
        marginTop: 20,
        textAlign: 'center',
    },
});

export default EcranServiceClient;
