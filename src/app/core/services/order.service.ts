import { Injectable } from '@angular/core';
import { BACKEND_SERVICE, IBackendService } from '../tokens/backend.token';
import { Inject } from '@angular/core';
import {
  Order,
  CreateOrderRequest,
  CreateOrderResponse,
  OrderStatus
} from '../models/order.model';
import { Province, District, Neighbourhood } from '../models/address.model';
import { UserAddress } from '../models/profile.model';
import { Observable, from, map, catchError, of, switchMap } from 'rxjs';
import { ApiResponse, ApiListResponse } from '../types/backend.types';

// Response type for RPC functions
interface RpcResponse<T = unknown> {
  data: T | T[] | null;
  error: unknown;
}

// Generic query response type
interface QueryResponse<T = unknown> {
  data: T | T[] | null;
  error: unknown;
  count?: number;
  status?: number;
  statusText?: string;
}

@Injectable({
  providedIn: 'root'
})
export class OrderService {

  constructor(@Inject(BACKEND_SERVICE) private supabaseService: IBackendService) {}

  // Sipariş oluşturma
  createOrder(orderData: CreateOrderRequest): Observable<CreateOrderResponse> {
    return from(
      this.supabaseService.rpc<unknown>('create_order', {
        p_cart_items: orderData.cart_items,
        p_user_id: orderData.user_id || null,
        p_user_address_id: orderData.user_address_id || null,
        p_guest_name: orderData.guest_name || null,
        p_guest_surname: orderData.guest_surname || null,
        p_guest_email: orderData.guest_email || null,
        p_guest_phone: orderData.guest_phone || null,
        p_province_id: orderData.province_id || null,
        p_district_id: orderData.district_id || null,
        p_neighbourhood_id: orderData.neighbourhood_id || null,
        p_address_line: orderData.address_line || null,
        p_shipping_fee: orderData.shipping_fee
      })
    ).pipe(
      map((response: RpcResponse) => {
        if (response.error) {
          throw response.error;
        }
        const result = Array.isArray(response.data) ? response.data[0] : response.data;
        return {
          order_id: (result as { order_id: number }).order_id,
          order_number: (result as { order_number: string }).order_number,
          guest_access_token: (result as { guest_access_token?: string }).guest_access_token || undefined
        } as CreateOrderResponse;
      }),
      catchError(error => {
        console.error('Sipariş oluşturma hatası:', error);
        throw error;
      })
    );
  }

  // Kullanıcının siparişlerini getir
  getUserOrders(userId: string): Observable<Order[]> {
    return from(
      this.supabaseService.query<Order>('orders', (q) =>
        q
          .select(`
            *,
            order_items (
              *
            ),
            province:provinces(id, name),
            district:districts(id, name),
            neighbourhood:neighbourhoods(id, name)
          `)
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
      )
    ).pipe(
      map((response: QueryResponse<Order>) => {
        if (response.error) {
          throw response.error;
        }
        return (response.data as Order[]) || [];
      }),
      catchError(error => {
        console.error('Kullanıcı siparişleri getirme hatası:', error);
        return of([]);
      })
    );
  }

  // Sipariş detayını getir
  getOrderById(orderId: number): Observable<Order | null> {
    return from(
      this.supabaseService.query<Order>('orders', (q) =>
        q
          .select(`
            *,
            order_items (
              *
            ),
            province:provinces(id, name),
            district:districts(id, name),
            neighbourhood:neighbourhoods(id, name)
          `)
          .eq('id', orderId)
          .single()
      )
    ).pipe(
      map((response: QueryResponse<Order>) => {
        if (response.error) {
          throw response.error;
        }
        return response.data as Order;
      }),
      catchError(error => {
        console.error('Sipariş detayı getirme hatası:', error);
        return of(null);
      })
    );
  }

