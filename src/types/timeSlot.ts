export type TimeSlotStatus = 'available' | 'reserved' | 'completed' | 'unavailable';

export interface TimeSlot {
  id: string;
  skillOfferId: string;
  mentorId: string;
  startTime: string;
  endTime: string;
  location: string;
  status: TimeSlotStatus;
}
