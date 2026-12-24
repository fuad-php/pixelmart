export type Role = "buyer" | "seller" | "admin";
export type AccountStatus = "active" | "blocked";
export type ProductStatus = "pending" | "approved" | "rejected" | "archived";
export type OrderStatus = "pending" | "paid" | "failed" | "cancelled";
export type PaymentStatus = "pending" | "paid" | "failed" | "cancelled";
export type ApplicationStatus = "pending" | "approved" | "rejected";
export type VerificationStatus = "none" | "pending" | "approved" | "rejected";
export type Tint = "mint" | "butter" | "blush" | "sky" | "lilac" | "peach";

export interface Meta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  tint: Tint;
  active: boolean;
}

export interface ProductImage {
  url: string;
  publicId?: string | null;
}

export interface ProductUpdate {
  id: string;
  version: string;
  title: string;
  notes: string;
  createdAt: string;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  categorySlug: string;
  categoryName: string;
  shortDescription: string;
  fullDescription: string;
  thumbnail: ProductImage;
  previewImages: ProductImage[];
  price: number;
  discountPrice: number | null;
  effectivePrice: number;
  tags: string[];
  fileType: string;
  fileSize: number;
  file: { format: string; bytes: number };
  seller: { id: string; name: string; ownerName: string };
  ratingAvg: number;
  ratingCount: number;
  totalSales: number;
  updates: ProductUpdate[];
  createdAt: string;
  updatedAt: string;
  approvedAt: string | null;
}

export interface SellerProduct extends Product {
  status: ProductStatus;
  rejectionReason: string;
  fileName: string;
  sellerEmail?: string;
}

export interface Creator {
  id: string;
  name: string;
  image: string | null;
  bio: string;
  role: Role;
  storeName: string;
  displayName: string;
  verified: boolean;
  createdAt: string;
  publishedCount?: number;
  totalSales?: number;
  avgRating?: number;
  description?: string;
  joinedAt?: string;
}

export interface ProductSeller {
  id: string;
  name: string;
  ownerName?: string;
  image?: string | null;
  bio?: string;
  verified: boolean;
  publishedCount: number;
  joinedAt?: string;
}

export interface ProductDetailPayload {
  product: Product;
  seller: ProductSeller;
  related: Product[];
  purchased: boolean;
}

export interface Review {
  id: string;
  productId: string;
  productName: string;
  productSlug: string;
  rating: number;
  comment: string;
  buyer: { id: string; name: string; image: string | null };
  createdAt: string;
  updatedAt: string;
  isRemoved?: boolean;
  removalReason?: string;
  product?: { id: string; name: string; slug: string; thumbnail: string; status: ProductStatus };
}

export interface ReviewSummary {
  average: number;
  count: number;
  distribution: Record<string, number>;
}

export interface HomePayload {
  featured: Product[];
  trending: Product[];
  recentlyAdded: Product[];
  creators: Creator[];
  reviews: Review[];
  stats: { approvedProducts: number; creators: number };
}

export interface Me {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: Role;
  status: AccountStatus;
  phone: string;
  bio: string;
  store: { name: string; description: string; contactPhone: string; portfolioUrl: string };
  verification: {
    status: VerificationStatus;
    legalName: string;
    businessType: string;
    documentUrl: string;
    contactPhone: string;
    submittedAt: string | null;
    reviewedAt: string | null;
    rejectionReason: string;
  };
  verified: boolean;
  wishlistCount: number;
  createdAt: string;
}

export interface OrderItem {
  productId: string;
  name: string;
  slug: string;
  thumbnail: string;
  categorySlug: string;
  sellerId: string;
  sellerName: string;
  regularPrice: number;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  paymentStatus: string;
  subtotal: number;
  discount: number;
  total: number;
  currency: string;
  coupon: { code: string; type: string; value: number; discountAmount: number } | null;
  items: OrderItem[];
  paidAt: string | null;
  createdAt: string;
  updatedAt: string;
  buyer?: { id: string; name: string; email: string };
}

export interface Payment {
  id: string;
  orderId: string;
  orderNumber: string;
  buyer: { id: string; name: string; email: string };
  transactionId: string;
  gateway: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  validationDate: string | null;
  gatewayRef: {
    sessionId: string;
    paymentIntentId: string;
    receiptUrl: string;
    paymentMethodType: string;
    cardBrand: string;
    cardLast4: string;
    livemode: boolean;
    verifiedVia: string;
  };
  createdAt: string;
}

export interface LibraryItem {
  productId: string;
  name: string;
  slug: string;
  thumbnail: string;
  categorySlug: string;
  purchasedAt: string;
  orderNumber: string;
  available: boolean;
  fileType: string;
  fileSize: number;
  lastAccessedAt: string | null;
  downloadCount: number;
  updates: (ProductUpdate & { isNew: boolean })[];
  hasUpdate: boolean;
}

