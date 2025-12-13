import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import apiClient from '../src/apiClient'; // Importez votre client d'API Express
import AsyncStorage from '@react-native-async-storage/async-storage';

interface RatingGaugeProps {
    photoId: string;
    initialTotalRating: number;
    initialRatingCount: number;
}

const RatingGauge = ({ photoId, initialTotalRating, initialRatingCount }: RatingGaugeProps) => {
    const [totalRating, setTotalRating] = useState(initialTotalRating);
    const [ratingCount, setRatingCount] = useState(initialRatingCount);
    const [userRating, setUserRating] = useState(0);
    const [loading, setLoading] = useState(true);
    const [currentUserId, setCurrentUserId] = useState(null);

    const averageRating = ratingCount > 0 ? (totalRating / ratingCount) : 0;
    const maxStars = 5;

    const fetchUserAndRating = useCallback(async () => {
        try {
            // Récupérer l'ID de l'utilisateur depuis le stockage local
            const userIdFromStorage = await AsyncStorage.getItem('user_id');
            if (!userIdFromStorage) {
                setLoading(false);
                return;
            }
            setCurrentUserId(userIdFromStorage);

            // Requête pour obtenir la note de l'utilisateur
            const response = await apiClient.api.get(`/photos/${photoId}/ratings/${userIdFromStorage}`);
            if (response.data && response.data.rating) {
                setUserRating(response.data.rating);
            }
        } catch (err) {
            console.error("Erreur lors de la récupération de la note de l'utilisateur:", err);
            // La note n'existe pas, ce qui est attendu pour un nouvel utilisateur
        } finally {
            setLoading(false);
        }
    }, [photoId]);

    useEffect(() => {
        fetchUserAndRating();
    }, [fetchUserAndRating]);

    const handleRate = async (ratingValue: number) => {
        if (!currentUserId) {
            Alert.alert("Erreur", "Vous devez être connecté pour noter une photo.");
            return;
        }

        const oldUserRating = userRating;
        const oldTotalRating = totalRating;
        const oldRatingCount = ratingCount;

        // Mise à jour optimiste de l'UI
        const newTotalRating = oldTotalRating + ratingValue - oldUserRating;
        const newRatingCount = oldUserRating > 0 ? oldRatingCount : oldRatingCount + 1;
        
        setUserRating(ratingValue);
        setTotalRating(newTotalRating);
        setRatingCount(newRatingCount);
        
        try {
            // Appel à l'API pour enregistrer la note et mettre à jour la photo
            const response = await apiClient.api.post(`/photos/${photoId}/rate`, {
                userId: currentUserId,
                rating: ratingValue
            });

            if (response.status !== 200) {
                throw new Error(response.data?.message || "Échec de l'enregistrement de la note.");
            }

        } catch (err) {
            console.error("Erreur lors de l'enregistrement de la note:", err);
            Alert.alert("Erreur", "Impossible d'enregistrer votre note.");
            // Rétablissement des valeurs initiales en cas d'échec
            setUserRating(oldUserRating);
            setTotalRating(oldTotalRating);
            setRatingCount(oldRatingCount);
        }
    };

    if (loading) {
        return <ActivityIndicator size="small" color="#fff" style={styles.loader} />;
    }

    return (
        <View style={styles.container}>
            <View style={styles.starsContainer}>
                {[...Array(maxStars)].map((_, index) => {
                    const starValue = index + 1;
                    return (
                        <TouchableOpacity
                            key={index}
                            onPress={() => handleRate(starValue)}
                        >
                            <Ionicons
                                name={starValue <= userRating ? 'star' : 'star-outline'}
                                size={24}
                                color="#FFD700"
                                style={styles.star}
                            />
                        </TouchableOpacity>
                    );
                })}
            </View>
            <View style={styles.ratingInfo}>
                <Text style={styles.ratingText}>{averageRating.toFixed(1)}</Text>
                <Text style={styles.ratingCount}>({ratingCount})</Text>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    starsContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    star: {
        marginHorizontal: 1,
    },
    ratingInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        marginLeft: 10,
    },
    ratingText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: 'bold',
    },
    ratingCount: {
        color: '#888',
        fontSize: 12,
        marginLeft: 5,
    },
    loader: {
        marginHorizontal: 10,
    },
});

export default RatingGauge;
