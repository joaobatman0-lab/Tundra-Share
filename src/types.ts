export interface Piece {
  id: string;
  stars: number;
  count: number; // Total owned. Shareable if count > 1.
}

export interface Puzzle {
  id: string;
  name: string;
  pieces: Piece[];
}

export interface Album {
  id: string;
  name: string;
  puzzles: Puzzle[];
}

export interface Inventory {
  [pieceId: string]: number;
}

export interface Message {
  id: number;
  sender_id: number;
  receiver_id: number;
  content: string;
  created_at: string;
}

export interface Conversation {
  other_user_id: number;
  other_username: string;
  last_message: string;
  last_message_at: string;
}
