import React from 'react';
import { View, Image } from 'react-native';

// Test rapide de l'image par défaut
const TestDefaultImage = () => {
    const DEFAULT_PROFILE_IMAGE = require('../assets/default.png');
    
    return (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#000' }}>
            <Image
                source={DEFAULT_PROFILE_IMAGE}
                style={{
                    width: 50,
                    height: 50,
                    borderRadius: 25,
                    borderWidth: 2,
                    borderColor: '#bb33ff'
                }}
            />
        </View>
    );
};

export default TestDefaultImage;