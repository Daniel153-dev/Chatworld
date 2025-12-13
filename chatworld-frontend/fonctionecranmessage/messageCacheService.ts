// fonctionecranmessage/messageCacheService.ts
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Message } from './messageTypes'; // Utilise les interfaces que vous avez fournies

const CACHE_KEY_PREFIX = '@chatMessages_';

const getCacheKey = (conversationId: string) => `${CACHE_KEY_PREFIX}${conversationId}`;

export const saveMessagesToCache = async (conversationId: string, messages: Message[]) => {
    try {
        const serializedMessages = JSON.stringify(messages);
        await AsyncStorage.setItem(getCacheKey(conversationId), serializedMessages);
        
    } catch (e) {
        
    }
};

export const loadMessagesFromCache = async (conversationId: string): Promise<Message[]> => {
    try {
        const serializedMessages = await AsyncStorage.getItem(getCacheKey(conversationId));
        if (serializedMessages) {
            
            return JSON.parse(serializedMessages);
        }
    } catch (e) {
        
    }
    return [];
};

export const clearCacheForConversation = async (conversationId: string) => {
    try {
        await AsyncStorage.removeItem(getCacheKey(conversationId));
        
    } catch (e) {
        
    }
};