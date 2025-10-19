# BerkayShop 🛍️

Modern, scalable e-commerce platform built with Angular 20 and Supabase, featuring enterprise-grade architecture and performance optimizations.

## 🌟 Overview

BerkayShop is a full-featured e-commerce application that demonstrates advanced Angular development patterns, clean architecture, and modern web development practices. Built with TypeScript, it provides a robust foundation for scalable online retail solutions.

## ✨ Key Features

### 🏪 E-commerce Core
- **Product Management**: Comprehensive product catalog with variants, images, and inventory tracking
- **Category System**: Hierarchical categories with optimized tree navigation and filtering
- **Shopping Cart**: Persistent cart with local storage and database synchronization
- **Order Management**: Complete order lifecycle from creation to tracking
- **Campaign System**: Dynamic promotional campaigns and discount management
- **User Profiles**: Comprehensive user management with address and preference handling

### 🔐 Authentication & Security
- **Multi-Provider Auth**: Email/password, Google, Facebook, and Apple sign-in
- **Session Management**: Secure token-based authentication with refresh handling
- **Password Security**: Strong password requirements with real-time validation
- **Profile Management**: User profile updates and account security

### 🎨 User Experience
- **Responsive Design**: Mobile-first design with seamless cross-device experience
- **Real-time Notifications**: Toast notifications for user feedback
- **Advanced Search**: Product search with filters and sorting capabilities
- **Performance Optimized**: Lazy loading, caching, and optimized rendering

### 🏗️ Technical Excellence
- **Clean Architecture**: Repository pattern with service abstraction layers
- **Type Safety**: Full TypeScript implementation with strict typing
- **State Management**: Reactive state management with RxJS patterns
- **Caching Strategy**: Multi-level caching for optimal performance
- **Error Handling**: Global error handling with user-friendly messaging

## 🏛️ Architecture

### High-Level Architecture
```
┌─────────────────────┐    ┌──────────────────────┐    ┌─────────────────────┐
│     Components      │───▶│     Services         │───▶│   Repositories      │
│   (Presentation)    │    │  (Business Logic)    │    │  (Data Access)      │
└─────────────────────┘    └──────────────────────┘    └─────────────────────┘
                                       │                           │
                                       ▼                           ▼
                           ┌──────────────────────┐    ┌─────────────────────┐
                           │    State Management  │    │    Supabase API     │
                           │      (RxJS)          │    │   (PostgreSQL)      │
                           └──────────────────────┘    └─────────────────────┘
```

### Project Structure
```
src/
├── app/
│   ├── core/                      # Core application infrastructure
│   │   ├── models/               # TypeScript interfaces and data models
│   │   │   ├── product.model.ts  # Product and variant definitions
│   │   │   ├── cart.model.ts     # Cart and order structures
│   │   │   ├── category.model.ts # Category hierarchy models
│   │   │   └── profile.model.ts  # User profile interfaces
│   │   ├── repositories/         # Data access layer implementations
│   │   │   ├── base.repository.ts      # Generic repository base class
│   │   │   ├── product.repository.ts   # Product data operations
│   │   │   ├── category.repository.ts  # Category tree operations
│   │   │   └── profile.repository.ts   # User profile operations
│   │   ├── services/             # Business logic services
│   │   │   ├── supabase.service.ts     # Database service abstraction
│   │   │   ├── cart.service.ts         # Cart state management
│   │   │   └── performance.service.ts  # Performance monitoring
│   │   ├── tokens/               # Dependency injection tokens
│   │   ├── types/                # Type definitions and configurations
│   │   └── utils/                # Core utility functions
│   ├── features/                 # Feature-based modules (lazy-loaded)
│   │   ├── auth/                 # Authentication system
│   │   │   ├── auth.component.ts       # Login/Register component
│   │   │   └── auth.component.html     # Authentication UI
│   │   ├── home/                 # Home page with product showcases
│   │   ├── product/              # Product catalog and details
│   │   │   ├── product-list.component.ts    # Product listing
│   │   │   └── product-detail.component.ts  # Product detail view
│   │   ├── cart/                 # Shopping cart management
│   │   │   ├── cart.component.ts       # Cart overview
│   │   │   └── components/             # Cart sub-components
│   │   ├── profile/              # User profile management
│   │   ├── checkout/             # Order placement flow
│   │   └── orders/               # Order history and tracking
│   ├── layout/                   # Layout components
│   │   ├── header/               # Navigation header
│   │   └── footer/               # Site footer
│   ├── shared/                   # Shared utilities and components
│   │   ├── components/           # Reusable UI components
│   │   ├── services/             # Shared services (logging, cache, etc.)
│   │   ├── constants/            # Application constants
│   │   ├── interceptors/         # HTTP interceptors
│   │   ├── pipes/                # Custom Angular pipes
│   │   ├── validators/           # Form validators
│   │   └── utils/                # Utility functions
│   └── environments/             # Environment configurations
└── assets/                       # Static assets (images, icons)
```

