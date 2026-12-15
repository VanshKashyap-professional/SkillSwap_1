export type BookingStatus = 'booked' | 'completed' | 'cancelled';

export interface Booking {
  id: string;
  skillOfferId: string;
  timeSlotId: string;
  learnerId: string;
  mentorId: string;
  creditsReserved: number;
  status: BookingStatus;
  notes: string;
  createdAt: string;
  cancelledAt?: string;
  completedAt?: string;
  refundAmount?: number;
}
