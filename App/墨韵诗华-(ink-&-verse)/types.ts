
export interface Poem {
  id: string;
  title: string;
  author: string;
  dynasty: string;
  content: string[];
  translation?: string;
  analysis?: string;
  tags: string[];
}

export enum AppTab {
  HOME = 'home',
  LIBRARY = 'library',
  AI_SCHOLAR = 'scholar',
  ZEN_ART = 'art',
  PROFILE = 'profile'
}

export interface Message {
  role: 'user' | 'model';
  text: string;
}
