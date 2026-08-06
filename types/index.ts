export interface Service {
  id: string;
  name: string;
  description: string;
  duration: number;
  price: number;
}

export interface Barber {
  id: string;
  name: string;
  bookingName: string;
  title: string;
  image: string;
  imageAlt: string;
  accent: string;
}

export interface TimeSlot {
  time: string;
  available: boolean;
}

export interface Reservation {
  id: string;
  serviceId: string;
  barberId: string;
  date: string;
  time: string;
  name: string;
  phone: string;
  note: string;
  createdAt: string;
}
