import { APIRequestContext, APIResponse } from '@playwright/test';
import { Brand } from '../types/brand';

export class BrandClient {
  constructor(private readonly request: APIRequestContext) {}

  login(email: string, password: string): Promise<APIResponse> {
    return this.request.post('users/login', { data: { email, password } });
  }

  list(): Promise<APIResponse> {
    return this.request.get('brands');
  }

  search(name: string): Promise<APIResponse> {
    return this.request.get('brands/search', { params: { q: name } });
  }

  get(id: string): Promise<APIResponse> {
    return this.request.get(`brands/${id}`);
  }

  create(brand: Brand): Promise<APIResponse> {
    return this.request.post('brands', { data: brand });
  }

  createRaw(body: unknown): Promise<APIResponse> {
    return this.request.post('brands', { data: body });
  }

  update(id: string, brand: Brand, token?: string): Promise<APIResponse> {
    return this.request.put(`brands/${id}`, { data: brand, headers: this.auth(token) });
  }

  patch(id: string, brand: Brand, token?: string): Promise<APIResponse> {
    return this.request.patch(`brands/${id}`, { data: brand, headers: this.auth(token) });
  }

  delete(id: string, token?: string): Promise<APIResponse> {
    return this.request.delete(`brands/${id}`, { headers: this.auth(token) });
  }

  private auth(token?: string): Record<string, string> {
    return token ? { Authorization: `Bearer ${token}` } : {};
  }
}