  // Sipariş numarası ile sipariş getir (misafir kullanıcılar için)
  getOrderByNumber(orderNumber: string): Observable<Order | null> {
    const cleanOrderNumber = orderNumber.trim();

    return from(
      this.supabaseService.query<Order>('orders', (q) =>
        q
          .select(`
            *,
            order_items (
              *
            ),
            province:provinces(id, name),
            district:districts(id, name),
            neighbourhood:neighbourhoods(id, name)
          `)
          .ilike('order_number', cleanOrderNumber)
          .maybeSingle()
      )
    ).pipe(
      map((response: QueryResponse<Order>) => {
        if (response.error) {
          console.error('Sipariş numarası ile getirme hatası:', response.error);
          return null;
        }
        return response.data as Order;
      }),
      catchError(error => {
        console.error('Sipariş getirme hatası:', error);
        return of(null);
      })
    );
  }

  // Misafir kullanıcılar için sipariş detayını getir
  getGuestOrderByNumber(orderNumber: string, guestEmail?: string): Observable<Order | null> {
    const cleanOrderNumber = orderNumber.trim();

    if (guestEmail) {
      // Guest email ile veritabanı fonksiyonunu kullan
      return from(
        this.supabaseService.rpc<unknown>('get_order_for_tracking', {
          p_order_number: cleanOrderNumber,
          p_email: guestEmail.trim().toLowerCase()
        })
      ).pipe(
        switchMap((response: RpcResponse) => {
          if (response.error) {
            console.warn('Misafir sipariş sorgu hatası:', response.error);
            return of(null);
          }

          const orderArray = response.data as Order[];
          const order = orderArray && orderArray.length > 0 ? orderArray[0] : null;
          if (!order) {
            return of(null);
          }

          // Detaylı sipariş bilgilerini getir (order_items ve adres bilgileri ile)
          return from(
            this.supabaseService.query<Order>('orders', (q) =>
              q
                .select(`
                  *,
                  order_items (
                    *
                  ),
                  province:provinces(id, name),
                  district:districts(id, name),
                  neighbourhood:neighbourhoods(id, name)
                `)
                .eq('id', order.id)
                .single()
            )
          ).pipe(
            map((detailResponse: QueryResponse<Order>) => {
              if (detailResponse.error) {
                console.warn('Sipariş detay sorgu hatası:', detailResponse.error);
                return order; // Detaylar alınamazsa en azından temel sipariş bilgisini döndür
              }
              return detailResponse.data as Order;
            }),
            catchError(error => {
              console.error('Sipariş detay getirme hatası:', error);
              return of(order); // Detaylar alınamazsa en azından temel sipariş bilgisini döndür
            })
          );
        }),
        catchError(error => {
          console.error('Misafir sipariş getirme hatası:', error);
          return of(null);
        })
      );
    } else {
      // Fallback: sadece order_number ile ara (eski davranış)
      return from(
        this.supabaseService.query<Order>('orders', (q) =>
          q
            .select(`
              *,
              order_items (
                *
              ),
              province:provinces(id, name),
              district:districts(id, name),
              neighbourhood:neighbourhoods(id, name)
            `)
            .ilike('order_number', cleanOrderNumber)
            .maybeSingle()
        )
      ).pipe(
        map((response: QueryResponse<Order>) => {
          if (response.error) {
            console.warn('Sipariş sorgu hatası:', response.error);
            return null;
          }
          return response.data as Order;
        }),
        catchError(error => {
          console.error('Misafir sipariş getirme hatası:', error);
          return of(null);
        })
      );
    }
  }

