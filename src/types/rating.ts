export interface Rating {
  id: string;
  bookingId: string;
  skillOfferId: string;
  reviewerId: string;
  revieweeId: string;
  score: 1 | 2 | 3 | 4 | 5;
  comment: string;
  createdAt: string;
}
