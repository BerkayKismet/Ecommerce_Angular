import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subject, takeUntil } from 'rxjs';
import { ProfileService } from '../../core/services/profile.service';
import { Profile } from '../../core/models/profile.model';
import { BACKEND_SERVICE, IBackendService } from '../../core/tokens/backend.token';
import { Inject } from '@angular/core';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.scss']
})
export class ProfileComponent implements OnInit, OnDestroy {
  private readonly destroy$ = new Subject<void>();

  profile: Profile | null = null;
  userId: string | null = null;
  email: string | null = null;
  loading = true;
  submitAttempted = false;
  emailChangeNotification = false;

  editingProfile = false;
  profileFormModel: any = {
    name: '',
    surname: '',
    phone_number: '',
    email: ''
  };

  passwordFormModel = {
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: ''
  };
  passwordChangeError: string | null = null;
  passwordChangeSuccess: string | null = null;

  constructor(
    private profileService: ProfileService,
  @Inject(BACKEND_SERVICE) private supabaseService: IBackendService
  ) {}

  async ngOnInit() {
    this.supabaseService.user$
      .pipe(takeUntil(this.destroy$))
      .subscribe(async (user) => {
        if (user) {
          this.userId = user.id;
          this.email = user.email || null;
          this.profile = await this.profileService.getProfile(user.id);
          this.loading = false;
        }
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }  startEditProfile() {
    if (this.profile) {
      this.profileFormModel = {
        name: this.profile.name,
        surname: this.profile.surname,
        phone_number: this.profile.phone_number,
        email: this.email
      };
      this.editingProfile = true;
    }
  }

  cancelEditProfile() {
    this.editingProfile = false;
  }

  async saveProfile() {
    if (!this.userId) return;
    const updatedProfile = {
      name: this.profileFormModel.name,
      surname: this.profileFormModel.surname,
      phone_number: this.profileFormModel.phone_number
    };
    await this.profileService.updateProfile(this.userId, updatedProfile);
    this.profile = await this.profileService.getProfile(this.userId);
    if (this.profileFormModel.email !== this.email) {
      try {
        await this.supabaseService.updateUserEmail(this.profileFormModel.email);
        await this.supabaseService.refreshUser();
        this.email = this.profileFormModel.email;
        this.emailChangeNotification = true;
        // alert kaldırıldı, sadece site içi bildirim
      } catch {
        // Hata yönetimi eklenebilir
      }
    }
    this.editingProfile = false;
  }

  async changePassword() {
    this.passwordChangeError = null;
    this.passwordChangeSuccess = null;
    if (!this.passwordFormModel.currentPassword || !this.passwordFormModel.newPassword || !this.passwordFormModel.confirmNewPassword) {
      this.passwordChangeError = 'Tüm alanları doldurunuz.';
      return;
    }
    if (this.passwordFormModel.newPassword !== this.passwordFormModel.confirmNewPassword) {
      this.passwordChangeError = 'Yeni şifreler eşleşmiyor.';
      return;
    }
    try {
  await this.supabaseService.signIn(this.email!, this.passwordFormModel.currentPassword);
  await this.supabaseService.updatePassword(this.passwordFormModel.newPassword);
      this.passwordChangeSuccess = 'Şifre başarıyla değiştirildi.';
      this.passwordFormModel = { currentPassword: '', newPassword: '', confirmNewPassword: '' };
    } catch (error: any) {
      this.passwordChangeError = error.message || 'Şifre değiştirilirken hata oluştu.';
    }
  }

  async signOut() {
    await this.supabaseService.signOut();
    window.location.href = '/products';
  }
}