  // Sipariş numarası ve email ile sipariş takibi (hem kayıtlı kullanıcılar hem de misafirler için)
  trackOrderByNumberAndEmail(orderNumber: string, email: string): Observable<Order | null> {
    const cleanOrderNumber = orderNumber.trim();
    const cleanEmail = email.trim().toLowerCase();

    console.log('🔍 Sipariş takip başlatılıyor:', {
      original: orderNumber,
      clean: cleanOrderNumber,
      email: cleanEmail
    });

    // Veritabanı fonksiyonu zaten orders tablosundan tüm gerekli veriyi döndürüyor
    return from(
      this.supabaseService.rpc<unknown>('get_order_for_tracking', {
        p_order_number: cleanOrderNumber,
        p_email: cleanEmail
      })
    ).pipe(
      map((response: RpcResponse) => {
        console.log('🔍 Sipariş sorgu sonucu:', {
          error: response.error,
          data: response.data ? 'Veri bulundu' : 'Veri bulunamadı',
          dataLength: Array.isArray(response.data) ? response.data.length : 0
        });

        if (response.error) {
          console.error('❌ Sipariş takip hatası:', response.error);
          throw response.error;
        }

        const orderArray = response.data as Order[];
        const order = orderArray && orderArray.length > 0 ? orderArray[0] : null;
        if (!order) {
          console.log('❌ Sipariş numarası ve email ile eşleşen sipariş bulunamadı');
          return null;
        }

        console.log('✅ Sipariş bulundu:', {
          id: order.id,
          order_number: order.order_number,
          guest_email: order.guest_email,
          user_id: order.user_id,
          created_at: order.created_at
        });

        return order;
      }),
      catchError(error => {
        console.error('💥 Sipariş takip genel hatası:', error);
        return of(null);
      })
    );
  }

  // Debug: Tüm siparişleri listele (geliştirme amaçlı)
  getAllOrdersForDebug(): Observable<Partial<Order>[]> {
    return from(
      this.supabaseService.query<Partial<Order>>('orders', (q) =>
        q
          .select('id, order_number, guest_email, user_id, created_at, status')
          .order('created_at', { ascending: false })
          .limit(20)
      )
    ).pipe(
      map((response: QueryResponse<Partial<Order>>) => {
        if (response.error) {
          console.error('Debug sipariş listesi hatası:', response.error);
          return [];
        }
        console.log('📋 Veritabanındaki son 20 sipariş:', response.data);
        return (response.data as Partial<Order>[]) || [];
      }),
      catchError(error => {
        console.error('Debug sipariş listesi genel hatası:', error);
        return of([]);
      })
    );
  }

  // Debug: Supabase bağlantısını test et
  testSupabaseConnection(): Observable<{ error?: unknown; count?: number; status?: number; statusText?: string }> {
    console.log('🔧 Supabase bağlantısı test ediliyor...');

    return from(
      this.supabaseService.query<unknown>('orders', (q) =>
        q.select('count', { count: 'exact', head: true })
      )
    ).pipe(
      map((response: QueryResponse) => {
        console.log('🔧 Supabase bağlantı test sonucu:', {
          error: response.error,
          count: response.count,
          status: response.status,
          statusText: response.statusText
        });

        if (response.error) {
          console.error('❌ Supabase bağlantı hatası:', response.error);
        } else {
          console.log(`✅ Supabase bağlantısı OK, toplam ${response.count} sipariş var`);
        }

        return response;
      }),
      catchError(error => {
        console.error('💥 Supabase bağlantı testi genel hatası:', error);
        return of({ error, count: undefined });
      })
    );
  }

  // Debug: Belirli sipariş numarasını ara
  debugSearchOrderByNumber(orderNumber: string): Observable<Partial<Order>[]> {
    const cleanOrderNumber = orderNumber.trim();

    return from(
      this.supabaseService.query<Partial<Order>>('orders', (q) =>
        q
          .select('id, order_number, guest_email, user_id, created_at, status')
          .eq('order_number', cleanOrderNumber)
      )
    ).pipe(
      map((response: QueryResponse<Partial<Order>>) => {
        if (response.error) {
          console.error('Debug sipariş arama hatası:', response.error);
          return [];
        }
        console.log(`🔎 "${cleanOrderNumber}" ile eşleşen siparişler:`, response.data);
        return (response.data as Partial<Order>[]) || [];
      }),
      catchError(error => {
        console.error('Debug sipariş arama genel hatası:', error);
        return of([]);
      })
    );
  }

  // Sipariş durumunu güncelle
  updateOrderStatus(orderId: number, status: OrderStatus): Observable<boolean> {
    return from(
      this.supabaseService.update('orders', orderId, { status })
    ).pipe(
      map((response: ApiResponse<{ status: OrderStatus }>) => {
        if (response.error) {
          throw response.error;
        }
        return true;
      }),
      catchError(error => {
        console.error('Sipariş durumu güncelleme hatası:', error);
        return of(false);
      })
    );
  }

