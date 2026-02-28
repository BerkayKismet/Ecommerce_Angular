import { TestBed } from '@angular/core/testing';
import { SupabaseService } from './supabase.service';
import { LoggerService } from '../../shared/services/logger.service';

describe('SupabaseService', () => {
  let service: SupabaseService;
  let loggerMock: any;

  beforeEach(() => {
    loggerMock = {
      debug: jasmine.createSpy('debug'),
      error: jasmine.createSpy('error')
    };

    TestBed.configureTestingModule({
      providers: [
        SupabaseService,
        { provide: LoggerService, useValue: loggerMock }
      ]
    });
    // We expect it to throw if environment variables are not set,
    // which is the case in this test environment.
  });

  it('should be created or throw error if env missing', () => {
    try {
      service = TestBed.inject(SupabaseService);
      expect(service).toBeTruthy();
    } catch (e: any) {
      expect(e.message).toContain('Supabase URL and Key must be provided');
    }
  });
});
