export interface UserDto {
  id: string;
  username: string;
  email: string;
  avatarUrl: string | null;
  bio: string | null;
  createdAt: string;
}

export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
}

export interface LoginRequest {
  emailOrUsername: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  expiresAt: string;
  user: UserDto;
}

export interface UploadSignatureRequest {
  folder?: string;
  publicId?: string;
}

export interface UploadSignatureResponse {
  signature: string;
  timestamp: number;
  apiKey: string;
  cloudName: string;
  folder: string;
  publicId?: string | null;
  uploadUrl: string;
}

export interface VideoAuthorDto {
  id: string;
  username: string;
  avatarUrl: string | null;
}

export interface VideoDto {
  id: string;
  title: string;
  description: string | null;
  cloudinaryPublicId: string;
  videoUrl: string;
  thumbnailUrl: string | null;
  durationSeconds: number;
  viewsCount: number;
  likesCount: number;
  commentsCount: number;
  isLikedByCurrentUser: boolean;
  tags: string[];
  createdAt: string;
  author: VideoAuthorDto;
}

export interface PagedVideosResponse {
  items: VideoDto[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export interface CreateVideoRequest {
  title: string;
  description?: string | null;
  cloudinaryPublicId: string;
  videoUrl: string;
  thumbnailUrl?: string | null;
  durationSeconds: number;
  tags?: string[];
}

export interface VideoViewResponse {
  videoId: string;
  viewsCount: number;
}

export interface VideoLikeResponse {
  videoId: string;
  likesCount: number;
  isLikedByCurrentUser: boolean;
}

export interface CommentDto {
  id: string;
  videoId: string;
  content: string;
  createdAt: string;
  author: VideoAuthorDto;
}

export interface CreateCommentRequest {
  content: string;
}

export interface CloudinaryUploadResponse {
  public_id: string;
  secure_url: string;
  duration?: number;
  format?: string;
  bytes?: number;
  width?: number;
  height?: number;
}

export type UploadPhase = 'idle' | 'signing' | 'uploading' | 'saving' | 'done' | 'error';

export interface UploadProgressState {
  phase: UploadPhase;
  progressPercent: number;
  loadedBytes: number;
  totalBytes: number;
  video?: VideoDto;
  errorMessage?: string;
}
