'use client';

import React, { useState, useEffect, use } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Star,
    ShoppingBag,
    Heart,
    Share2,
    ChevronRight,
    Minus,
    Plus,
    Check,
    Truck,
    RotateCcw,
    ShieldCheck,
    Shield,
    Droplets,
    Leaf,
    Sparkles,
    Sun,
    Zap,
    FlaskConical,
    Heart as HeartIcon,
    Sprout,
} from 'lucide-react';
import { getProductBySlug as fetchProduct, getRelatedProductsSimple, getProductReviews, submitReview, type ProductDetail as SupabaseProduct, type ProductCard, type Review } from '@/lib/supabase/queries';
import { useCart } from '@/lib/CartContext';
import { useWishlist } from '@/lib/WishlistContext';
import { useAuth } from '@/lib/AuthContext';

/* ===== Local Display Types (matches existing UI) ===== */
interface ProductDetail {
    id: string;
    slug: string;
    title: string;
    subtitle: string;
    images: string[];
    price: number;
    originalPrice: number;
    discountPercent: number;
    couponPrice: number;
    couponCode: string;
    rating: number;
    reviewCount: string;
    badge?: string;
    category: string;
    description: string;
    highlights: string[];
    howToUse: string;
    ingredients: string;
    keyBenefits: { icon: string; title: string; desc: string }[];
    sizes: { id?: string; label: string; ml: string; price: number; active?: boolean }[];
    inStock: boolean;
}

function mapSupabaseToDisplay(p: SupabaseProduct): ProductDetail {
    return {
        id: p.id,
        slug: p.slug,
        title: p.name,
        subtitle: p.subtitle || '',
        images: (p.images && p.images.length > 0) ? p.images.map(img => img.url) : ['https://images.unsplash.com/photo-1556228578-0d85b1a4d571?w=600&q=80'],
        price: p.base_price,
        originalPrice: p.compare_at_price || p.base_price,
        discountPercent: p.discount_percent || 0,
        couponPrice: Math.round(p.base_price * 0.9),
        couponCode: 'VALLEY10',
        rating: p.rating_avg || 0,
        reviewCount: String(p.review_count || 0),
        badge: undefined,
        category: p.category_name || 'Products',
        description: p.description || 'No description available.',
        highlights: p.highlights || [],
        howToUse: p.how_to_use || 'Apply as directed.',
        ingredients: p.ingredients || 'See product packaging.',
        keyBenefits: p.key_benefits || [],
        sizes: (p.sizes && p.sizes.length > 0) ? p.sizes.map(s => ({
            id: s.id,
            label: s.label,
            ml: s.ml || '',
            price: s.price,
            active: s.is_default,
        })) : [{ label: 'Default', ml: '', price: p.base_price, active: true }],
        inStock: p.in_stock,
    };
}

function mapCardToDisplay(p: ProductCard): ProductDetail {
    return {
        id: p.id,
        slug: p.slug,
        title: p.name,
        subtitle: p.subtitle || '',
        images: [p.primary_image_url || 'https://images.unsplash.com/photo-1556228578-0d85b1a4d571?w=600&q=80'],
        price: p.base_price,
        originalPrice: p.compare_at_price || p.base_price,
        discountPercent: p.discount_percent || 0,
        couponPrice: Math.round(p.base_price * 0.9),
        couponCode: 'VALLEY10',
        rating: p.rating_avg || 0,
        reviewCount: String(p.review_count || 0),
        badge: (p.badges && p.badges.length > 0) ? p.badges[0].badge : undefined,
        category: p.category_name || 'Products',
        description: '',
        highlights: [],
        howToUse: '',
        ingredients: '',
        keyBenefits: [],
        sizes: [{ label: 'Default', ml: '', price: p.base_price, active: true }],
        inStock: p.in_stock,
    };
}

/* ===== Icon Map ===== */
const iconMap: Record<string, React.ComponentType<{ size?: number; style?: React.CSSProperties }>> = {
    Shield, Droplets, Leaf, Sparkles, Sun, Zap, FlaskConical, Heart: HeartIcon, Sprout,
};

