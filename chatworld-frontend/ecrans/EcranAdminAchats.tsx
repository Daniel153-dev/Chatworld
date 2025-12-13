import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  StyleSheet,
  RefreshControl,
  Alert,
  ScrollView,
  StatusBar,
  Modal,
  Dimensions
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { TypeNavigation } from '../App';
import { useAuth } from '../fonctionecranmessage/useAuthSession';
import apiClient from '../src/apiClient';

const Colors = {
  primaryBackground: '#1a001a',
  secondaryBackground: '#330033',
  tertiaryBackground: '#4d004d',
  primaryText: '#ffffff',
  secondaryText: '#cccccc',
  accent: '#bb33ff',
  danger: '#ff4d4d',
  success: '#4CAF50',
  warning: '#FFA500',
  border: '#660066',
  darkOverlay: 'rgba(0,0,0,0.85)',
  shadowColor: '#000000',
};

type NavigationProp = NativeStackNavigationProp<TypeNavigation>;

interface ProductPurchase {
  id: number | string;
  product_id: string;
  buyer_id: string;
  seller_id: string;
  total_amount: number | null;
  seller_amount: number | null;
  commission_amount: number | null;
  commission_rate: number | null;
  status: 'pending' | 'completed' | 'failed' | 'refunded';
  payment_method: string;
  created_at: string;
  completed_at: string | null;

  // Informations produit
  product_name: string;
  product_description: string;
  product_price: number | null;
  product_images: string[];
  product_category: string;

  // Informations acheteur
  buyer_prenom: string;
  buyer_nom: string;
  buyer_username: string;
  buyer_photo: string | null;
  buyer_verified: boolean;

  // Informations vendeur
  seller_prenom: string;
  seller_nom: string;
  seller_username: string;
  seller_photo: string | null;
  seller_verified: boolean;
}

interface Stats {
  total_purchases: number;
  completed_purchases: number;
  pending_purchases: number;
  failed_purchases: number;
  total_revenue: number | string | null;
  total_commission: number | string | null;
  total_to_sellers: number | string | null;
}

