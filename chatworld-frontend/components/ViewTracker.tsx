import React, { useRef, useEffect } from 'react';
import { View, ViewStyle } from 'react-native';
import { useViewTracking } from '../hooks/useViewTracking';

interface ViewTrackerProps {
  itemId: string;
  itemType: 'photo' | 'video';
  userId: string | null;
  children: React.ReactNode;
  style?: ViewStyle;
  onViewIncremented?: (itemId: string) => void;
}

export const ViewTracker: React.FC<ViewTrackerProps> = ({
  itemId,
  itemType,
  userId,
  children,
  style,
  onViewIncremented
}) => {
  const viewRef = useRef<View>(null);
  const { handleVisibilityChange } = useViewTracking({
    itemId,
    itemType,
    userId,
    onViewIncremented
  });

  const checkVisibility = () => {
    if (!viewRef.current) return;

    viewRef.current.measure((x, y, width, height, pageX, pageY) => {
      // Obtenir les dimensions de l'écran
      const screenHeight = require('react-native').Dimensions.get('window').height;
      const screenWidth = require('react-native').Dimensions.get('window').width;

      // Calculer si l'élément est entièrement visible
      const isFullyVisible =
        pageX >= 0 &&
        pageY >= 0 &&
        pageX + width <= screenWidth &&
        pageY + height <= screenHeight;

      // Calculer le pourcentage de visibilité
      let visibilityPercentage = 0;

      if (pageX < screenWidth && pageX + width > 0 && pageY < screenHeight && pageY + height > 0) {
        const visibleLeft = Math.max(0, pageX);
        const visibleRight = Math.min(screenWidth, pageX + width);
        const visibleTop = Math.max(0, pageY);
        const visibleBottom = Math.min(screenHeight, pageY + height);

        const visibleWidth = visibleRight - visibleLeft;
        const visibleHeight = visibleBottom - visibleTop;
        const visibleArea = visibleWidth * visibleHeight;
        const totalArea = width * height;

        visibilityPercentage = totalArea > 0 ? (visibleArea / totalArea) * 100 : 0;
      }

      console.log(`👁️ ViewTracker ${itemId}: visible=${isFullyVisible}, percentage=${visibilityPercentage.toFixed(1)}%`);
      handleVisibilityChange(isFullyVisible, visibilityPercentage);
    });
  };

  useEffect(() => {
    // Vérifier la visibilité immédiatement et à intervalles réguliers
    const interval = setInterval(checkVisibility, 500);

    return () => {
      clearInterval(interval);
      handleVisibilityChange(false, 0);
    };
  }, [handleVisibilityChange]);

  return (
    <View
      ref={viewRef}
      style={style}
      onLayout={checkVisibility}
    >
      {children}
    </View>
  );
};