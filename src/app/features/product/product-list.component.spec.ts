import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ProductListComponent } from './product-list.component';
import { provideRouter } from '@angular/router';
import { BACKEND_SERVICE } from '../../core/tokens/backend.token';
import { of } from 'rxjs';
import { HttpClientTestingModule } from '@angular/common/http/testing';

describe('ProductListComponent', () => {
  let component: ProductListComponent;
  let fixture: ComponentFixture<ProductListComponent>;

  const mockSupabaseService = {
    user$: of(null),
    query: jasmine.createSpy('query').and.returnValue(Promise.resolve({ data: [], error: null })),
    rpc: jasmine.createSpy('rpc').and.returnValue(Promise.resolve({ data: [], error: null }))
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProductListComponent, HttpClientTestingModule],
      providers: [
        provideRouter([]),
        { provide: BACKEND_SERVICE, useValue: mockSupabaseService }
      ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ProductListComponent);
    component = fixture.componentInstance;
    // fixture.detectChanges(); // This might trigger too much for a simple creation test
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
