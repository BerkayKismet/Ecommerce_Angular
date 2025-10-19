import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subject, takeUntil } from 'rxjs';
import { ProfileService } from '../../core/services/profile.service';
import { BACKEND_SERVICE, IBackendService } from '../../core/tokens/backend.token';
import { Inject } from '@angular/core';
import { UserAddress } from '../../core/models/profile.model';

interface Province {
  id: number;
  name: string;
}

interface District {
  id: number;
  name: string;
}

interface Neighbourhood {
  id: number;
  name: string;
}

@Component({
  selector: 'app-addresses',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './addresses.component.html',
  styleUrls: ['./addresses.component.scss']
})
export class AddressesComponent implements OnInit, OnDestroy {
  private readonly destroy$ = new Subject<void>();
  loading = true;
  addresses: UserAddress[] = [];
  provinces: Province[] = [];
  districts: District[] = [];
  neighbourhoods: Neighbourhood[] = [];
  currentUserId: string | null = null;

  addressFormModel: Partial<UserAddress> = {
    address_name: '',
    address_line: '',
    province_id: 0,
    district_id: 0,
    neighbourhood_id: 0,
    is_default: false
  };

  // Geçici değişkenler için
  selectedProvinceId: number | null = null;
  selectedDistrictId: number | null = null;
  selectedNeighbourhoodId: number | null = null;

  constructor(
  private profileService: ProfileService,
  @Inject(BACKEND_SERVICE) private supabaseService: IBackendService
  ) {}

  async ngOnInit() {
    // Get current user
    this.supabaseService.user$
      .pipe(takeUntil(this.destroy$))
      .subscribe(user => {
        if (user) {
          this.currentUserId = user.id;
          this.loadData();
        }
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private async loadData() {
    try {
      this.loading = true;
      await Promise.all([
        this.loadAddresses(),
        this.loadProvinces()
      ]);
    } catch (error) {
      // Error handling already done in loadData method
    } finally {
      this.loading = false;
    }
  }

  private async loadAddresses() {
    if (!this.currentUserId) return;

    try {
      this.addresses = await this.profileService.getAddresses(this.currentUserId);
    } catch {
      // Handle error gracefully
      this.addresses = [];
    }
  }

  private async loadProvinces() {
    try {
      this.provinces = await this.profileService.getProvinces();
    } catch {
      // Handle error gracefully
      this.provinces = [];
    }
  }

  async onProvinceChange() {
    if (!this.selectedProvinceId) return;

    try {
      this.districts = await this.profileService.getDistricts(this.selectedProvinceId);
      this.neighbourhoods = [];
      this.selectedDistrictId = null;
      this.selectedNeighbourhoodId = null;
    } catch {
      // Handle error gracefully
      this.districts = [];
    }
  }

  async onDistrictChange() {
    if (!this.selectedDistrictId) return;

    try {
      this.neighbourhoods = await this.profileService.getNeighbourhoods(this.selectedDistrictId);
      this.selectedNeighbourhoodId = null;
    } catch {
      // Handle error gracefully
      this.neighbourhoods = [];
    }
  }

  async onAddressSubmit() {
    if (!this.currentUserId) return;

    try {
      if (this.addressFormModel.id) {
        // Update existing address
        await this.profileService.updateAddress(this.addressFormModel.id, this.currentUserId, this.addressFormModel);
      } else {
        // Add new address
        const newAddress: Omit<UserAddress, 'id'> = {
          user_id: this.currentUserId,
          address_name: this.addressFormModel.address_name || '',
          address_line: this.addressFormModel.address_line || '',
          province_id: this.addressFormModel.province_id || 0,
          district_id: this.addressFormModel.district_id || 0,
          neighbourhood_id: this.addressFormModel.neighbourhood_id || 0,
          is_default: this.addressFormModel.is_default || false
        };
        await this.profileService.addAddress(newAddress);
      }

      await this.loadAddresses();
      this.resetAddressForm();
    } catch (error) {
      console.error('Error saving address:', error);
    }
  }

  editAddress(address: UserAddress) {
    this.addressFormModel = { ...address };

    // Load districts and neighbourhoods for the selected province
    if (address.province_id) {
      this.onProvinceChange().then(() => {
        if (address.district_id) {
          this.onDistrictChange();
        }
      });
    }
  }

  async deleteAddress(addressId: number) {
    if (!this.currentUserId) return;

    // Create a simple confirmation dialog
    const confirmed = window.confirm('Bu adresi silmek istediğinizden emin misiniz?');

    if (confirmed) {
      try {
        const success = await this.profileService.deleteAddress(addressId, this.currentUserId);
        if (success) {
          await this.loadAddresses();
        } else {
          console.error('Address deletion failed');
        }
      } catch (error) {
        console.error('Error deleting address:', error);
      }
    }
  }

  async setDefaultAddress(addressId: number) {
    if (!this.currentUserId) return;

    try {
      await this.profileService.setDefaultAddress(addressId, this.currentUserId);
      await this.loadAddresses();
    } catch (error) {
      console.error('Error setting default address:', error);
    }
  }

  resetAddressForm() {
    this.addressFormModel = {
      address_name: '',
      address_line: '',
      province_id: 0,
      district_id: 0,
      neighbourhood_id: 0,
      is_default: false
    };
    this.districts = [];
    this.neighbourhoods = [];
  }
}