/* ===== Main Page Component ===== */
export default function ProductDetailPage({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = use(params);
    const [product, setProduct] = useState<ProductDetail | null>(null);
    const [related, setRelated] = useState<ProductDetail[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        setLoading(true);
        Promise.all([
            fetchProduct(slug),
            getRelatedProductsSimple(slug, 4),
        ]).then(([dbProduct, dbRelated]) => {
            if (dbProduct) {
                setProduct(mapSupabaseToDisplay(dbProduct));
            } else {
                setProduct(null);
            }
            setRelated((dbRelated || []).map(mapCardToDisplay));
            setLoading(false);
        });
    }, [slug]);

    if (loading) {
        return (
            <div style={{
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                minHeight: '60vh', background: '#ffffff', fontFamily: "'Inter', sans-serif",
            }}>
                <div style={{
                    width: '40px', height: '40px', border: '3px solid #f0f0f0',
                    borderTopColor: '#c9a96e', borderRadius: '50%',
                    animation: 'spin 0.8s linear infinite',
                }} />
                <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
                <p style={{ color: '#888', marginTop: '16px', fontSize: '14px' }}>Loading product...</p>
            </div>
        );
    }

    if (!product) {
        return (
            <div style={{
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                minHeight: '60vh', background: '#ffffff', fontFamily: "'Inter', sans-serif",
            }}>
                <h1 style={{ fontSize: '28px', fontWeight: 700, color: '#1a1a1a', marginBottom: '12px' }}>
                    Product not found
                </h1>
                <p style={{ color: '#888', marginBottom: '24px' }}>The product you&apos;re looking for doesn&apos;t exist.</p>
                <Link href="/" style={{
                    padding: '12px 32px', background: '#f5c518', color: '#1a1a1a', borderRadius: '10px',
                    fontWeight: 700, fontSize: '14px', textDecoration: 'none',
                }}>
                    Go Back Home
                </Link>
            </div>
        );
    }

    return (
        <div style={{ background: '#ffffff', minHeight: '100vh' }}>
            {/* Breadcrumbs */}
            <BreadcrumbNav product={product} />

            {/* Main Product Section */}
            <section style={{ maxWidth: '1400px', margin: '0 auto', padding: '0 48px 60px' }}>
                <div className="pdp-grid" style={{
                    display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '56px', alignItems: 'start',
                }}>
                    {/* Left — Image Gallery */}
                    <ImageGallery images={product.images} title={product.title} badge={product.badge} />

                    {/* Right — Product Info */}
                    <ProductInfo product={product} />
                </div>
            </section>

            {/* Key Benefits Strip */}
            <KeyBenefitsStrip benefits={product.keyBenefits} />

            {/* Tabbed Content */}
            <TabbedContent product={product} />

            {/* Trust Strip */}
            <TrustStrip />

            {/* Related Products */}
            {related.length > 0 && <RelatedProducts products={related} />}
        </div>
    );
}