  // İller listesi
  getProvinces(): Observable<Province[]> {
    return from(
      this.supabaseService.query<Province>('provinces', (q) => q.select('*').order('name'))
    ).pipe(
      map((response: QueryResponse<Province>) => {
        if (response.error) {
          throw response.error;
        }
        return (response.data as Province[]) || [];
      }),
      catchError(error => {
        console.error('İller getirme hatası:', error);
        return of([]);
      })
    );
  }

  // İlçeler listesi
  getDistricts(provinceId: number): Observable<District[]> {
    return from(
      this.supabaseService.query<District>('districts', (q) =>
        q.select('*').eq('province_id', provinceId).order('name')
      )
    ).pipe(
      map((response: QueryResponse<District>) => {
        if (response.error) {
          throw response.error;
        }
        return (response.data as District[]) || [];
      }),
      catchError(error => {
        console.error('İlçeler getirme hatası:', error);
        return of([]);
      })
    );
  }

  // Mahalleler listesi
  getNeighbourhoods(districtId: number): Observable<Neighbourhood[]> {
    return from(
      this.supabaseService.query<Neighbourhood>('neighbourhoods', (q) =>
        q.select('*').eq('district_id', districtId).order('name')
      )
    ).pipe(
      map((response: QueryResponse<Neighbourhood>) => {
        if (response.error) {
          throw response.error;
        }
        return (response.data as Neighbourhood[]) || [];
      }),
      catchError(error => {
        console.error('Mahalleler getirme hatası:', error);
        return of([]);
      })
    );
  }

  // Kullanıcının adreslerini getir
  getUserAddresses(userId: string): Observable<UserAddress[]> {
    return from(
      this.supabaseService.query<UserAddress>('user_addresses', (q) =>
        q
          .select(`
            *,
            province:provinces(id, name),
            district:districts(id, name),
            neighbourhood:neighbourhoods(id, name)
          `)
          .eq('user_id', userId)
          .order('is_default', { ascending: false })
      )
    ).pipe(
      map((response: QueryResponse<UserAddress>) => {
        if (response.error) {
          throw response.error;
        }
        return (response.data as UserAddress[]) || [];
      }),
      catchError(error => {
        console.error('Kullanıcı adresleri getirme hatası:', error);
        return of([]);
      })
    );
  }

  // Yeni adres ekle
  addUserAddress(address: Omit<UserAddress, 'id' | 'created_at'>): Observable<UserAddress> {
    return from(
      this.supabaseService.query<UserAddress>('user_addresses', (q) =>
        q
          .insert(address)
          .select(`
            *,
            province:provinces(id, name),
            district:districts(id, name),
            neighbourhood:neighbourhoods(id, name)
          `)
          .single()
      )
    ).pipe(
      map((response: QueryResponse<UserAddress>) => {
        if (response.error) {
          throw response.error;
        }
        return response.data as UserAddress;
      }),
      catchError(error => {
        console.error('Adres ekleme hatası:', error);
        throw error;
      })
    );
  }

  // Varsayılan adresi güncelle
  async setDefaultAddress(addressId: number, userId: string): Promise<boolean> {
    try {
  // Önce tüm adresleri varsayılan olmayan yap
  const { error: resetError } = await this.supabaseService.updateWhere('user_addresses', { user_id: userId }, { is_default: false });

      if (resetError) throw resetError;

  // Sonra seçilen adresi varsayılan yap
  const { error: setError } = await this.supabaseService.updateWhere('user_addresses', { id: addressId, user_id: userId }, { is_default: true });

      if (setError) throw setError;

      return true;
    } catch (error) {
      console.error('Error setting default address:', error);
      return false;
    }
  }

  // Kargo ücreti hesapla (basit bir örnek)
  calculateShippingFee(): number {
    // Bu örnekte sabit kargo ücreti, gerçek uygulamada API'den hesaplanabilir
    return 29.99;
  }
}