## 🛠️ Technology Stack

### Frontend Technologies
- **Angular 20**: Latest Angular framework with standalone components
- **TypeScript 5.8**: Strict typing and modern JavaScript features
- **RxJS 7.8**: Reactive programming and state management
- **SCSS**: Advanced CSS preprocessing with BEM methodology

### Backend & Database
- **Supabase**: PostgreSQL database with real-time capabilities
- **PostgreSQL**: Advanced relational database with JSON support
- **Row Level Security**: Database-level security policies
- **Real-time Subscriptions**: Live data updates

### Development Tools
- **Angular CLI 20**: Project scaffolding and build tools
- **Webpack**: Module bundling and optimization
- **Jasmine & Karma**: Unit testing framework
- **TypeScript Compiler**: Strict type checking

## 🎯 Design Patterns & Best Practices

### Architectural Patterns
- **Repository Pattern**: Clean separation of data access logic
- **Service Layer Pattern**: Business logic abstraction
- **Observer Pattern**: Reactive programming with RxJS
- **Dependency Injection**: Loose coupling and testability
- **Strategy Pattern**: Flexible algorithms for sorting/filtering

### Development Best Practices
- **SOLID Principles**: Single responsibility, open/closed, etc.
- **Clean Code**: Readable, maintainable code structure
- **DRY Principle**: Don't repeat yourself
- **Type Safety**: Comprehensive TypeScript usage
- **Performance Optimization**: Lazy loading, OnPush change detection

## 🚀 Getting Started

### Prerequisites
```bash
Node.js >= 18.x
npm >= 9.x
Angular CLI >= 20.x
```

### Installation
```bash
# Clone the repository
git clone https://github.com/BerkayKismet/BerkayShop.git
cd BerkayShop

# Install dependencies
npm install

# Start development server
ng serve
```

### Environment Configuration

#### 1. Environment Variables Setup
Proje güvenliği için hassas bilgiler environment değişkenlerinde saklanmaktadır.

**Önemli:** `.env` dosyası `.gitignore`'da olduğu için GitHub'a yüklenmez. Bu dosyayı manuel olarak oluşturmanız gerekiyor.

#### 2. .env Dosyası Oluşturma
Proje kök dizininde `.env` dosyası oluşturun:

```bash
# .env dosyası oluştur
touch .env
```

#### 3. Environment Değişkenlerini Ayarlama
`.env` dosyasına aşağıdaki değişkenleri ekleyin:

```env
# Supabase Configuration
NG_APP_SUPABASE_URL=your_supabase_url_here
NG_APP_SUPABASE_KEY=your_supabase_anon_key_here

# API Configuration
NG_APP_API_BASE_URL=https://api.example.com
```

#### 4. Örnek Konfigürasyon
`env.example` dosyasını referans alarak kendi `.env` dosyanızı oluşturabilirsiniz:

```bash
# Örnek dosyayı kopyala
cp env.example .env
```

#### 5. Güvenlik Notları
- ✅ `.env` dosyası `.gitignore`'da olduğu için GitHub'a yüklenmez
- ✅ Hassas bilgiler environment değişkenlerinde saklanır
- ✅ `env.example` dosyası örnek konfigürasyon içerir
- ⚠️ `.env` dosyasını asla commit etmeyin
- ⚠️ Gerçek API anahtarlarınızı paylaşmayın

## 📦 Available Scripts

### Development
```bash
npm run start        # Start development server
npm run build        # Build for production
npm run watch        # Build and watch for changes
npm run test         # Run unit tests
```

### Code Quality
```bash
ng lint              # Run ESLint
ng test --code-coverage  # Generate test coverage
ng build --analyze   # Bundle analysis
```

