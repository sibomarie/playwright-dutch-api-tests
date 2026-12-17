export interface BookingDates {
  checkin: string; //'YYYY-MM-DD'
  checkout: string;
}

//Shape taken from the official docs(CreateBooking), not from what the API accepts
export interface Booking {
  firstname: string;
  lastname: string;
  totalprice: number;
  depositpaid: boolean;
  bookingdates: BookingDates;
  additionalneeds?: string; //required in the docs, optional in practice (finding 8, #11)
}

export interface CreateBookingResponse {
  bookingid: number;
  booking: Booking;
}
