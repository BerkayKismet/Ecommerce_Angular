import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './footer.component.html',
  styleUrls: ['./footer.component.scss']
})
export class FooterComponent {
  currentYear = new Date().getFullYear();

  socialMediaLinks = [
    { name: 'Facebook', url: 'https://facebook.com/berkayshop', icon: 'fab fa-facebook-f' },
    { name: 'Instagram', url: 'https://instagram.com/berkayshop', icon: 'fab fa-instagram' },
    { name: 'Twitter', url: 'https://twitter.com/berkayshop', icon: 'fab fa-twitter' },
    { name: 'LinkedIn', url: 'https://linkedin.com/company/berkayshop', icon: 'fab fa-linkedin-in' },
    { name: 'YouTube', url: 'https://youtube.com/berkayshop', icon: 'fab fa-youtube' }
  ];

  mobileAppLinks = [
    { name: 'App Store', url: '#', icon: 'fab fa-apple', text: 'iOS\'tan İndir' },
    { name: 'Google Play', url: '#', icon: 'fab fa-google-play', text: 'Android\'den İndir' }
  ];

  corporateLinks = [
    { name: 'Hakkımızda', url: '/hakkimizda' },
    { name: 'Kariyer', url: '/kariyer' },
    { name: 'Basın', url: '/basin' },
    { name: 'Yatırımcı İlişkileri', url: '/yatirimci-iliskileri' },
    { name: 'Sürdürülebilirlik', url: '/surdurulebilirlik' }
  ];

  helpLinks = [
    { name: 'Nasıl Alışveriş Yaparım?', url: '/yardim/alisveris-rehberi' },
    { name: 'Ödeme Seçenekleri', url: '/yardim/odeme-secenekleri' },
    { name: 'Kargo ve Teslimat', url: '/yardim/kargo-teslimat' },
    { name: 'İade ve Değişim', url: '/yardim/iade-degisim' },
    { name: 'Sıkça Sorulan Sorular', url: '/yardim/sss' },
    { name: 'Canlı Destek', url: '/yardim/canli-destek' }
  ];

  legalLinks = [
    { name: 'Gizlilik Politikası', url: '/gizlilik-politikasi' },
    { name: 'KVKK Aydınlatma Metni', url: '/kvkk-aydinlatma-metni' },
    { name: 'Kullanım Şartları', url: '/kullanim-sartlari' },
    { name: 'Çerez Politikası', url: '/cerez-politikasi' },
    { name: 'Garanti ve Servis Şartları', url: '/garanti-servis-sartlari' },
    { name: 'Mesafeli Satış Sözleşmesi', url: '/mesafeli-satis-sozlesmesi' }
  ];

  contactInfo = {
    phone: '+90 212 555 0123',
    email: 'info@berkayshop.com',
    address: 'Maslak Mahallesi, Büyükdere Caddesi No:123, Sarıyer/İstanbul',
    workingHours: 'Pazartesi - Cuma: 09:00 - 18:00'
  };
}