export interface BuyerOverview {
  stats: {
    totalPurchases: number;
    totalSpent: number;
    downloadableProducts: number;
    totalReviews: number;
  };
  recentPurchases: Order[];
  library: LibraryItem[];
  recentDownloads: LibraryItem[];
}

export interface MonthlyPoint {
  month: string;
  label: string;
  gross?: number;
  commission?: number;
  net?: number;
  units?: number;
  orders?: number;
  revenue?: number;
  count?: number;
  buyers?: number;
  sellers?: number;
}

export interface SellerOverview {
  products: { total: number; approved: number; pending: number; rejected: number; archived: number };
  sales: {
    totalSales: number;
    units: number;
    orders: number;
    gross: number;
    commission: number;
    net: number;
    commissionRate: number;
  };
  rating: { average: number; count: number };
  monthly: MonthlyPoint[];
  bestSellers: {
    productId: string;
    name: string;
    slug: string;
    thumbnail: string;
    units: number;
    gross: number;
    commission: number;
    net: number;
  }[];
}

export interface SaleRow {
  orderId: string;
  orderNumber: string;
  buyerName: string;
  paidAt: string;
  productId: string;
  productName: string;
  productSlug: string;
  thumbnail: string;
  quantity: number;
  gross: number;
  commission: number;
  net: number;
}

export interface EarningRow {
  orderId: string;
  orderNumber: string;
  paidAt: string;
  buyerName: string;
  items: number;
  units: number;
  gross: number;
  commission: number;
  net: number;
}

export interface SellerProfilePayload {
  profile: Me;
  approvedProducts: {
    id: string;
    name: string;
    slug: string;
    thumbnail: string;
    categoryName: string;
    price: number;
    effectivePrice: number;
    ratingAvg: number;
    ratingCount: number;
    totalSales: number;
  }[];
  stats: { approvedProducts: number; totalSales: number };
}

export interface AdminOverview {
  stats: {
    totalUsers: number;
    sellers: number;
    buyers: number;
    admins: number;
    blocked: number;
    totalProducts: number;
    pendingApprovals: number;
    approvedProducts: number;
    totalOrders: number;
    paidOrders: number;
    verifiedRevenue: number;
    platformCommission: number;
    sellerNet: number;
  };
  monthlySales: MonthlyPoint[];
  monthlyRegistrations: MonthlyPoint[];
  categoryDistribution: { categorySlug: string; name: string; count: number; approved: number }[];
  pendingProducts: {
    id: string;
    name: string;
    slug: string;
    sellerName: string;
    categoryName: string;
    effectivePrice: number;
    thumbnail: string;
    createdAt: string;
    status: ProductStatus;
  }[];
}

export interface Coupon {
  id: string;
  code: string;
  type: "percent" | "fixed";
  value: number;
  minOrder: number;
  maxUses: number | null;
  usedCount: number;
  expiresAt: string;
  active: boolean;
  expired: boolean;
  exhausted: boolean;
  usable: boolean;
}

export interface SellerApplication {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  userImage: string | null;
  storeName: string;
  storeDescription: string;
  portfolioUrl: string;
  experience: string;
  contactPhone: string;
  status: ApplicationStatus;
  rejectionReason: string;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: Role;
  status: AccountStatus;
  verified: boolean;
  createdAt: string;
}

export interface AdminUserDetail extends AdminUserRow {
  phone: string;
  bio: string;
  store: { name?: string; description?: string; contactPhone?: string; portfolioUrl?: string };
  verification: {
    status: VerificationStatus;
    legalName?: string;
    businessType?: string;
    documentUrl?: string;
    contactPhone?: string;
    submittedAt?: string | null;
    reviewedAt?: string | null;
    rejectionReason?: string;
  };
  wishlistCount: number;
  stats: { paidOrders: number; totalSpent: number; products: number };
  application: { status: ApplicationStatus; storeName: string; createdAt: string; reviewedAt?: string | null; rejectionReason?: string } | null;
}

export interface VerificationItem {
  userId: string;
  name: string;
  email: string;
  image: string | null;
  storeName: string;
  role: Role;
  accountStatus: AccountStatus;
  verification: {
    status: VerificationStatus;
    legalName: string;
    businessType: string;
    documentUrl: string;
    contactPhone: string;
    submittedAt: string | null;
    reviewedAt: string | null;
    rejectionReason: string;
  };
}

export interface AiRecommendation {
  product: Product;
  reason: string;
}

export interface AiResult {
  recommendations: AiRecommendation[];
  source: "gemini" | "fallback" | "none";
  notice?: string;
}

export interface CheckoutResult {
  url: string;
  orderId: string;
  orderNumber: string;
  free: boolean;
}

export interface PaymentVerifyResult {
  status: string;
  order: Order;
  payment?: Payment | null;
}

export interface DownloadResult {
  url: string;
  expiresAt: number;
  fileName: string;
  productName: string;
  orderNumber: string;
}

export interface SellerReviewPayload {
  items: Review[];
  products: { productId: string; name: string; slug: string; count: number; avg: number }[];
}

export interface PlatformMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
}