const EcranAdminAchats: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();

  const [purchases, setPurchases] = useState<ProductPurchase[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingAdmin, setCheckingAdmin] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  const defaultUserPhoto = require('../assets/default.png');

  // Vérifier que l'utilisateur est admin
  useEffect(() => {
    const checkAdminStatus = async () => {
      try {
        const response = await apiClient.get('/auth/me');
        console.log('📡 Vérification admin:', response.data);
        if (response.data && response.data.data && response.data.data.user && response.data.data.user.is_admin) {
          setIsAdmin(true);
        } else {
          Alert.alert('Accès refusé', 'Vous devez être administrateur pour accéder à cette page.');
          navigation.goBack();
        }
      } catch (error) {
        console.error('❌ Erreur vérification statut admin:', error);
        Alert.alert('Erreur', 'Impossible de vérifier vos privilèges');
        navigation.goBack();
      } finally {
        setCheckingAdmin(false);
      }
    };

    checkAdminStatus();
  }, [navigation]);

  const fetchPurchases = useCallback(async (pageNum: number = 1, refresh: boolean = false) => {
    try {
      if (refresh) {
        setRefreshing(true);
      } else if (pageNum === 1) {
        setLoading(true);
      }

      console.log('📡 Chargement achats de produits:', `/admin/product-purchases?page=${pageNum}&limit=20`);
      const response = await apiClient.get(`/admin/product-purchases?page=${pageNum}&limit=20`);
      console.log('✅ Réponse reçue:', response.data);

      if (response.data && response.data.success) {
        if (refresh || pageNum === 1) {
          setPurchases(response.data.purchases);
        } else {
          setPurchases(prev => [...prev, ...response.data.purchases]);
        }

        setHasMore(response.data.pagination.currentPage < response.data.pagination.totalPages);
      } else {
        Alert.alert('Erreur', response.data?.message || 'Impossible de charger les achats');
      }
    } catch (error: any) {
      console.error('❌ Erreur chargement achats:', error);
      console.error('Details:', error.response?.data);
      Alert.alert('Erreur', 'Impossible de charger les achats');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const fetchStats = useCallback(async () => {
    try {
      console.log('📡 Chargement statistiques achats:', '/admin/product-purchases/stats');
      const response = await apiClient.get('/admin/product-purchases/stats');
      console.log('✅ Statistiques reçues:', response.data);

      if (response.data && response.data.success) {
        setStats(response.data.stats);
      }
    } catch (error: any) {
      console.error('❌ Erreur chargement statistiques:', error);
      console.error('Details:', error.response?.data);
    }
  }, []);

  useEffect(() => {
    if (isAdmin && !checkingAdmin) {
      fetchPurchases(1);
      fetchStats();
    }
  }, [isAdmin, checkingAdmin, fetchPurchases, fetchStats]);

  const onRefresh = useCallback(() => {
    setPage(1);
    fetchPurchases(1, true);
    fetchStats();
  }, [fetchPurchases, fetchStats]);

  const loadMore = useCallback(() => {
    if (!loading && hasMore) {
      const nextPage = page + 1;
      setPage(nextPage);
      fetchPurchases(nextPage);
    }
  }, [loading, hasMore, page, fetchPurchases]);

  const navigateToProfile = useCallback((userId: string) => {
    navigation.navigate('AutreProfilUtilisateur', { userId });
  }, [navigation]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return '#10B981';
      case 'pending':
        return '#F59E0B';
      case 'failed':
        return '#EF4444';
      case 'refunded':
        return '#6B7280';
      default:
        return '#6B7280';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'completed':
        return 'Complété';
      case 'pending':
        return 'En attente';
      case 'failed':
        return 'Échoué';
      case 'refunded':
        return 'Remboursé';
      default:
        return status;
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatPrice = (price: number | undefined | null) => {
    if (price === undefined || price === null || isNaN(price)) {
      return '0.00 €';
    }
    return `${price.toFixed(2)} €`;
  };

  const renderUserCard = (
    userId: string,
    prenom: string,
    nom: string,
    photo: string | null,
    verified: boolean,
    label: string
  ) => {
    // Vérifier si la photo est une URL valide
    const isValidPhoto = photo &&
                         photo !== 'default_photo_url' &&
                         (photo.startsWith('http://') || photo.startsWith('https://') || photo.startsWith('file://'));

    return (
      <TouchableOpacity
        style={styles.userCard}
        onPress={() => navigateToProfile(userId)}
      >
        <Text style={styles.userLabel}>{label}</Text>
        <View style={styles.userInfo}>
          <Image
            source={isValidPhoto ? { uri: photo } : defaultUserPhoto}
            style={styles.userAvatar}
          />
          <View style={styles.userDetails}>
            <View style={styles.nameRow}>
              <Text style={styles.userName}>{prenom} {nom}</Text>
              {verified && (
                <Image
                  source={require('../assets/badge_bleu.png')}
                  style={styles.verifiedBadge}
                />
              )}
            </View>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#6B7280" />
        </View>
      </TouchableOpacity>
    );
  };

  const renderPurchaseItem = ({ item }: { item: ProductPurchase }) => {
    // Gérer les product_images (peut être string JSON ou array)
    let productImage = null;
    try {
      if (item.product_images) {
        if (Array.isArray(item.product_images) && item.product_images.length > 0) {
          productImage = item.product_images[0];
        } else if (typeof item.product_images === 'string') {
          const parsed = JSON.parse(item.product_images);
          if (Array.isArray(parsed) && parsed.length > 0) {
            productImage = parsed[0];
          }
        }
      }
    } catch (e) {
      console.error('Erreur parsing product_images:', e);
    }

    return (
      <View style={styles.purchaseCard}>
        {/* En-tête avec statut et date */}
        <View style={styles.purchaseHeader}>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
            <Text style={styles.statusText}>{getStatusText(item.status)}</Text>
          </View>
          <Text style={styles.dateText}>{formatDate(item.created_at)}</Text>
        </View>

        {/* Informations du produit */}
        <View style={styles.productSection}>
          <Text style={styles.sectionTitle}>Produit</Text>
          <View style={styles.productInfo}>
            {productImage ? (
              <TouchableOpacity onPress={() => {
                setSelectedImage(productImage);
                setModalVisible(true);
              }}>
                <Image
                  source={{ uri: productImage }}
                  style={styles.productImage}
                  defaultSource={require('../assets/icon.png')}
                />
              </TouchableOpacity>
            ) : (
              <View style={[styles.productImage, { backgroundColor: Colors.tertiaryBackground, alignItems: 'center', justifyContent: 'center' }]}>
                <Ionicons name="image-outline" size={32} color={Colors.secondaryText} />
              </View>
            )}
            <View style={styles.productDetails}>
              <Text style={styles.productName} numberOfLines={2}>{item.product_name}</Text>
              <Text style={styles.productCategory}>{item.product_category}</Text>
              <Text style={styles.productPrice}>{formatPrice(item.product_price ?? 0)}</Text>
            </View>
          </View>
        </View>

        {/* Informations acheteur */}
        {renderUserCard(
          item.buyer_id,
          item.buyer_prenom,
          item.buyer_nom,
          item.buyer_photo,
          item.buyer_verified,
          'Acheteur'
        )}

        {/* Informations vendeur */}
        {renderUserCard(
          item.seller_id,
          item.seller_prenom,
          item.seller_nom,
          item.seller_photo,
          item.seller_verified,
          'Vendeur'
        )}

        {/* Informations financières */}
        <View style={styles.financialSection}>
          <Text style={styles.sectionTitle}>Détails financiers</Text>
          <View style={styles.financialRow}>
            <Text style={styles.financialLabel}>Montant total :</Text>
            <Text style={styles.financialValue}>{formatPrice(item.total_amount ?? 0)}</Text>
          </View>
          <View style={styles.financialRow}>
            <Text style={styles.financialLabel}>Commission ({item.commission_rate ?? 0}%) :</Text>
            <Text style={[styles.financialValue, styles.commissionValue]}>
              {formatPrice(item.commission_amount ?? 0)}
            </Text>
          </View>
          <View style={styles.financialRow}>
            <Text style={styles.financialLabel}>Montant vendeur :</Text>
            <Text style={styles.financialValue}>{formatPrice(item.seller_amount ?? 0)}</Text>
          </View>
        </View>

        {/* ID de transaction */}
        <Text style={styles.transactionId}>ID: {String(item.id)}</Text>
      </View>
    );
  };

  const renderStats = () => {
    if (!stats) return null;

    return (
      <View style={styles.statsContainer}>
        <Text style={styles.statsTitle}>Statistiques globales</Text>
        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{stats.total_purchases}</Text>
            <Text style={styles.statLabel}>Total achats</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statValue, { color: '#10B981' }]}>
              {stats.completed_purchases}
            </Text>
            <Text style={styles.statLabel}>Complétés</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statValue, { color: '#F59E0B' }]}>
              {stats.pending_purchases}
            </Text>
            <Text style={styles.statLabel}>En attente</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statValue, { color: '#EF4444' }]}>
              {stats.failed_purchases}
            </Text>
            <Text style={styles.statLabel}>Échoués</Text>
          </View>
        </View>
        <View style={styles.revenueSection}>
          <View style={styles.revenueRow}>
            <Text style={styles.revenueLabel}>Revenu total :</Text>
            <Text style={styles.revenueValue}>{formatPrice(Number(stats.total_revenue) || 0)}</Text>
          </View>
          <View style={styles.revenueRow}>
            <Text style={styles.revenueLabel}>Commission totale :</Text>
            <Text style={[styles.revenueValue, styles.commissionValue]}>
              {formatPrice(Number(stats.total_commission) || 0)}
            </Text>
          </View>
          <View style={styles.revenueRow}>
            <Text style={styles.revenueLabel}>Versé aux vendeurs :</Text>
            <Text style={styles.revenueValue}>{formatPrice(Number(stats.total_to_sellers) || 0)}</Text>
          </View>
        </View>
      </View>
    );
  };

  if (checkingAdmin || (loading && page === 1)) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>
          {checkingAdmin ? 'Vérification des privilèges...' : 'Chargement des achats...'}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.fullScreenContainer}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.primaryBackground} />
      <SafeAreaView style={styles.safeAreaHeader}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={Colors.primaryText} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Achats de produits</Text>
          <View style={styles.headerRight} />
        </View>
      </SafeAreaView>

      <FlatList
        data={purchases}
        renderItem={renderPurchaseItem}
        keyExtractor={(item) => String(item.id)}
        ListHeaderComponent={renderStats}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#007AFF"
          />
        }
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        ListFooterComponent={
          loading && page > 1 ? (
            <ActivityIndicator size="small" color="#007AFF" style={styles.footerLoader} />
          ) : null
        }
        ListEmptyComponent={
          !loading ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="cart-outline" size={64} color="#D1D5DB" />
              <Text style={styles.emptyText}>Aucun achat de produit</Text>
            </View>
          ) : null
        }
        contentContainerStyle={styles.listContent}
      />

      {/* Modal pour afficher l'image en grand */}
      <Modal
        visible={modalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <TouchableOpacity
            style={styles.modalOverlay}
            activeOpacity={1}
            onPress={() => setModalVisible(false)}
          >
            <View style={styles.modalContent}>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setModalVisible(false)}
              >
                <Ionicons name="close-circle" size={40} color="#fff" />
              </TouchableOpacity>
              {selectedImage && (
                <Image
                  source={{ uri: selectedImage }}
                  style={styles.modalImage}
                  resizeMode="contain"
                />
              )}
            </View>
          </TouchableOpacity>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  fullScreenContainer: {
    flex: 1,
    backgroundColor: Colors.primaryBackground,
  },
  safeAreaHeader: {
    backgroundColor: Colors.primaryBackground,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  container: {
    flex: 1,
    backgroundColor: Colors.primaryBackground,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.primaryBackground,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: Colors.secondaryText,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.primaryText,
  },
  headerRight: {
    width: 40,
  },
  listContent: {
    padding: 16,
    paddingBottom: 32,
  },
  statsContainer: {
    backgroundColor: Colors.secondaryBackground,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statsTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.primaryText,
    marginBottom: 12,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -6,
    marginBottom: 16,
  },
  statCard: {
    width: '50%',
    padding: 12,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.primaryText,
  },
  statLabel: {
    fontSize: 12,
    color: Colors.secondaryText,
    marginTop: 4,
  },
  revenueSection: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 12,
  },
  revenueRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  revenueLabel: {
    fontSize: 14,
    color: Colors.secondaryText,
  },
  revenueValue: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.primaryText,
  },
  commissionValue: {
    color: Colors.success,
  },
  purchaseCard: {
    backgroundColor: Colors.secondaryBackground,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  purchaseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  statusText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '600',
  },
  dateText: {
    fontSize: 12,
    color: Colors.secondaryText,
  },
  productSection: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.accent,
    marginBottom: 8,
  },
  productInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  productImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
    marginRight: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  productDetails: {
    flex: 1,
  },
  productName: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.primaryText,
    marginBottom: 4,
  },
  productCategory: {
    fontSize: 12,
    color: Colors.secondaryText,
    marginBottom: 4,
  },
  productPrice: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.accent,
  },
  userCard: {
    backgroundColor: Colors.tertiaryBackground,
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  userLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.accent,
    marginBottom: 8,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  userAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  userDetails: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  userName: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.primaryText,
    marginRight: 4,
  },
  verifiedBadge: {
    width: 16,
    height: 16,
  },
  userUsername: {
    fontSize: 12,
    color: Colors.secondaryText,
  },
  financialSection: {
    backgroundColor: Colors.tertiaryBackground,
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  financialRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  financialLabel: {
    fontSize: 14,
    color: Colors.secondaryText,
  },
  financialValue: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.primaryText,
  },
  transactionId: {
    fontSize: 11,
    color: Colors.secondaryText,
    fontFamily: 'monospace',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 64,
  },
  emptyText: {
    fontSize: 16,
    color: Colors.secondaryText,
    marginTop: 12,
  },
  footerLoader: {
    marginVertical: 16,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalOverlay: {
    flex: 1,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalImage: {
    width: Dimensions.get('window').width,
    height: Dimensions.get('window').height * 0.8,
  },
  closeButton: {
    position: 'absolute',
    top: 50,
    right: 20,
    zIndex: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 20,
  },
});

export default EcranAdminAchats;