## 🏎️ Performance Optimizations

### Category System Optimizations
- **Recursive SQL Queries**: Single database call for entire category trees
- **Multi-level Caching**: Category, slug, and tree-specific caches
- **hasSubcategories Flags**: Eliminates unnecessary database queries
- **Performance Monitoring**: Real-time performance metrics

### Cart System Optimizations
- **Hybrid Storage**: Local storage for guests, database for authenticated users
- **State Synchronization**: Seamless migration between storage types
- **Batch Operations**: Optimized database calls for cart updates
- **Memory Management**: Efficient state management with RxJS

### General Performance Features
- **Lazy Loading**: Feature modules loaded on demand
- **OnPush Change Detection**: Optimized Angular change detection
- **Image Optimization**: Responsive images with lazy loading
- **Bundle Optimization**: Tree shaking and code splitting

## 🔐 Security Features

### Authentication Security
- **JWT Token Management**: Secure token storage and refresh
- **Password Strength Validation**: Real-time password strength checking
- **Multi-factor Authentication**: OAuth integration with major providers
- **Session Management**: Secure session handling and cleanup

### Data Security
- **Row Level Security**: Supabase RLS policies
- **Input Validation**: Comprehensive form validation
- **XSS Protection**: Angular's built-in XSS protection
- **CSRF Protection**: Cross-site request forgery prevention

## 📊 State Management

### Service-Based State Management
```typescript
// Cart state management example
export class CartService {
  private stateSubject = new BehaviorSubject<CartState>({
    items: [],
    totalItems: 0,
    totalPrice: 0,
    isLoading: false
  });

  public readonly state$ = this.stateSubject.asObservable();
}
```

### Reactive Patterns
- **BehaviorSubject**: Stateful observables for component communication
- **Observable Streams**: Reactive data flow throughout the application
- **Async Pipe**: Template-based subscription management
- **Memory Leak Prevention**: Proper subscription cleanup

## 🧪 Testing Strategy

### Unit Testing
```bash
ng test              # Run all unit tests
ng test --watch      # Run tests in watch mode
ng test --code-coverage  # Generate coverage report
```

### Test Structure
- **Component Tests**: UI component testing with TestBed
- **Service Tests**: Business logic testing with mocks
- **Repository Tests**: Data access layer testing
- **Integration Tests**: End-to-end workflow testing

## 🚀 Deployment

### Production Build
```bash
ng build --configuration production
```

### Build Optimizations
- **Ahead-of-Time Compilation**: AOT compilation for smaller bundles
- **Tree Shaking**: Dead code elimination
- **Minification**: JavaScript and CSS minification
- **Bundle Analysis**: Analyze bundle size and dependencies

## 📱 Browser Support

### Supported Browsers
- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

### Mobile Support
- iOS Safari 14+
- Chrome Mobile 90+
- Samsung Internet 14+

## 🤝 Contributing

### Development Guidelines
1. Follow Angular style guide
2. Maintain TypeScript strict mode
3. Write comprehensive tests
4. Update documentation
5. Follow commit message conventions

### Code Style
- Use Prettier for code formatting
- Follow ESLint rules
- Maintain consistent naming conventions
- Document complex business logic

## 📚 Documentation

### Additional Documentation
- [Repository Pattern Implementation](./REPOSITORY_PATTERN.md)
- [Category Optimization Guide](./CATEGORY_OPTIMIZATION.md)
- [API Documentation](./docs/api.md)
- [Deployment Guide](./docs/deployment.md)

### Architecture Decisions
- Clean Architecture principles
- Repository pattern for data access
- Service layer for business logic
- Component-based UI architecture

## 🐛 Troubleshooting

### Common Issues
1. **Build Errors**: Check Node.js and Angular CLI versions
2. **Database Connection**: Verify Supabase configuration
3. **Performance Issues**: Enable production mode optimizations
4. **Authentication Errors**: Check OAuth provider settings

### Performance Monitoring
```typescript
// Performance monitoring example
this.performanceService.startTiming('category-load');
// ... operation
this.performanceService.endTiming('category-load');
```

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- Angular team for the excellent framework
- Supabase team for the backend infrastructure
- Open source community for inspiration and contributions

---

**Built with ❤️ by Berkay Kısmet**

For questions, issues, or contributions, please visit the [GitHub repository](https://github.com/BerkayKismet/BerkayShop).
