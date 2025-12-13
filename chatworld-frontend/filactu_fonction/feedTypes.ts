import { UserProfile } from './feedConstants';

export interface FeedItemBase {
    id: string;
    url: string;
    urls: string[];
    description: string | null;
    date_creation: string;
    view_count: number;
    comment_count: number;
    utilisateur: UserProfile | null;
    co_author_id: UserProfile | null;
    type: 'video' | 'photo';
}

export interface VideoFeedItem extends FeedItemBase {
    type: 'video';
    width: number | null;
    height: number | null;
    thumbnail_url: string | null;
}

export interface PhotoFeedItem extends FeedItemBase {
    type: 'photo';
}

export type FeedItem = VideoFeedItem | PhotoFeedItem;
