export interface Comment {
  id: string;
  username: string;
  text: string;
  timestamp: string;
}

export interface Post {
  id: string;
  username: string;
  userAvatar: string;
  location?: string;
  images: string[]; // Supports multiple images (asymmetric grids)
  caption: string;
  likes: number;
  isLiked: boolean;
  isBookmarked: boolean;
  commentsList: Comment[];
  timestamp: string;
  filter?: string; // Optional CSS photo filters
}

export interface Story {
  id: string;
  username: string;
  userAvatar: string;
  mediaUrl: string;
  timestamp: string;
  viewed: boolean;
}

export interface Message {
  id: string;
  sender: 'me' | 'them';
  text: string;
  timestamp: string;
}

export interface Chat {
  id: string;
  username: string;
  userAvatar: string;
  messages: Message[];
  unread: boolean;
  status: 'Online' | 'Offline' | 'Active 5m ago';
}

export interface UserProfile {
  username: string;
  fullName: string;
  avatar: string;
  bio: string;
  website: string;
  postsCount: number;
  followersCount: number;
  followingCount: number;
}
