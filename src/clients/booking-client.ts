import { APIRequestContext, APIResponse } from '@playwright/test';
import { Booking } from '../types/booking';

export class BookingClient {
  constructor(private readonly request: APIRequestContext) {}

  createToken(username: string, password: string): Promise<APIResponse> {
    return this.request.post('auth', { data: { username, password } });
  }

  getIds(): Promise<APIResponse> {
    return this.request.get('booking');
  }

  get(id: number | string): Promise<APIResponse> {
    return this.request.get(`booking/${id}`);
  }

  create(booking: Booking): Promise<APIResponse> {
    return this.request.post('booking', { data: booking });
  }

  createRaw(body: unknown): Promise<APIResponse> {
    return this.request.post('booking', { data: body });
  }

  update(id: number, booking: Booking, token?: string): Promise<APIResponse> {
    return this.request.put(`booking/${id}`, { data: booking, headers: this.auth(token) });
  }

  patch(id: number, changes: Partial<Booking>, token?: string): Promise<APIResponse> {
    return this.request.patch(`booking/${id}`, { data: changes, headers: this.auth(token) });
  }

  delete(id: number | string, token?: string): Promise<APIResponse> {
    return this.request.delete(`booking/${id}`, { headers: this.auth(token) });
  }

  //token? =optional. No token -> no Cookie (for tests E2 and E4).
  private auth(token?: string): Record<string, string> {
    return token ? { Cookie: `token=${token}` } : {};
  }
}