/* ===== Breadcrumb ===== */
function BreadcrumbNav({ product }: { product: ProductDetail }) {
    return (
        <nav style={{
            maxWidth: '1400px', margin: '0 auto', padding: '20px 48px',
            display: 'flex', alignItems: 'center', gap: '8px',
            fontFamily: "'Inter', sans-serif", fontSize: '13px', color: '#999',
        }}>
            <Link href="/" style={{ color: '#999', textDecoration: 'none', transition: 'color 0.2s' }}
                onMouseEnter={(e) => e.currentTarget.style.color = '#1a1a1a'}
                onMouseLeave={(e) => e.currentTarget.style.color = '#999'}>
                Home
            </Link>
            <ChevronRight size={14} style={{ color: '#ccc' }} />
            <span style={{ color: '#999' }}>{product.category}</span>
            <ChevronRight size={14} style={{ color: '#ccc' }} />
            <span style={{ color: '#1a1a1a', fontWeight: 500, maxWidth: '300px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {product.title}
            </span>
        </nav>
    );
}

/* ===== Image Gallery ===== */
function ImageGallery({ images, title, badge }: { images: string[]; title: string; badge?: string }) {
    const [activeIndex, setActiveIndex] = useState(0);

    return (
        <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            style={{ position: 'sticky', top: '100px' }}
        >
            {/* Main Image */}
            <div style={{
                position: 'relative', width: '100%', aspectRatio: '1', borderRadius: '20px',
                overflow: 'hidden', background: '#f8f6f3', marginBottom: '16px',
                border: '1px solid #f0f0f0',
            }}>
                <AnimatePresence mode="wait">
                    <motion.div
                        key={activeIndex}
                        initial={{ opacity: 0, scale: 1.02 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.98 }}
                        transition={{ duration: 0.3 }}
                        style={{ position: 'absolute', inset: 0 }}
                    >
                        <Image
                            src={images[activeIndex]}
                            alt={title}
                            fill
                            sizes="(max-width: 768px) 100vw, 50vw"
                            style={{ objectFit: 'cover' }}
                            priority
                        />
                    </motion.div>
                </AnimatePresence>

                {/* Badge */}
                {badge && (
                    <span style={{
                        position: 'absolute', top: '20px', left: '20px', background: '#2e7d32',
                        color: '#fff', fontSize: '12px', fontWeight: 700, padding: '6px 16px',
                        borderRadius: '8px', fontFamily: "'Inter', sans-serif",
                        boxShadow: '0 2px 12px rgba(46,125,50,0.3)',
                    }}>
                        {badge}
                    </span>
                )}

                {/* Wishlist & Share Buttons */}
                <div style={{
                    position: 'absolute', top: '20px', right: '20px',
                    display: 'flex', flexDirection: 'column', gap: '10px',
                }}>
                    {[Heart, Share2].map((Icon, i) => (
                        <button key={i} style={{
                            width: '44px', height: '44px', borderRadius: '50%',
                            background: 'rgba(255,255,255,0.92)', backdropFilter: 'blur(8px)',
                            border: 'none', cursor: 'pointer', display: 'flex',
                            alignItems: 'center', justifyContent: 'center',
                            boxShadow: '0 2px 12px rgba(0,0,0,0.08)', transition: 'all 0.2s',
                        }}
                            onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.1)'}
                            onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
                        >
                            <Icon size={20} color="#555" />
                        </button>
                    ))}
                </div>
            </div>

            {/* Thumbnails */}
            <div style={{ display: 'flex', gap: '12px' }}>
                {images.map((img, idx) => (
                    <button
                        key={idx}
                        onClick={() => setActiveIndex(idx)}
                        style={{
                            flex: 1, aspectRatio: '1', borderRadius: '14px', overflow: 'hidden',
                            border: idx === activeIndex ? '2.5px solid #2e7d32' : '2px solid #eee',
                            cursor: 'pointer', position: 'relative', background: '#f8f6f3',
                            transition: 'all 0.25s ease',
                            opacity: idx === activeIndex ? 1 : 0.65,
                            transform: idx === activeIndex ? 'scale(1.02)' : 'scale(1)',
                        }}
                        onMouseEnter={(e) => { if (idx !== activeIndex) e.currentTarget.style.opacity = '0.85'; }}
                        onMouseLeave={(e) => { if (idx !== activeIndex) e.currentTarget.style.opacity = '0.65'; }}
                    >
                        <Image
                            src={img}
                            alt={`${title} thumbnail ${idx + 1}`}
                            fill
                            sizes="120px"
                            style={{ objectFit: 'cover' }}
                        />
                    </button>
                ))}
            </div>
        </motion.div>
    );
}

/* ===== Product Info ===== */
function ProductInfo({ product }: { product: ProductDetail }) {
    const [quantity, setQuantity] = useState(1);
    const [selectedSize, setSelectedSize] = useState(
        product.sizes.find((s) => s.active)?.ml || product.sizes[0].ml
    );
    const [showAdded, setShowAdded] = useState(false);
    const { addToCart } = useCart();
    const { isWishlisted, toggleWishlist } = useWishlist();
    const wishlisted = isWishlisted(product.id);
    const router = useRouter();

    const currentSize = product.sizes.find((s) => s.ml === selectedSize) || product.sizes[0];

    const handleAddToCart = () => {
        addToCart({
            id: String(product.id),
            slug: product.slug,
            name: product.title,
            image: product.images[0],
            price: currentSize.price,
            originalPrice: product.originalPrice,
            sizeId: currentSize.id,
            size: currentSize.label,
        }, quantity);
        setShowAdded(true);
    };

    const handleBuyNow = () => {
        addToCart({
            id: String(product.id),
            slug: product.slug,
            name: product.title,
            image: product.images[0],
            price: currentSize.price,
            originalPrice: product.originalPrice,
            sizeId: currentSize.id,
            size: currentSize.label,
        }, quantity);
        router.push('/cart');
    };

    // Reset the "Added" toast after 2 seconds
    useEffect(() => {
        if (showAdded) {
            const timer = setTimeout(() => setShowAdded(false), 2000);
            return () => clearTimeout(timer);
        }
    }, [showAdded]);

    return (
        <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, ease: 'easeOut', delay: 0.15 }}
            style={{ fontFamily: "'Inter', sans-serif" }}
        >
            {/* Category */}
            <span style={{
                fontSize: '12px', fontWeight: 600, color: '#2e7d32', textTransform: 'uppercase',
                letterSpacing: '1.5px', marginBottom: '8px', display: 'block',
            }}>
                {product.category}
            </span>

            {/* Title */}
            <h1 style={{
                fontFamily: "'Outfit', sans-serif", fontSize: '30px', fontWeight: 700,
                color: '#1a1a1a', lineHeight: 1.25, marginBottom: '6px',
            }}>
                {product.title}
            </h1>

            {/* Subtitle */}
            <p style={{ fontSize: '15px', color: '#888', marginBottom: '16px' }}>
                {product.subtitle}
            </p>

            {/* Rating Row */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
                <div style={{
                    display: 'inline-flex', alignItems: 'center', gap: '4px',
                    background: '#fff8e1', padding: '5px 12px', borderRadius: '8px',
                }}>
                    <Star size={15} fill="#e67e22" stroke="#e67e22" />
                    <span style={{ fontSize: '14px', fontWeight: 700, color: '#e67e22' }}>{product.rating}</span>
                </div>
                <span style={{ fontSize: '14px', color: '#888' }}>{product.reviewCount} Reviews</span>
                <span style={{
                    fontSize: '12px', color: '#2e7d32', fontWeight: 600,
                    background: '#e8f5e9', padding: '4px 12px', borderRadius: '20px',
                }}>
                    ✓ In Stock
                </span>
            </div>

            {/* Divider */}
            <div style={{ height: '1px', background: '#f0f0f0', marginBottom: '20px' }} />

            {/* Price Section */}
            <div style={{ marginBottom: '20px' }}>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '12px', marginBottom: '6px' }}>
                    <span style={{ fontSize: '32px', fontWeight: 800, color: '#1a1a1a' }}>
                        ₹{currentSize.price}
                    </span>
                    {product.originalPrice > currentSize.price && (
                        <span style={{ fontSize: '18px', color: '#bbb', textDecoration: 'line-through' }}>
                            ₹{product.originalPrice}
                        </span>
                    )}
                    {product.discountPercent > 0 && (
                        <span style={{
                            fontSize: '14px', fontWeight: 700, color: '#fff', background: '#ef4444',
                            padding: '3px 10px', borderRadius: '6px',
                        }}>
                            {product.discountPercent}% OFF
                        </span>
                    )}
                </div>
                {/* Coupon */}
                <div style={{
                    display: 'inline-flex', alignItems: 'center', gap: '8px',
                    background: 'linear-gradient(135deg, #e8f5e9, #f1f8e9)', padding: '8px 16px',
                    borderRadius: '10px', border: '1px dashed #4caf50',
                }}>
                    <span style={{ fontSize: '13px', fontWeight: 600, color: '#2e7d32' }}>
                        ⭐ Get it for ₹{product.couponPrice} with code
                    </span>
                    <span style={{
                        fontSize: '12px', fontWeight: 800, color: '#1a1a1a',
                        background: '#ffc107', padding: '2px 8px', borderRadius: '4px',
                    }}>
                        {product.couponCode}
                    </span>
                </div>
                <p style={{ fontSize: '12px', color: '#999', marginTop: '6px' }}>
                    Inclusive of all taxes. Free shipping on orders above ₹499.
                </p>
            </div>

            {/* Size Selector */}
            <div style={{ marginBottom: '24px' }}>
                <p style={{ fontSize: '14px', fontWeight: 600, color: '#1a1a1a', marginBottom: '10px' }}>
                    Select Size
                </p>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                    {product.sizes.map((size) => (
                        <button
                            key={size.ml}
                            onClick={() => setSelectedSize(size.ml)}
                            style={{
                                padding: '10px 20px', borderRadius: '10px', cursor: 'pointer',
                                fontSize: '13px', fontWeight: 600, transition: 'all 0.2s ease',
                                fontFamily: "'Inter', sans-serif",
                                background: selectedSize === size.ml ? '#1a1a1a' : '#fff',
                                color: selectedSize === size.ml ? '#fff' : '#1a1a1a',
                                border: selectedSize === size.ml ? '2px solid #1a1a1a' : '2px solid #e0e0e0',
                            }}
                            onMouseEnter={(e) => {
                                if (selectedSize !== size.ml) {
                                    e.currentTarget.style.borderColor = '#999';
                                }
                            }}
                            onMouseLeave={(e) => {
                                if (selectedSize !== size.ml) {
                                    e.currentTarget.style.borderColor = '#e0e0e0';
                                }
                            }}
                        >
                            {size.label} — ₹{size.price}
                        </button>
                    ))}
                </div>
            </div>

            {/* Quantity + Add to Cart Row */}
            <div style={{ display: 'flex', gap: '14px', alignItems: 'stretch', marginBottom: '16px' }}>
                {/* Quantity Selector */}
                <div style={{
                    display: 'flex', alignItems: 'center', gap: '0',
                    border: '2px solid #e0e0e0', borderRadius: '12px', overflow: 'hidden',
                }}>
                    <button onClick={() => setQuantity(Math.max(1, quantity - 1))} style={{
                        width: '46px', height: '50px', border: 'none', background: '#fafafa',
                        cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                        transition: 'background 0.15s',
                    }}
                        onMouseEnter={(e) => e.currentTarget.style.background = '#f0f0f0'}
                        onMouseLeave={(e) => e.currentTarget.style.background = '#fafafa'}
                    >
                        <Minus size={16} color="#555" />
                    </button>
                    <span style={{
                        width: '50px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: '16px', fontWeight: 700, color: '#1a1a1a', background: '#fff',
                    }}>
                        {quantity}
                    </span>
                    <button onClick={() => setQuantity(Math.min(10, quantity + 1))} style={{
                        width: '46px', height: '50px', border: 'none', background: '#fafafa',
                        cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                        transition: 'background 0.15s',
                    }}
                        onMouseEnter={(e) => e.currentTarget.style.background = '#f0f0f0'}
                        onMouseLeave={(e) => e.currentTarget.style.background = '#fafafa'}
                    >
                        <Plus size={16} color="#555" />
                    </button>
                </div>

                {/* Add to Cart */}
                <button
                    onClick={handleAddToCart}
                    style={{
                        flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px',
                        background: showAdded ? '#2e7d32' : '#f5c518',
                        color: showAdded ? '#fff' : '#1a1a1a',
                        border: 'none', borderRadius: '12px',
                        fontSize: '15px', fontWeight: 700, letterSpacing: '0.5px', cursor: 'pointer',
                        transition: 'all 0.3s ease', textTransform: 'uppercase',
                        fontFamily: "'Inter', sans-serif",
                    }}
                    onMouseEnter={(e) => { if (!showAdded) { e.currentTarget.style.background = '#e6b800'; e.currentTarget.style.transform = 'translateY(-1px)'; } }}
                    onMouseLeave={(e) => { if (!showAdded) { e.currentTarget.style.background = '#f5c518'; e.currentTarget.style.transform = 'translateY(0)'; } }}
                >
                    {showAdded ? <Check size={18} /> : <ShoppingBag size={18} />}
                    {showAdded ? '✓ ADDED TO CART' : 'ADD TO CART'}
                </button>

                {/* Wishlist */}
                <button
                    onClick={() => toggleWishlist(product.id)}
                    style={{
                        width: '54px', height: '54px', borderRadius: '12px', border: '2px solid #e0e0e0',
                        background: wishlisted ? '#fef2f2' : '#fff', cursor: 'pointer',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        transition: 'all 0.2s',
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.borderColor = '#ef4444'}
                    onMouseLeave={(e) => e.currentTarget.style.borderColor = wishlisted ? '#ef4444' : '#e0e0e0'}
                >
                    <Heart size={20} fill={wishlisted ? '#ef4444' : 'none'} color={wishlisted ? '#ef4444' : '#888'} />
                </button>
            </div>

            {/* Buy Now */}
            <button
                onClick={handleBuyNow}
                style={{
                    width: '100%', padding: '15px', background: '#1a1a1a', color: '#fff',
                    border: 'none', borderRadius: '12px', fontSize: '15px', fontWeight: 700,
                    letterSpacing: '0.5px', cursor: 'pointer', transition: 'all 0.2s ease',
                    textTransform: 'uppercase', fontFamily: "'Inter', sans-serif", marginBottom: '24px',
                }}
                onMouseEnter={(e) => { e.currentTarget.style.background = '#333'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = '#1a1a1a'; e.currentTarget.style.transform = 'translateY(0)'; }}
            >
                BUY NOW
            </button>

            {/* Highlights */}
            <div style={{
                background: '#fafafa', borderRadius: '14px', padding: '20px 24px',
                border: '1px solid #f0f0f0',
            }}>
                <p style={{ fontSize: '14px', fontWeight: 600, color: '#1a1a1a', marginBottom: '12px' }}>
                    Product Highlights
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {product.highlights.map((h, i) => (
                        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <Check size={16} color="#2e7d32" strokeWidth={3} />
                            <span style={{ fontSize: '13px', color: '#555' }}>{h}</span>
                        </div>
                    ))}
                </div>
            </div>
        </motion.div>
    );
}

