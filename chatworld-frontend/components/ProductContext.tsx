import React, { createContext, useState, useContext, ReactNode, useEffect, useCallback } from 'react';
import { Alert } from 'react-native';
import apiClient from '../src/apiClient';

// --- Interfaces de Type ---

interface UserInfo {
  id: string;
  nom: string;
  prenom: string;
  badge_verified: boolean;
  pays: string;
}

export interface Produit {
  id: string;
  nom: string;
  prix: number;
  pays: string;
  photoUri: string; // Ancien champ pour compatibilité
  photo_url?: string; // Nouveau champ de la base de données
  stock: number;
  categorie: string;
  user_id: string;
  utilisateur: UserInfo;
  user_interested?: boolean; // Indique si l'utilisateur courant a exprimé un intérêt
  interest_count?: number;  // Nombre total d'utilisateurs intéressés
}

interface ProductContextType {
  products: Produit[];
  loading: boolean;
  error: string | null;
  addProduct: (newProduct: Produit) => Promise<boolean>;
  fetchProducts: () => Promise<void>;
  fetchMyProducts: () => Promise<void>;
}

const ProductContext = createContext<ProductContextType | undefined>(undefined);

export const ProductProvider = ({ children }: { children: ReactNode }) => {
  const [products, setProducts] = useState<Produit[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const loadProducts = useCallback(async (userId: string | undefined = undefined) => {
    setLoading(true);
    setError(null);
    try {
      let response;
      if (userId) {
        console.log("Chargement des produits pour l'utilisateur:", userId);
        response = await apiClient.get(`/products?user_id=${userId}`);
      } else {
        console.log("Chargement de tous les produits.");
        response = await apiClient.get('/products');
      }

      if (response.status !== 200) {
        throw new Error('Erreur lors de la récupération des produits.');
      }

      const data = response.data.data || response.data;
      const loadedProducts: Produit[] = data.map((item: any) => {
        console.log('🛍️ [PRODUCT CONTEXT] Mapping produit:', {
          id: item.id,
          nom: item.nom,
          user_nom: item.user_nom,
          user_prenom: item.user_prenom,
          badge_verified: item.badge_verified,
          pays_produit: item.pays,
          fullItem: item
        });

        return {
          id: item.id,
          nom: item.nom,
          prix: item.prix,
          pays: item.pays,
          photoUri: item.photo_url,
          stock: item.stock,
          categorie: item.categorie,
          user_id: item.user_id,
          user_interested: item.user_interested || false, // Intérêt de l'utilisateur courant
          interest_count: item.interest_count || 0, // Nombre total d'intérêts
          // Le backend retourne les données utilisateur sous forme de propriétés plates
          utilisateur: {
            id: item.user_id || 'unknown',
            nom: item.user_nom || 'Inconnu',
            prenom: item.user_prenom || '',
            badge_verified: item.badge_verified || false,
            pays: item.user_pays || item.pays || '', // Préférer le pays de l'utilisateur, sinon celui du produit
          },
        };
      });
      setProducts(loadedProducts);

    } catch (err: any) {
      console.error("Erreur lors du chargement des produits:", err.message);
      setError("Impossible de charger les produits: " + err.message);
      Alert.alert("Erreur de chargement", "Problème lors de la récupération des produits. Veuillez réessayer.");
      setProducts([]); // S'assurer que la liste est vide en cas d'erreur
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchProducts = useCallback(async () => {
    await loadProducts();
  }, [loadProducts]);

  const fetchMyProducts = useCallback(async () => {
    try {
      // Récupérer l'utilisateur actuel depuis l'API
      const userResponse = await apiClient.get('/auth/me');
      const userId = userResponse.data?.data?.user?.id;

      if (userId) {
        await loadProducts(userId);
      } else {
        setError("Vous devez être connecté pour voir vos produits.");
        setProducts([]);
        setLoading(false);
      }
    } catch (error) {
      console.error("Erreur lors de la récupération de l'utilisateur:", error);
      setError("Vous devez être connecté pour voir vos produits.");
      setProducts([]);
      setLoading(false);
    }
  }, [loadProducts]);

  // Ne pas charger les produits automatiquement au démarrage
  // Les produits seront chargés quand nécessaire via fetchProducts() ou fetchMyProducts()

  const addProduct = async (newProduct: Produit): Promise<boolean> => {
    try {
      const response = await apiClient.post('/products', {
        nom: newProduct.nom,
        prix: newProduct.prix,
        pays: newProduct.pays,
        photo_url: newProduct.photoUri,
        stock: newProduct.stock,
        categorie: newProduct.categorie,
        user_id: newProduct.utilisateur.id,
      });

      if (response.status !== 200 && response.status !== 201) {
        throw new Error('Erreur lors de l\'ajout du produit.');
      }

      const data = response.data.data || response.data;
      const insertedProduct: Produit = {
        id: data.id,
        nom: data.nom,
        prix: data.prix,
        pays: data.pays,
        photoUri: data.photo_url,
        stock: data.stock,
        categorie: data.categorie,
        user_id: data.user_id,
        utilisateur: newProduct.utilisateur,
      };
      setProducts((prevProducts) => [...prevProducts, insertedProduct]);
      return true;
    } catch (err: any) {
      console.error("Erreur lors de l'ajout du produit:", err.message);
      Alert.alert("Erreur", "Problème lors de l'ajout du produit: " + err.message);
      return false;
    }
  };

  return (
    <ProductContext.Provider value={{ products, loading, error, addProduct, fetchProducts, fetchMyProducts }}>
      {children}
    </ProductContext.Provider>
  );
};

export const useProducts = () => {
  const context = useContext(ProductContext);
  if (context === undefined) {
    throw new Error('useProducts doit être utilisé dans un ProductProvider');
  }
  return context;
};