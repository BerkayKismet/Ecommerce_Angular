// Province (İl) modeli
export interface Province {
  id: number; // smallint in DB
  name: string;
}

// District (İlçe) modeli
export interface District {
  id: number; // integer in DB
  name: string;
  province_id: number; // smallint in DB
}

// Neighbourhood (Mahalle) modeli  
export interface Neighbourhood {
  id: number; // bigint in DB
  name: string;
  district_id: number; // integer in DB
}

// Kullanıcı adresi modeli
export interface UserAddress {
  id: number; // bigint in DB
  user_id: string; // UUID
  address_name: string;
  province_id: number; // smallint in DB
  district_id: number; // integer in DB
  neighbourhood_id: number; // bigint in DB
  address_line: string;
  is_default: boolean;
  
  // Join edilen veriler (opsiyonel)
  province_name?: string;
  district_name?: string; 
  neighbourhood_name?: string;
  
  // Alternatif nested objeler
  province?: Province;
  district?: District;
  neighbourhood?: Neighbourhood;
}

// Adres oluşturma/güncelleme için input modeli
export interface CreateUserAddressRequest {
  address_name: string;
  province_id: number; // smallint
  district_id: number; // integer
  neighbourhood_id: number; // bigint
  address_line: string;
  is_default?: boolean;
}

// Adres güncelleme için input modeli
export interface UpdateUserAddressRequest {
  address_name?: string;
  province_id?: number; // smallint
  district_id?: number; // integer
  neighbourhood_id?: number; // bigint
  address_line?: string;
  is_default?: boolean;
}