/* ===== Key Benefits Strip ===== */
function KeyBenefitsStrip({ benefits }: { benefits: { icon: string; title: string; desc: string }[] }) {
    return (
        <section style={{ background: '#f8f8f5', padding: '48px 0', borderTop: '1px solid #f0f0f0', borderBottom: '1px solid #f0f0f0' }}>
            <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '0 48px' }}>
                <div style={{
                    display: 'grid', gridTemplateColumns: `repeat(${benefits.length}, 1fr)`, gap: '24px',
                }} className="benefits-grid">
                    {benefits.map((b, i) => {
                        const IconComp = iconMap[b.icon] || Shield;
                        return (
                            <motion.div
                                key={i}
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ delay: i * 0.1, duration: 0.5 }}
                                style={{
                                    display: 'flex', flexDirection: 'column', alignItems: 'center',
                                    textAlign: 'center', padding: '24px 16px',
                                    background: '#ffffff', borderRadius: '16px',
                                    border: '1px solid #f0f0f0', transition: 'all 0.3s',
                                }}
                                onMouseEnter={(e) => {
                                    (e.currentTarget as HTMLDivElement).style.boxShadow = '0 8px 24px rgba(0,0,0,0.06)';
                                    (e.currentTarget as HTMLDivElement).style.transform = 'translateY(-3px)';
                                }}
                                onMouseLeave={(e) => {
                                    (e.currentTarget as HTMLDivElement).style.boxShadow = 'none';
                                    (e.currentTarget as HTMLDivElement).style.transform = 'translateY(0)';
                                }}
                            >
                                <div style={{
                                    width: '52px', height: '52px', borderRadius: '14px',
                                    background: 'linear-gradient(135deg, #e8f5e9, #f1f8e9)',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    marginBottom: '14px',
                                }}>
                                    <IconComp size={24} style={{ color: '#2e7d32' }} />
                                </div>
                                <span style={{
                                    fontFamily: "'Inter', sans-serif", fontSize: '14px',
                                    fontWeight: 700, color: '#1a1a1a', marginBottom: '4px',
                                }}>
                                    {b.title}
                                </span>
                                <span style={{
                                    fontFamily: "'Inter', sans-serif", fontSize: '12px', color: '#888',
                                }}>
                                    {b.desc}
                                </span>
                            </motion.div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}

/* ===== Tabbed Content ===== */
function TabbedContent({ product }: { product: ProductDetail }) {
    const [activeTab, setActiveTab] = useState<'description' | 'howToUse' | 'ingredients' | 'reviews'>('description');
    const [reviews, setReviews] = useState<Review[]>([]);
    const [reviewLoading, setReviewLoading] = useState(false);
    const { user } = useAuth();
    const [reviewForm, setReviewForm] = useState({ rating: 5, title: '', body: '' });
    const [submitting, setSubmitting] = useState(false);
    const [submitted, setSubmitted] = useState(false);

    useEffect(() => {
        if (activeTab === 'reviews' && reviews.length === 0) {
            setReviewLoading(true);
            getProductReviews(product.id).then(data => {
                setReviews(data);
                setReviewLoading(false);
            });
        }
    }, [activeTab, product.id, reviews.length]);

    const handleSubmitReview = async () => {
        if (!user?.id || reviewForm.rating < 1) return;
        setSubmitting(true);
        const { error } = await submitReview({
            product_id: product.id,
            user_id: user.id,
            rating: reviewForm.rating,
            title: reviewForm.title,
            body: reviewForm.body,
        });
        setSubmitting(false);
        if (!error) {
            setSubmitted(true);
            setReviewForm({ rating: 5, title: '', body: '' });
        }
    };

    const tabs = [
        { key: 'description' as const, label: 'Description' },
        { key: 'howToUse' as const, label: 'How to Use' },
        { key: 'ingredients' as const, label: 'Ingredients' },
        { key: 'reviews' as const, label: `Reviews (${product.reviewCount})` },
    ];

    const textContent: Record<string, string> = {
        description: product.description,
        howToUse: product.howToUse,
        ingredients: product.ingredients,
    };

    // Rating distribution
    const ratingDist = [5, 4, 3, 2, 1].map(star => {
        const count = reviews.filter(r => r.rating === star).length;
        return { star, count, pct: reviews.length > 0 ? (count / reviews.length) * 100 : 0 };
    });

    return (
        <section style={{ maxWidth: '1400px', margin: '0 auto', padding: '56px 48px' }}>
            {/* Tab Headers */}
            <div style={{
                display: 'flex', gap: '0', borderBottom: '2px solid #f0f0f0', marginBottom: '32px',
                overflowX: 'auto',
            }}>
                {tabs.map((tab) => (
                    <button
                        key={tab.key}
                        onClick={() => setActiveTab(tab.key)}
                        style={{
                            padding: '14px 28px', border: 'none', background: 'none', cursor: 'pointer',
                            fontFamily: "'Inter', sans-serif", fontSize: '15px',
                            fontWeight: activeTab === tab.key ? 700 : 500,
                            color: activeTab === tab.key ? '#1a1a1a' : '#999',
                            borderBottom: activeTab === tab.key ? '3px solid #2e7d32' : '3px solid transparent',
                            transition: 'all 0.2s ease', marginBottom: '-2px',
                            whiteSpace: 'nowrap',
                        }}
                        onMouseEnter={(e) => { if (activeTab !== tab.key) e.currentTarget.style.color = '#555'; }}
                        onMouseLeave={(e) => { if (activeTab !== tab.key) e.currentTarget.style.color = '#999'; }}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* Tab Content */}
            <AnimatePresence mode="wait">
                <motion.div
                    key={activeTab}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.25 }}
                >
                    {activeTab !== 'reviews' ? (
                        <div style={{
                            fontFamily: "'Inter', sans-serif", fontSize: '15px', lineHeight: 1.8,
                            color: '#555', maxWidth: '800px',
                        }}>
                            {textContent[activeTab]}
                        </div>
                    ) : (
                        <div>
                            {reviewLoading ? (
                                <div style={{ textAlign: 'center', padding: '40px', color: '#888' }}>
                                    Loading reviews...
                                </div>
                            ) : (
                                <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: '48px', alignItems: 'start' }} className="review-grid">
                                    {/* Rating Summary */}
                                    <div style={{
                                        background: '#fafafa', borderRadius: '16px', padding: '24px',
                                        border: '1px solid #f0f0f0',
                                    }}>
                                        <div style={{ textAlign: 'center', marginBottom: '20px' }}>
                                            <div style={{ fontSize: '48px', fontWeight: 800, color: '#1a1a1a', lineHeight: 1 }}>
                                                {product.rating}
                                            </div>
                                            <div style={{ display: 'flex', justifyContent: 'center', gap: '4px', margin: '8px 0' }}>
                                                {[1, 2, 3, 4, 5].map(s => (
                                                    <Star key={s} size={18}
                                                        fill={s <= Math.round(product.rating) ? '#e67e22' : 'none'}
                                                        stroke="#e67e22" />
                                                ))}
                                            </div>
                                            <div style={{ fontSize: '13px', color: '#888' }}>
                                                Based on {product.reviewCount} reviews
                                            </div>
                                        </div>
                                        {/* Distribution bars */}
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                            {ratingDist.map(rd => (
                                                <div key={rd.star} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                    <span style={{ fontSize: '13px', fontWeight: 600, color: '#555', width: '14px' }}>{rd.star}</span>
                                                    <Star size={12} fill="#e67e22" stroke="#e67e22" />
                                                    <div style={{
                                                        flex: 1, height: '8px', background: '#eee', borderRadius: '4px', overflow: 'hidden',
                                                    }}>
                                                        <div style={{
                                                            width: `${rd.pct}%`, height: '100%',
                                                            background: '#e67e22', borderRadius: '4px',
                                                            transition: 'width 0.5s ease',
                                                        }} />
                                                    </div>
                                                    <span style={{ fontSize: '12px', color: '#999', width: '24px', textAlign: 'right' }}>{rd.count}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Reviews list + form */}
                                    <div>
                                        {/* Write review form */}
                                        {user ? (
                                            <div style={{
                                                background: '#fafafa', borderRadius: '16px', padding: '24px',
                                                border: '1px solid #f0f0f0', marginBottom: '32px',
                                            }}>
                                                <h4 style={{ fontFamily: "'Outfit', sans-serif", fontSize: '18px', fontWeight: 700, marginBottom: '16px', color: '#1a1a1a' }}>
                                                    Write a Review
                                                </h4>
                                                {submitted ? (
                                                    <div style={{
                                                        padding: '16px', background: '#e8f5e9', borderRadius: '10px',
                                                        color: '#2e7d32', fontSize: '14px', fontWeight: 600, textAlign: 'center',
                                                    }}>
                                                        ✓ Thank you! Your review has been submitted for moderation.
                                                    </div>
                                                ) : (
                                                    <>
                                                        {/* Star selector */}
                                                        <div style={{ display: 'flex', gap: '6px', marginBottom: '14px' }}>
                                                            {[1, 2, 3, 4, 5].map(s => (
                                                                <button key={s}
                                                                    onClick={() => setReviewForm(p => ({ ...p, rating: s }))}
                                                                    style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '2px' }}
                                                                >
                                                                    <Star size={24}
                                                                        fill={s <= reviewForm.rating ? '#e67e22' : 'none'}
                                                                        stroke="#e67e22"
                                                                        strokeWidth={2} />
                                                                </button>
                                                            ))}
                                                        </div>
                                                        <input
                                                            placeholder="Review title (optional)"
                                                            value={reviewForm.title}
                                                            onChange={e => setReviewForm(p => ({ ...p, title: e.target.value }))}
                                                            style={{
                                                                width: '100%', padding: '10px 14px', borderRadius: '10px',
                                                                border: '1px solid #e0e0e0', fontSize: '14px', marginBottom: '10px',
                                                                fontFamily: "'Inter', sans-serif", outline: 'none',
                                                            }}
                                                        />
                                                        <textarea
                                                            placeholder="Share your experience..."
                                                            value={reviewForm.body}
                                                            onChange={e => setReviewForm(p => ({ ...p, body: e.target.value }))}
                                                            rows={4}
                                                            style={{
                                                                width: '100%', padding: '10px 14px', borderRadius: '10px',
                                                                border: '1px solid #e0e0e0', fontSize: '14px', marginBottom: '14px',
                                                                fontFamily: "'Inter', sans-serif", outline: 'none', resize: 'vertical',
                                                            }}
                                                        />
                                                        <button
                                                            onClick={handleSubmitReview}
                                                            disabled={submitting}
                                                            style={{
                                                                padding: '10px 24px', background: '#1a1a1a', color: '#fff',
                                                                border: 'none', borderRadius: '10px', fontSize: '14px',
                                                                fontWeight: 600, cursor: submitting ? 'not-allowed' : 'pointer',
                                                                opacity: submitting ? 0.6 : 1,
                                                            }}
                                                        >
                                                            {submitting ? 'Submitting...' : 'Submit Review'}
                                                        </button>
                                                    </>
                                                )}
                                            </div>
                                        ) : (
                                            <div style={{
                                                padding: '20px', background: '#fff8e1', borderRadius: '12px',
                                                border: '1px solid #fef3cd', marginBottom: '32px',
                                                fontSize: '14px', color: '#856404', textAlign: 'center',
                                            }}>
                                                <a href="/auth" style={{ color: '#2e7d32', fontWeight: 700, textDecoration: 'underline' }}>Sign in</a>
                                                {' '}to write a review
                                            </div>
                                        )}

                                        {/* Review list */}
                                        {reviews.length === 0 ? (
                                            <div style={{ textAlign: 'center', padding: '32px', color: '#999', fontSize: '14px' }}>
                                                No reviews yet. Be the first to review this product!
                                            </div>
                                        ) : (
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                                                {reviews.map(review => (
                                                    <div key={review.id} style={{
                                                        padding: '20px', borderRadius: '14px', border: '1px solid #f0f0f0',
                                                        background: '#fff',
                                                    }}>
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                                                            <div style={{ display: 'flex', gap: '2px' }}>
                                                                {[1, 2, 3, 4, 5].map(s => (
                                                                    <Star key={s} size={14}
                                                                        fill={s <= review.rating ? '#e67e22' : 'none'}
                                                                        stroke="#e67e22" />
                                                                ))}
                                                            </div>
                                                            {review.is_verified && (
                                                                <span style={{
                                                                    fontSize: '11px', fontWeight: 600, color: '#2e7d32',
                                                                    background: '#e8f5e9', padding: '2px 8px', borderRadius: '4px',
                                                                }}>Verified Purchase</span>
                                                            )}
                                                        </div>
                                                        {review.title && (
                                                            <h5 style={{
                                                                fontSize: '15px', fontWeight: 600, color: '#1a1a1a',
                                                                marginBottom: '6px', fontFamily: "'Inter', sans-serif",
                                                            }}>{review.title}</h5>
                                                        )}
                                                        {review.body && (
                                                            <p style={{
                                                                fontSize: '14px', color: '#555', lineHeight: 1.6,
                                                                marginBottom: '10px',
                                                            }}>{review.body}</p>
                                                        )}
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: '#999' }}>
                                                            <span style={{ fontWeight: 600, color: '#666' }}>{review.user_name}</span>
                                                            <span>•</span>
                                                            <span>{new Date(review.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}</span>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </motion.div>
            </AnimatePresence>
        </section>
    );
}

/* ===== Trust Strip ===== */
function TrustStrip() {
    const items = [
        { icon: Truck, label: 'Free Delivery', desc: 'On orders above ₹499' },
        { icon: RotateCcw, label: '15-Day Returns', desc: 'Easy return policy' },
        { icon: ShieldCheck, label: '100% Genuine', desc: 'Authentic products only' },
        { icon: Star, label: '4.7★ Avg Rating', desc: 'Loved by thousands' },
    ];
    return (
        <section style={{
            background: '#1a1a1a', padding: '36px 0',
        }}>
            <div style={{
                maxWidth: '1400px', margin: '0 auto', padding: '0 48px',
                display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '24px',
            }} className="trust-grid">
                {items.map((item, i) => (
                    <div key={i} style={{
                        display: 'flex', alignItems: 'center', gap: '14px',
                        justifyContent: 'center',
                    }}>
                        <item.icon size={22} style={{ color: '#f5c518', flexShrink: 0 }} />
                        <div>
                            <span style={{
                                fontFamily: "'Inter', sans-serif", fontSize: '13px',
                                fontWeight: 700, color: '#ffffff', display: 'block',
                            }}>
                                {item.label}
                            </span>
                            <span style={{
                                fontFamily: "'Inter', sans-serif", fontSize: '11px', color: '#999',
                            }}>
                                {item.desc}
                            </span>
                        </div>
                    </div>
                ))}
            </div>
        </section>
    );
}

/* ===== Related Products ===== */
function RelatedProducts({ products }: { products: ProductDetail[] }) {
    const { addToCart } = useCart();
    const [addedId, setAddedId] = useState<string | null>(null);

    useEffect(() => {
        if (addedId !== null) {
            const timer = setTimeout(() => setAddedId(null), 1500);
            return () => clearTimeout(timer);
        }
    }, [addedId]);

    const handleAdd = (product: ProductDetail) => {
        const defaultSize = product.sizes.find((s) => s.active) || product.sizes[0];
        addToCart({
            id: String(product.id),
            slug: product.slug,
            name: product.title,
            image: product.images[0],
            price: defaultSize.price,
            originalPrice: product.originalPrice,
            size: defaultSize.label,
        });
        setAddedId(product.id);
    };

    return (
        <section style={{ background: '#ffffff', padding: '56px 0 72px' }}>
            <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '0 48px' }}>
                <h2 style={{
                    fontFamily: "'Outfit', sans-serif", fontSize: '26px', fontWeight: 700,
                    color: '#1a1a1a', marginBottom: '8px',
                }}>
                    You May Also Like
                </h2>
                <p style={{
                    fontFamily: "'Inter', sans-serif", fontSize: '14px', color: '#888',
                    marginBottom: '28px',
                }}>
                    Explore more products you&apos;ll love
                </p>

                <div style={{
                    display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '20px',
                }} className="products-grid">
                    {products.map((product, i) => {
                        const isAdded = addedId === product.id;
                        return (
                            <motion.div
                                key={product.id}
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ delay: i * 0.08, duration: 0.5 }}
                            >
                                <div style={{
                                    background: '#fff', borderRadius: '14px', overflow: 'hidden',
                                    border: '1px solid #f0f0f0', transition: 'all 0.3s',
                                    cursor: 'pointer',
                                }}
                                    onMouseEnter={(e) => {
                                        e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,0.08)';
                                        e.currentTarget.style.transform = 'translateY(-4px)';
                                    }}
                                    onMouseLeave={(e) => {
                                        e.currentTarget.style.boxShadow = 'none';
                                        e.currentTarget.style.transform = 'translateY(0)';
                                    }}
                                >
                                    <Link href={`/product/${product.slug}`} style={{ textDecoration: 'none' }}>
                                        {/* Image */}
                                        <div style={{
                                            position: 'relative', width: '100%', height: '220px',
                                            background: '#f8f6f3', overflow: 'hidden',
                                        }}>
                                            <Image
                                                src={product.images[0]}
                                                alt={product.title}
                                                fill
                                                sizes="25vw"
                                                style={{ objectFit: 'cover', transition: 'transform 0.5s' }}
                                                className="product-image"
                                            />
                                            {product.badge && (
                                                <span style={{
                                                    position: 'absolute', top: '12px', left: '12px',
                                                    background: '#2e7d32', color: '#fff',
                                                    fontSize: '11px', fontWeight: 600, padding: '4px 10px',
                                                    borderRadius: '4px',
                                                }}>
                                                    {product.badge}
                                                </span>
                                            )}
                                        </div>

                                        {/* Content */}
                                        <div style={{ padding: '14px 14px 8px' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
                                                <span style={{
                                                    display: 'inline-flex', alignItems: 'center', gap: '3px',
                                                    background: '#fff8e1', padding: '3px 8px', borderRadius: '4px',
                                                    fontSize: '12px', fontWeight: 700, color: '#e67e22',
                                                    fontFamily: "'Inter', sans-serif",
                                                }}>
                                                    <Star size={12} fill="#e67e22" stroke="#e67e22" />
                                                    {product.rating}
                                                </span>
                                                <span style={{ fontSize: '12px', color: '#999', fontFamily: "'Inter', sans-serif" }}>
                                                    | {product.reviewCount} Reviews
                                                </span>
                                            </div>
                                            <h3 style={{
                                                fontFamily: "'Inter', sans-serif", fontSize: '13px',
                                                fontWeight: 600, color: '#1a1a1a', lineHeight: 1.4,
                                                marginBottom: '8px', display: '-webkit-box',
                                                WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
                                                overflow: 'hidden',
                                            }}>
                                                {product.title}
                                            </h3>
                                            <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
                                                <span style={{ fontSize: '18px', fontWeight: 800, color: '#1a1a1a', fontFamily: "'Inter', sans-serif" }}>
                                                    ₹{product.price}
                                                </span>
                                                {product.originalPrice > product.price && (
                                                    <span style={{ fontSize: '13px', color: '#bbb', textDecoration: 'line-through', fontFamily: "'Inter', sans-serif" }}>
                                                        ₹{product.originalPrice}
                                                    </span>
                                                )}
                                                {product.discountPercent > 0 && (
                                                    <span style={{ fontSize: '12px', fontWeight: 600, color: '#e67e22', fontFamily: "'Inter', sans-serif" }}>
                                                        {product.discountPercent}% OFF
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </Link>
                                    {/* Add to Cart button */}
                                    <div style={{ padding: '0 14px 14px' }}>
                                        <button
                                            onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleAdd(product); }}
                                            style={{
                                                width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                                                background: isAdded ? '#2e7d32' : '#f5c518',
                                                color: isAdded ? '#fff' : '#1a1a1a',
                                                border: 'none', borderRadius: '8px', padding: '10px 0',
                                                fontSize: '13px', fontWeight: 700, fontFamily: "'Inter', sans-serif",
                                                cursor: 'pointer', transition: 'all 0.3s ease', letterSpacing: '0.5px',
                                                marginTop: '6px',
                                            }}
                                            onMouseEnter={(e) => { if (!isAdded) e.currentTarget.style.background = '#e6b800'; }}
                                            onMouseLeave={(e) => { if (!isAdded) e.currentTarget.style.background = '#f5c518'; }}
                                        >
                                            {isAdded ? <Check size={14} /> : <ShoppingBag size={14} />}
                                            {isAdded ? '✓ ADDED' : 'ADD TO CART'}
                                        </button>
                                    </div>
                                </div>
                            </motion.div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}
