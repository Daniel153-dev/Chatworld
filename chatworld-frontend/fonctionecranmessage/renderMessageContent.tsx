import React from 'react';
import { Text, Image, StyleSheet, Dimensions, TouchableOpacity, View } from 'react-native';
import ParsedText from 'react-native-parsed-text'; // Assurez-vous d'avoir cette dépendance installée
import ImageView from 'react-native-image-viewing'; // Assurez-vous d'avoir cette dépendance installée
import StoryReplyPreview from '../components/StoryReplyPreview';
import ProductMessageCard from '../components/ProductMessageCard';

// Typage des props pour le composant MessageContent
interface MessageContentProps {
  content: string | null;
  storyId?: string;
  storyMediaUrl?: string;
  storyMediaType?: 'image' | 'video';
  storyCaption?: string;
  messageType?: string;
  productData?: string | null;
  currentUserId?: string;
  onBuyProduct?: (productData: any) => void;
}

const windowWidth = Dimensions.get('window').width;

const MessageContent: React.FC<MessageContentProps> = ({
  content,
  storyId,
  storyMediaUrl,
  storyMediaType,
  storyCaption,
  messageType,
  productData,
  currentUserId,
  onBuyProduct
}) => {
  const [isImageViewerVisible, setIsImageViewerVisible] = React.useState(false);
  const [currentImageUri, setCurrentImageUri] = React.useState<string | null>(null);

  // DEBUG: Log pour vérifier les données
  React.useEffect(() => {
    if (storyId || storyMediaUrl || storyMediaType) {
      console.log('📱 MessageContent - Story data received:', {
        storyId,
        storyMediaUrl,
        storyMediaType,
        storyCaption,
        content
      });
    }
    if (messageType && (messageType === 'product_inquiry' || messageType === 'product_purchase_confirmation')) {
      console.log('🛒 MessageContent - Product message received:', {
        messageType,
        productData,
        currentUserId
      });
    }
  }, [storyId, storyMediaUrl, storyMediaType, storyCaption, content, messageType, productData, currentUserId]);

  // Vérifier si c'est un message de produit
  if (messageType === 'product_inquiry' || messageType === 'product_purchase_confirmation') {
    if (!productData) {
      console.warn('⚠️ Message produit sans données:', messageType);
      return <Text style={styles.messageText}>{content || 'Produit'}</Text>;
    }

    try {
      const parsedProductData = typeof productData === 'string' ? JSON.parse(productData) : productData;

      // Pour les confirmations d'achat, afficher un message de succès
      if (messageType === 'product_purchase_confirmation') {
        return (
          <View style={styles.purchaseConfirmationContainer}>
            <Text style={styles.purchaseConfirmationIcon}>✅</Text>
            <Text style={styles.purchaseConfirmationTitle}>Achat confirmé</Text>
            <Text style={styles.purchaseConfirmationText}>
              {parsedProductData.productName || 'Produit'} - {parsedProductData.totalAmount?.toFixed(2) || '0.00'}€
            </Text>
            <Text style={styles.purchaseConfirmationDetails}>
              Le vendeur a reçu {parsedProductData.sellerAmount?.toFixed(2) || '0.00'}€
            </Text>
          </View>
        );
      }

      // Pour les demandes d'achat, afficher le texte ET la carte produit
      const isOwnProduct = currentUserId === parsedProductData.seller?.id;

      return (
        <View>
          {content && (
            <Text style={styles.productInquiryText}>
              {content}
            </Text>
          )}
          <ProductMessageCard
            productData={parsedProductData}
            onBuyPress={() => {
              console.log('🛒 Achat produit cliqué:', parsedProductData);
              if (onBuyProduct) {
                onBuyProduct(parsedProductData);
              }
            }}
            isOwnProduct={isOwnProduct}
          />
        </View>
      );
    } catch (error) {
      console.error('❌ Erreur parsing productData:', error);
      return <Text style={styles.messageText}>{content || 'Erreur affichage produit'}</Text>;
    }
  }

  if (!content) {
    return null;
  }

  // Vérifier si c'est une réponse à une story
  if (storyId && storyMediaUrl && storyMediaType) {
    console.log('✅ Affichage StoryReplyPreview avec:', { storyMediaUrl, storyMediaType, storyCaption, content, replyMessage: content });
    return (
      <StoryReplyPreview
        storyMediaUrl={storyMediaUrl}
        storyMediaType={storyMediaType}
        storyCaption={storyCaption}
        replyMessage={content}
      />
    );
  }

  // Fonction pour vérifier si le contenu est une URL d'image valide
  const isImageUrl = (text: string) => {
    return (text.startsWith('http://') || text.startsWith('https://')) &&
           (text.endsWith('.png') || text.endsWith('.jpg') || text.endsWith('.jpeg') || text.endsWith('.gif'));
  };

  if (isImageUrl(content)) {
    return (
      <>
        <TouchableOpacity
          onPress={() => {
            setCurrentImageUri(content);
            setIsImageViewerVisible(true);
          }}
        >
          <Image
            source={{ uri: content }}
            style={styles.messageImage}
          />
        </TouchableOpacity>
        {isImageViewerVisible && (
          <ImageView
            images={[{ uri: currentImageUri || '' }]}
            imageIndex={0}
            visible={isImageViewerVisible}
            onRequestClose={() => setIsImageViewerVisible(false)}
            swipeToCloseEnabled={true}
            doubleTapToZoomEnabled={true}
          />
        )}
      </>
    );
  }

  // Si ce n'est pas une image, rendre le texte parsé
  return (
    <ParsedText
      style={styles.messageText}
      parse={[
        { type: 'url', style: styles.url, onPress: (url) => console.log(`URL cliquée: ${url}`) },
        { type: 'email', style: styles.email, onPress: (email) => console.log(`Email cliqué: ${email}`) },
        // Ajoutez d'autres types de parsing si nécessaire (ex: mentions @, hashtags #)
      ]}
      childrenProps={{ allowFontScaling: false }}
    >
      {content}
    </ParsedText>
  );
};

const styles = StyleSheet.create({
  messageText: {
    fontSize: 16,
    color: '#000',
  },
  messageImage: {
    width: windowWidth * 0.6, // Ajustez la largeur selon vos besoins
    height: windowWidth * 0.6, // Ajustez la hauteur pour conserver le ratio
    borderRadius: 8,
    resizeMode: 'cover',
  },
  url: {
    color: '#007AFF', // Couleur pour les URLs
    textDecorationLine: 'underline',
  },
  email: {
    color: '#007AFF', // Couleur pour les emails
    textDecorationLine: 'underline',
  },
  productInquiryText: {
    fontSize: 15,
    color: '#ffffff',
    fontWeight: '500',
    marginBottom: 10,
    paddingHorizontal: 4,
  },
  purchaseConfirmationContainer: {
    backgroundColor: '#1a4d1a',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#4CAF50',
    marginVertical: 4,
  },
  purchaseConfirmationIcon: {
    fontSize: 40,
    marginBottom: 8,
  },
  purchaseConfirmationTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#4CAF50',
    marginBottom: 8,
  },
  purchaseConfirmationText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 4,
    textAlign: 'center',
  },
  purchaseConfirmationDetails: {
    fontSize: 13,
    color: '#cccccc',
    textAlign: 'center',
  },
});

export default MessageContent;