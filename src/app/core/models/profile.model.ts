// Adres modelleri artık address.model.ts'de
import type { UserAddress, Province, District, Neighbourhood } from './address.model';

export type { UserAddress, Province, District, Neighbourhood };

export interface Profile {
  id: string; // UUID from auth.users
  name?: string; // nullable in DB
  surname?: string; // nullable in DB  
  phone_number?: string; // nullable in DB
  email?: string; // computed field, comes from auth.users
}

// Profil güncelleme için input modeli
export interface UpdateProfileRequest {
  name?: string;
  surname?: string;
  phone_number?: string;
}
