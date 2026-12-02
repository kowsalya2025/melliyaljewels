# MelliYal Boutique (மெல்லியல் Boutique)

**Tagline:** `ALL JEWELS. ONE PLACE. YOU.`

A full-stack, production-ready Indian imitation jewellery e-commerce web application featuring a luxury customer storefront (Warm Ivory `#F8F3E9`, Champagne Gold `#C5A253`, Deep Brown `#49351F`, Soft Beige `#E9DDC8`) and a secure owner-controlled Admin Dashboard.

---

## Project Folder Structure

```text
Melliyaljewels/
├── frontend/                   # React.js + Vite + Bootstrap 5 + Axios + Lucide Icons
│   ├── public/                 # Drop optional custom logo.png here
│   ├── src/
│   │   ├── admin/              # Admin console (Dashboard, Products, Categories, Inventory, Orders, Customers, Offers, Content, Reports)
│   │   ├── assets/             # MelliYal Boutique SVG logo with Tamil lettering
│   │   ├── components/         # BrandLogo, ProductCard, QuickViewModal
│   │   ├── context/            # StoreContext (Cart, Wishlist, Auth, Site Settings)
│   │   ├── customer/           # CustomerAccountPage (Orders, Tracking, Addresses, Wishlist, Profile)
│   │   ├── layouts/            # StoreLayout (Announcement bar, Header, Footer, Newsletter)
│   │   ├── pages/              # HomePage, ShopPage, ProductDetailPage, CartPage, CheckoutPage, CustomerAuthPage, ContactPage, AboutPage
│   │   ├── services/           # Axios API client with CSRF & Cart-Session handling
│   │   └── styles/             # Luxury boutique CSS theme
│   └── package.json
├── backend/                    # Core PHP 8+ REST API
│   ├── config/                 # env.php, database.php (PDO), cors.php
│   ├── controllers/            # Auth, Category, Product, Cart, Wishlist, Address, Order, Inventory, CustomerAdmin, Offer, Content, Dashboard, Report
│   ├── database/               # seed_admin.php (CLI admin creator/password reset)
│   ├── middleware/             # AuthMiddleware (session-based admin & customer guards)
│   ├── services/               # ProductCodeService (concurrency-safe code generator), InventoryService
│   ├── uploads/                # Uploaded banners, category & product images
│   ├── utils/                  # Response, Validator, Security (CSRF + Rate Limiting), FileUpload
│   ├── .htaccess
│   └── index.php               # Central API router
├── database/
│   └── melliyal_boutique.sql   # Full 22+ table normalized MySQL/MariaDB schema & realistic seed data
└── README.md
```

---

## Key Features Implemented

### 1. Customer Storefront
- **Homepage (18 sections):** Dynamic announcement bar, Tamil + English brand identity, live search bar, account/wishlist/cart icons, hero banner, Shop by Category, New Arrivals, Best Sellers, Trending Jewellery, Special Offers (copyable coupon codes), Featured Collections, Why Shop With Us, Customer Testimonials, Instagram showcase, Newsletter signup, and Footer.
- **Categories & Filtering:** Bangles, Stud Earrings, Chains, Hair Clips (dynamically managed by admin) with category filter, price range, New Arrivals, Best Sellers, In Stock toggle, sorting (Newest, Best Sellers, Price Low-High, High-Low), Quick View modal, and Wishlist.
- **Product Details:** Multi-image gallery, unique product code (`BA101`, `ST101`, `CH101`, `HC101`), MRP/selling/discount pricing, material & finish, Indian bangle size selector (`2.2`, `2.4`, `2.6`, `2.8`) with per-size stock, Buy Now, Add to Cart, and related products.
- **Cart & Checkout:** MySQL-backed cart (auto-merges guest bag upon login), stock validation, coupon validation, configurable free-shipping threshold, Indian address & PIN code validation, Cash on Delivery (COD) & UPI/Online payment option, unique Order ID confirmation (`MYB-YYYY-...`).
- **Customer Account:** Registration, Login, Forgot/Reset Password, Profile Management, Saved Addresses CRUD, My Orders with visual 6-step tracking timeline, and Wishlist.

