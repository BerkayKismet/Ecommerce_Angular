import { TestBed } from '@angular/core/testing';
import { SupabaseService } from './supabase.service'; // Test edilecek servisi import et

describe('SupabaseService', () => {
  let service: SupabaseService;

  beforeEach(() => {
    TestBed.configureTestingModule({}); // Test modülünü ayarla
    service = TestBed.inject(SupabaseService); // Servisi enjekte et
  });

  // Bu bir test senaryosudur: Servisin başarıyla oluşturulup oluşturulmadığını kontrol eder.
  it('should be created', () => {
    expect(service).toBeTruthy(); // Servisin var olduğunu doğrula
  });

  // Başka bir test senaryosu: Supabase istemcisinin constructor içinde oluşturulduğunu kontrol eder.
  it('should have a supabase client instance', () => {
    expect(service.supabaseClient).toBeTruthy(); // Servis içindeki supabaseClient getter'ının var olduğunu doğrula
  });
});