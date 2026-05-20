'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Minus,
    Plus,
    Trash2,
    ShoppingBag,
    ArrowLeft,
    ShieldCheck,
    Truck,
    Tag,
    ChevronRight,
} from 'lucide-react';
import { useCart } from '@/lib/CartContext';

export default function CartPage() {
    const { items, updateQuantity, removeFromCart, clearCart, totalItems, totalPrice } = useCart();

    const savings = items.reduce((sum, item) => {
        if (item.originalPrice && item.originalPrice > item.price) {
            return sum + (item.originalPrice - item.price) * item.quantity;
        }
        return sum;
    }, 0);

    const freeShippingThreshold = 499;
    const shippingFree = totalPrice >= freeShippingThreshold;
    const amountToFreeShipping = Math.max(0, freeShippingThreshold - totalPrice);

    /* ===== Empty Cart ===== */
    if (items.length === 0) {
        return (
            <div style={{
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                minHeight: '65vh', background: '#ffffff', fontFamily: "'Inter', sans-serif",
                padding: '48px 24px',
            }}>
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                    style={{ textAlign: 'center' }}
                >
                    <div style={{
                        width: '100px', height: '100px', borderRadius: '50%',
                        background: '#f8f8f5', display: 'flex', alignItems: 'center', justifyContent: 'center',
                        margin: '0 auto 24px',
                    }}>
                        <ShoppingBag size={40} color="#ccc" />
                    </div>
                    <h1 style={{
                        fontFamily: "'Outfit', sans-serif", fontSize: '28px', fontWeight: 700,
                        color: '#1a1a1a', marginBottom: '8px',
                    }}>
                        Your cart is empty
                    </h1>
                    <p style={{ fontSize: '15px', color: '#888', marginBottom: '28px', maxWidth: '400px' }}>
                        Looks like you haven&apos;t added anything to your cart yet. Explore our products and find something you love!
                    </p>
                    <Link href="/" style={{
                        display: 'inline-flex', alignItems: 'center', gap: '8px',
                        padding: '14px 36px', background: '#f5c518', color: '#1a1a1a', borderRadius: '12px',
                        fontWeight: 700, fontSize: '14px', textDecoration: 'none', textTransform: 'uppercase',
                        letterSpacing: '0.5px', transition: 'all 0.2s',
                    }}
                        onMouseEnter={(e) => { e.currentTarget.style.background = '#e6b800'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.background = '#f5c518'; e.currentTarget.style.transform = 'translateY(0)'; }}
                    >
                        <ArrowLeft size={16} />
                        Continue Shopping
                    </Link>
                </motion.div>
            </div>
        );
    }

    /* ===== Cart with Items ===== */
    return (
        <div style={{ background: '#f8f8f5', minHeight: '100vh', fontFamily: "'Inter', sans-serif" }}>
            {/* Breadcrumb */}
            <nav style={{
                maxWidth: '1400px', margin: '0 auto', padding: '20px 48px',
                display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#999',
            }}>
                <Link href="/" style={{ color: '#999', textDecoration: 'none', transition: 'color 0.2s' }}
                    onMouseEnter={(e) => e.currentTarget.style.color = '#1a1a1a'}
                    onMouseLeave={(e) => e.currentTarget.style.color = '#999'}>
                    Home
                </Link>
                <ChevronRight size={14} style={{ color: '#ccc' }} />
                <span style={{ color: '#1a1a1a', fontWeight: 500 }}>Shopping Cart</span>
            </nav>

            <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '0 48px 72px' }}>
                {/* Title */}
                <div style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    marginBottom: '28px',
                }}>
                    <h1 style={{
                        fontFamily: "'Outfit', sans-serif", fontSize: '28px', fontWeight: 700,
                        color: '#1a1a1a',
                    }}>
                        Shopping Cart <span style={{ fontSize: '16px', fontWeight: 400, color: '#888' }}>
                            ({totalItems} {totalItems === 1 ? 'item' : 'items'})
                        </span>
                    </h1>
                    <button
                        onClick={clearCart}
                        style={{
                            background: 'none', border: 'none', color: '#ef4444', fontSize: '13px',
                            fontWeight: 600, cursor: 'pointer', fontFamily: "'Inter', sans-serif",
                            transition: 'opacity 0.2s',
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.opacity = '0.7'}
                        onMouseLeave={(e) => e.currentTarget.style.opacity = '1'}
                    >
                        Clear Cart
                    </button>
                </div>

                {/* Free Shipping Bar */}
                {!shippingFree && (
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        style={{
                            background: '#fff8e1', borderRadius: '12px', padding: '14px 20px',
                            marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '12px',
                            border: '1px solid #ffd54f',
                        }}
                    >
                        <Truck size={20} color="#f59e0b" />
                        <div style={{ flex: 1 }}>
                            <p style={{ fontSize: '13px', fontWeight: 600, color: '#1a1a1a', margin: 0 }}>
                                Add ₹{amountToFreeShipping.toFixed(0)} more for <strong>FREE shipping!</strong>
                            </p>
                            <div style={{
                                width: '100%', height: '4px', background: '#fde68a', borderRadius: '2px',
                                marginTop: '6px', overflow: 'hidden',
                            }}>
                                <div style={{
                                    width: `${Math.min((totalPrice / freeShippingThreshold) * 100, 100)}%`,
                                    height: '100%', background: '#f59e0b', borderRadius: '2px',
                                    transition: 'width 0.4s ease',
                                }} />
                            </div>
                        </div>
                    </motion.div>
                )}
                {shippingFree && (
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        style={{
                            background: '#e8f5e9', borderRadius: '12px', padding: '14px 20px',
                            marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '12px',
                            border: '1px solid #a5d6a7',
                        }}
                    >
                        <Truck size={20} color="#2e7d32" />
                        <p style={{ fontSize: '13px', fontWeight: 600, color: '#2e7d32', margin: 0 }}>
                            🎉 You&apos;ve unlocked <strong>FREE shipping!</strong>
                        </p>
                    </motion.div>
                )}

                {/* Cart Grid */}
                <div className="cart-grid" style={{
                    display: 'grid', gridTemplateColumns: '1fr 380px', gap: '32px', alignItems: 'start',
                }}>
                    {/* Left — Cart Items */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        <AnimatePresence>
                            {items.map((item) => (
                                <motion.div
                                    key={`${item.id}-${item.size || ''}`}
                                    layout
                                    initial={{ opacity: 0, x: -20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    exit={{ opacity: 0, x: -20, height: 0, marginBottom: 0 }}
                                    transition={{ duration: 0.3 }}
                                    style={{
                                        background: '#ffffff', borderRadius: '16px', padding: '20px',
                                        display: 'flex', gap: '20px', border: '1px solid #f0f0f0',
                                        transition: 'box-shadow 0.2s',
                                    }}
                                    onMouseEnter={(e) => (e.currentTarget as HTMLDivElement).style.boxShadow = '0 4px 16px rgba(0,0,0,0.05)'}
                                    onMouseLeave={(e) => (e.currentTarget as HTMLDivElement).style.boxShadow = 'none'}
                                >
                                    {/* Image */}
                                    <Link href={`/product/${item.slug}`} style={{
                                        position: 'relative', width: '120px', height: '120px',
                                        borderRadius: '12px', overflow: 'hidden', flexShrink: 0,
                                        background: '#f8f6f3',
                                    }}>
                                        <Image
                                            src={item.image}
                                            alt={item.name}
                                            fill
                                            sizes="120px"
                                            style={{ objectFit: 'cover' }}
                                        />
                                    </Link>

                                    {/* Details */}
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                        <Link href={`/product/${item.slug}`} style={{ textDecoration: 'none' }}>
                                            <h3 style={{
                                                fontSize: '14px', fontWeight: 600, color: '#1a1a1a',
                                                lineHeight: 1.4, marginBottom: '4px',
                                                display: '-webkit-box', WebkitLineClamp: 2,
                                                WebkitBoxOrient: 'vertical', overflow: 'hidden',
                                            }}>
                                                {item.name}
                                            </h3>
                                        </Link>
                                        {item.size && (
                                            <p style={{ fontSize: '12px', color: '#888', marginBottom: '8px' }}>
                                                Size: {item.size}
                                            </p>
                                        )}

                                        {/* Price */}
                                        <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', marginBottom: '14px' }}>
                                            <span style={{ fontSize: '18px', fontWeight: 800, color: '#1a1a1a' }}>
                                                ₹{item.price}
                                            </span>
                                            {item.originalPrice && item.originalPrice > item.price && (
                                                <span style={{ fontSize: '13px', color: '#bbb', textDecoration: 'line-through' }}>
                                                    ₹{item.originalPrice}
                                                </span>
                                            )}
                                        </div>

                                        {/* Quantity + Remove */}
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                                            <div style={{
                                                display: 'flex', alignItems: 'center',
                                                border: '1.5px solid #e0e0e0', borderRadius: '10px', overflow: 'hidden',
                                            }}>
                                                <button
                                                    onClick={() => {
                                                        if (item.quantity <= 1) {
                                                            removeFromCart(item.id, item.size);
                                                        } else {
                                                            updateQuantity(item.id, item.quantity - 1, item.size);
                                                        }
                                                    }}
                                                    style={{
                                                        width: '36px', height: '36px', border: 'none', background: '#fafafa',
                                                        cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                        transition: 'background 0.15s',
                                                    }}
                                                    onMouseEnter={(e) => e.currentTarget.style.background = '#f0f0f0'}
                                                    onMouseLeave={(e) => e.currentTarget.style.background = '#fafafa'}
                                                >
                                                    <Minus size={14} color="#555" />
                                                </button>
                                                <span style={{
                                                    width: '40px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                    fontSize: '14px', fontWeight: 700, color: '#1a1a1a', background: '#fff',
                                                }}>
                                                    {item.quantity}
                                                </span>
                                                <button
                                                    onClick={() => updateQuantity(item.id, item.quantity + 1, item.size)}
                                                    style={{
                                                        width: '36px', height: '36px', border: 'none', background: '#fafafa',
                                                        cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                        transition: 'background 0.15s',
                                                    }}
                                                    onMouseEnter={(e) => e.currentTarget.style.background = '#f0f0f0'}
                                                    onMouseLeave={(e) => e.currentTarget.style.background = '#fafafa'}
                                                >
                                                    <Plus size={14} color="#555" />
                                                </button>
                                            </div>

                                            <button
                                                onClick={() => removeFromCart(item.id, item.size)}
                                                style={{
                                                    display: 'flex', alignItems: 'center', gap: '6px',
                                                    background: 'none', border: 'none', color: '#ef4444', fontSize: '13px',
                                                    fontWeight: 500, cursor: 'pointer', fontFamily: "'Inter', sans-serif",
                                                    transition: 'opacity 0.2s', padding: '4px 0',
                                                }}
                                                onMouseEnter={(e) => e.currentTarget.style.opacity = '0.7'}
                                                onMouseLeave={(e) => e.currentTarget.style.opacity = '1'}
                                            >
                                                <Trash2 size={14} />
                                                Remove
                                            </button>
                                        </div>
                                    </div>

                                    {/* Item Total */}
                                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                                        <p style={{
                                            fontSize: '18px', fontWeight: 800, color: '#1a1a1a', marginBottom: '4px',
                                        }}>
                                            ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                                        </p>
                                        {item.quantity > 1 && (
                                            <p style={{ fontSize: '12px', color: '#999' }}>
                                                ₹{item.price} × {item.quantity}
                                            </p>
                                        )}
                                    </div>
                                </motion.div>
                            ))}
                        </AnimatePresence>

                        {/* Continue Shopping Link */}
                        <Link href="/" style={{
                            display: 'inline-flex', alignItems: 'center', gap: '8px',
                            color: '#555', fontSize: '14px', fontWeight: 500, textDecoration: 'none',
                            marginTop: '8px', transition: 'color 0.2s',
                        }}
                            onMouseEnter={(e) => e.currentTarget.style.color = '#1a1a1a'}
                            onMouseLeave={(e) => e.currentTarget.style.color = '#555'}
                        >
                            <ArrowLeft size={16} />
                            Continue Shopping
                        </Link>
                    </div>

                    {/* Right — Order Summary */}
                    <div style={{
                        background: '#ffffff', borderRadius: '16px', padding: '28px',
                        border: '1px solid #f0f0f0', position: 'sticky', top: '100px',
                    }}>
                        <h2 style={{
                            fontFamily: "'Outfit', sans-serif", fontSize: '20px', fontWeight: 700,
                            color: '#1a1a1a', marginBottom: '20px',
                        }}>
                            Order Summary
                        </h2>

                        {/* Coupon Input */}
                        <div style={{
                            display: 'flex', gap: '0', marginBottom: '20px',
                            border: '1.5px solid #e0e0e0', borderRadius: '10px', overflow: 'hidden',
                        }}>
                            <div style={{
                                display: 'flex', alignItems: 'center', gap: '8px',
                                padding: '0 14px', background: '#fafafa', borderRight: '1px solid #e0e0e0',
                            }}>
                                <Tag size={16} color="#888" />
                            </div>
                            <input
                                type="text"
                                placeholder="Enter coupon code"
                                style={{
                                    flex: 1, border: 'none', outline: 'none', padding: '12px 14px',
                                    fontSize: '13px', fontFamily: "'Inter', sans-serif", color: '#1a1a1a',
                                    background: '#fff',
                                }}
                            />
                            <button style={{
                                padding: '0 18px', background: '#1a1a1a', color: '#fff', border: 'none',
                                fontSize: '13px', fontWeight: 600, cursor: 'pointer',
                                fontFamily: "'Inter', sans-serif", transition: 'background 0.2s',
                            }}
                                onMouseEnter={(e) => e.currentTarget.style.background = '#333'}
                                onMouseLeave={(e) => e.currentTarget.style.background = '#1a1a1a'}
                            >
                                Apply
                            </button>
                        </div>

                        {/* Price Breakdown */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '16px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}>
                                <span style={{ color: '#666' }}>Subtotal ({totalItems} items)</span>
                                <span style={{ fontWeight: 600, color: '#1a1a1a' }}>₹{totalPrice.toLocaleString('en-IN')}</span>
                            </div>
                            {savings > 0 && (
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}>
                                    <span style={{ color: '#2e7d32' }}>You Save</span>
                                    <span style={{ fontWeight: 600, color: '#2e7d32' }}>-₹{savings.toLocaleString('en-IN')}</span>
                                </div>
                            )}
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}>
                                <span style={{ color: '#666' }}>Shipping</span>
                                <span style={{ fontWeight: 600, color: shippingFree ? '#2e7d32' : '#1a1a1a' }}>
                                    {shippingFree ? 'FREE' : '₹49'}
                                </span>
                            </div>
                        </div>

                        {/* Divider */}
                        <div style={{ height: '1px', background: '#f0f0f0', marginBottom: '16px' }} />

                        {/* Total */}
                        <div style={{
                            display: 'flex', justifyContent: 'space-between', alignItems: 'baseline',
                            marginBottom: '24px',
                        }}>
                            <span style={{ fontSize: '16px', fontWeight: 700, color: '#1a1a1a' }}>Total</span>
                            <span style={{ fontSize: '24px', fontWeight: 800, color: '#1a1a1a' }}>
                                ₹{(totalPrice + (shippingFree ? 0 : 49)).toLocaleString('en-IN')}
                            </span>
                        </div>

                        {/* Checkout Button */}
                        <Link href="/checkout" style={{
                            display: 'block', textAlign: 'center', boxSizing: 'border-box', textDecoration: 'none',
                            width: '100%', padding: '16px', background: '#f5c518', color: '#1a1a1a',
                            border: 'none', borderRadius: '12px', fontSize: '15px', fontWeight: 700,
                            letterSpacing: '0.5px', cursor: 'pointer', transition: 'all 0.2s ease',
                            textTransform: 'uppercase', fontFamily: "'Inter', sans-serif", marginBottom: '12px',
                        }}
                            onMouseEnter={(e) => { e.currentTarget.style.background = '#e6b800'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
                            onMouseLeave={(e) => { e.currentTarget.style.background = '#f5c518'; e.currentTarget.style.transform = 'translateY(0)'; }}
                        >
                            Proceed to Checkout
                        </Link>

                        {/* Trust Icons */}
                        <div style={{
                            display: 'flex', justifyContent: 'center', gap: '24px', marginTop: '16px',
                            paddingTop: '16px', borderTop: '1px solid #f0f0f0',
                        }}>
                            {[
                                { icon: ShieldCheck, label: '100% Genuine' },
                                { icon: Truck, label: 'Free Shipping' },
                            ].map((item, i) => (
                                <div key={i} style={{
                                    display: 'flex', alignItems: 'center', gap: '6px',
                                }}>
                                    <item.icon size={16} color="#2e7d32" />
                                    <span style={{ fontSize: '11px', fontWeight: 600, color: '#888' }}>
                                        {item.label}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