### 2. Automatic Product Code Generator
- Transactional InnoDB row locking (`SELECT ... FOR UPDATE` on `product_code_sequences`) guarantees zero duplicate codes even during concurrent creation:
  - **Bangles:** `BA101`, `BA102`, `BA103`...
  - **Stud Earrings:** `ST101`, `ST102`, `ST103`...
  - **Chains:** `CH101`, `CH102`, `CH103`...
  - **Hair Clips:** `HC101`, `HC102`, `HC103`...
- Soft-deletes (`is_deleted = 1`) retire product codes permanently so deleted codes are **never reused**.
- Admin can optionally edit the suggested code before saving, with backend uniqueness verification.

### 3. Secure Admin Dashboard (`/admin`)
- **Overview:** 10 KPI cards, Daily Sales & Monthly Revenue charts, Recent Orders, Best-Selling Products, Low/Out-of-stock Alerts.
- **Products & Categories:** Full CRUD, multiple image uploads, purchase price (admin-only), sizes/variants, New Arrival / Best Seller / Featured / Trending toggles, active/inactive switches.
- **Inventory:** Live stock levels, low-stock & out-of-stock views, manual additions/reductions/adjustments with negative-stock prevention, complete audit history (`inventory_transactions`), automatic deduction on order placement & restoration on cancellation/return.
- **Orders & Invoices:** Status workflow (`Pending` -> `Confirmed` -> `Processing` -> `Packed` -> `Shipped` -> `Delivered` / `Cancelled` / `Returned`), courier & tracking number, payment status, **Printable Tax/Retail Invoice**.
- **Customers, Offers, Content & Reports:** Searchable customers, coupon builder, live banner/announcement/contact/shipping/UPI settings editor, Daily/Weekly/Monthly/Yearly/Product-wise/Category-wise/Inventory reports with **CSV Export** and **Print**.

---

## Setup Instructions (Windows / XAMPP / Local PHP + Vite)

### Step 1: Import the MySQL Database
1. Start **MySQL** (via XAMPP Control Panel or MySQL 8 Service).
2. Open **phpMyAdmin** (`http://localhost/phpmyadmin`) and import `database/melliyal_boutique.sql`, **OR** run in PowerShell:
   ```powershell
   Get-Content -Raw database\melliyal_boutique.sql | mysql -u root -p
   ```
   *(If MySQL `root` has no password on XAMPP, omit `-p`. You can also run `mysql -u root -e "source database/melliyal_boutique.sql"`.)*

### Step 2: Configure the PHP Backend
1. Copy `backend/.env.example` to `backend/.env` and verify your DB credentials (`DB_HOST`, `DB_NAME`, `DB_USER`, `DB_PASS`).
2. Ensure PHP extensions `pdo_mysql` and `fileinfo` are enabled in `php.ini`.
3. **Option A (Quick Dev Server):**
   ```powershell
   cd backend
   php -S 127.0.0.1:8000 index.php
   ```
4. **Option B (XAMPP Apache):**
   Place or symlink the folder inside `C:\xampp\htdocs\melliyal-boutique\` and set `VITE_API_URL=http://localhost/melliyal-boutique/backend` inside `frontend/.env`.

### Step 3: Create / Verify Secure Admin Account
The SQL seed includes a default owner account (`admin@melliyalboutique.in` / `ChangeMe@2026!`). To create a new admin or securely reset the admin password using PHP's `password_hash()`, run:
```powershell
php backend/database/seed_admin.php admin@melliyalboutique.in YourStrongPassword123 "MelliYal Owner"
```

### Step 4: Start the React Frontend
```powershell
cd frontend
npm install
npm run dev
```
Open:
- **Customer Storefront:** `http://localhost:5173`
- **Admin Dashboard:** `http://localhost:5173/admin/login`

---

## Official Logo Placement
The app includes a custom Tamil + English MelliYal Boutique crest (`frontend/src/assets/melliyal-logo.svg`). To use your exact uploaded raster logo file instead, simply save it as:
`frontend/public/logo.png`
The `BrandLogo` component will automatically render `/logo.png` across the header, footer, customer login, admin login, admin sidebar, and printable invoices.
