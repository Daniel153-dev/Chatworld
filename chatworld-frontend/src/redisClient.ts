import { Redis } from '@upstash/redis'; // Ou 'ioredis' si vous utilisez un autre client

// Remplacez les valeurs par vos identifiants réels
// Correction : Le client Upstash attend une URL https://, et non redis://
const redisUrl = 'https://redis-12333.c89.us-east-1-3.ec2.redns.redis-cloud.com:12333';
const redisToken = 'iNvE3k7DHjlVTms6rva7mfzv6Dl2TWN4';

export const cacheClient = new Redis({
  url: redisUrl,
  token: redisToken,
});
