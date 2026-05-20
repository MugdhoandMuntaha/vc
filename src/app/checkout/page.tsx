'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
    ChevronRight,
    ShieldCheck,
    Truck,
    CreditCard,
    MapPin,
    User,
    Phone,
    Mail,
    ArrowLeft,
    Lock,
    CheckCircle2,
    Package,
    Tag,
    X,
    Banknote,
    Smartphone,
    Wallet,
    AlertCircle,
    Loader2,
} from 'lucide-react';
import { useCart } from '@/lib/CartContext';
import { useAuth } from '@/lib/AuthContext';
import {
    validateCoupon,
    calculateDiscount,
    createOrder,
    getUserAddresses,
    type PaymentMethod,
    type CouponResult,
    type CreatedOrder,
    type SavedAddress,
} from '@/lib/supabase/queries';

/* ===== Styles ===== */
const inputStyle: React.CSSProperties = {
    width: '100%', padding: '14px 16px', border: '1.5px solid #e0e0e0',
    borderRadius: '10px', fontSize: '14px', fontFamily: "'Inter', sans-serif",
    color: '#1a1a1a', background: '#fff', outline: 'none',
    transition: 'border-color 0.2s, box-shadow 0.2s', boxSizing: 'border-box',
};

const labelStyle: React.CSSProperties = {
    display: 'block', fontSize: '13px', fontWeight: 600,
    color: '#555', marginBottom: '6px', fontFamily: "'Inter', sans-serif",
};

const sectionCard: React.CSSProperties = {
    background: '#ffffff', borderRadius: '16px', padding: '28px',
    border: '1px solid #f0f0f0', marginBottom: '20px',
};

const focusHandler = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) => {
    e.currentTarget.style.borderColor = '#f5c518';
    e.currentTarget.style.boxShadow = '0 0 0 3px rgba(245,197,24,0.15)';
};
const blurHandler = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) => {
    e.currentTarget.style.borderColor = '#e0e0e0';
    e.currentTarget.style.boxShadow = 'none';
};

/* ===== Payment method options ===== */
const paymentOptions: { value: PaymentMethod; label: string; desc: string; icon: React.ElementType }[] = [
    { value: 'cod', label: 'Cash on Delivery', desc: 'Pay when your order arrives', icon: Banknote },
    { value: 'credit_card', label: 'Credit / Debit Card', desc: 'Visa, Mastercard, Amex', icon: CreditCard },
    { value: 'upi', label: 'UPI', desc: 'Google Pay, PhonePe, Paytm', icon: Smartphone },
    { value: 'net_banking', label: 'Net Banking', desc: 'All major banks supported', icon: CreditCard },
    { value: 'wallet', label: 'Mobile Wallet', desc: 'bKash, Nagad, Rocket', icon: Wallet },
];

export default function CheckoutPage() {
    const { items, totalItems, totalPrice, clearCart } = useCart();
    const { user, profile, loading: authLoading } = useAuth();
    const router = useRouter();

    const [step, setStep] = useState<'form' | 'success'>('form');
    const [placedOrder, setPlacedOrder] = useState<CreatedOrder | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState<string | null>(null);

    const freeShippingThreshold = 499;

    /* Saved addresses */
    const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
    const [addressChoice, setAddressChoice] = useState<string>('new'); // 'new' or address id
    const [addressesLoading, setAddressesLoading] = useState(true);

    /* Coupon state */
    const [couponCode, setCouponCode] = useState('');
    const [appliedCoupon, setAppliedCoupon] = useState<CouponResult | null>(null);
    const [couponError, setCouponError] = useState<string | null>(null);
    const [couponLoading, setCouponLoading] = useState(false);

    /* Computed pricing */
    const discountAmount = appliedCoupon ? calculateDiscount(appliedCoupon, totalPrice) : 0;
    const isFreeShippingCoupon = appliedCoupon?.discountType === 'free_shipping';
    const shippingFree = totalPrice >= freeShippingThreshold || isFreeShippingCoupon;
    const shippingCost = shippingFree ? 0 : 49;
    const grandTotal = totalPrice - discountAmount + shippingCost;

    /* Form state */
    const [form, setForm] = useState({
        fullName: '',
        email: '',
        phone: '',
        addressLine1: '',
        addressLine2: '',
        city: '',
        state: '',
        postalCode: '',
        country: 'India',
        landmark: '',
        paymentMethod: 'cod' as PaymentMethod,
        notes: '',
    });

    // Load saved addresses + pre-fill profile info
    useEffect(() => {
        if (profile || user) {
            setForm((prev) => ({
                ...prev,
                fullName: prev.fullName || profile?.full_name || '',
                email: prev.email || user?.email || '',
                phone: prev.phone || profile?.phone || '',
            }));
        }
        if (user?.id) {
            setAddressesLoading(true);
            getUserAddresses(user.id).then((addrs) => {
                setSavedAddresses(addrs);
                // Auto-select default address if one exists
                const defaultAddr = addrs.find(a => a.is_default);
                if (defaultAddr) {
                    setAddressChoice(defaultAddr.id);
                    applyAddress(defaultAddr);
                } else if (addrs.length > 0) {
                    setAddressChoice(addrs[0].id);
                    applyAddress(addrs[0]);
                }
                setAddressesLoading(false);
            });
        } else {
            setAddressesLoading(false);
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [profile, user]);

    /* Fill form fields from a saved address */
    const applyAddress = (addr: SavedAddress) => {
        setForm((prev) => ({
            ...prev,
            fullName: addr.full_name || prev.fullName,
            phone: addr.phone || prev.phone,
            addressLine1: addr.address_line_1,
            addressLine2: addr.address_line_2 || '',
            city: addr.city,
            state: addr.state,
            postalCode: addr.postal_code,
            country: addr.country,
            landmark: addr.landmark || '',
        }));
    };

    const handleSelectAddress = (id: string) => {
        setAddressChoice(id);
        if (id !== 'new') {
            const addr = savedAddresses.find(a => a.id === id);
            if (addr) applyAddress(addr);
        } else {
            // Clear address fields for new entry
            setForm((prev) => ({
                ...prev,
                addressLine1: '', addressLine2: '', city: '', state: '',
                postalCode: '', country: 'India', landmark: '',
            }));
        }
    };

    const handleChange = (field: string, value: string) => {
        setForm((prev) => ({ ...prev, [field]: value }));
    };

    /* ===== Coupon handlers ===== */
    const handleApplyCoupon = async () => {
        if (!couponCode.trim()) return;
        setCouponLoading(true);
        setCouponError(null);

        const { coupon, error } = await validateCoupon(couponCode.trim(), totalPrice);
        if (error) {
            setCouponError(error);
            setAppliedCoupon(null);
        } else {
            setAppliedCoupon(coupon);
            setCouponError(null);
        }
        setCouponLoading(false);
    };

    const handleRemoveCoupon = () => {
        setAppliedCoupon(null);
        setCouponCode('');
        setCouponError(null);
    };

    /* ===== Place Order ===== */
    const handlePlaceOrder = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitError(null);

        if (!user) {
            router.push('/auth');
            return;
        }

        setSubmitting(true);

        const { order, error } = await createOrder({
            userId: user.id,
            items: items.map((item) => ({
                productId: item.id,
                sizeId: item.sizeId,
                productName: item.name,
                productImage: item.image,
                sizeLabel: item.size,
                unitPrice: item.price,
                originalPrice: item.originalPrice,
                quantity: item.quantity,
            })),
            shippingAddress: {
                fullName: form.fullName,
                phone: form.phone,
                addressLine1: form.addressLine1,
                addressLine2: form.addressLine2 || undefined,
                city: form.city,
                state: form.state,
                postalCode: form.postalCode,
                country: form.country,
                landmark: form.landmark || undefined,
            },
            paymentMethod: form.paymentMethod,
            couponId: appliedCoupon?.id,
            couponCode: appliedCoupon?.code,
            subtotal: totalPrice,
            discountAmount,
            shippingFee: shippingCost,
            totalAmount: grandTotal,
            notes: form.notes || undefined,
        });

        setSubmitting(false);

        if (error) {
            setSubmitError(error);
        } else {
            setPlacedOrder(order);
            setStep('success');
            clearCart();
        }
    };

    /* ===== Empty Cart ===== */
    if (items.length === 0 && step !== 'success') {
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
                        <Package size={40} color="#ccc" />
                    </div>
                    <h1 style={{
                        fontFamily: "'Outfit', sans-serif", fontSize: '28px', fontWeight: 700,
                        color: '#1a1a1a', marginBottom: '8px',
                    }}>
                        Nothing to checkout
                    </h1>
                    <p style={{ fontSize: '15px', color: '#888', marginBottom: '28px', maxWidth: '400px' }}>
                        Your cart is empty. Add some products before proceeding to checkout.
                    </p>
                    <Link href="/shop" style={{
                        display: 'inline-flex', alignItems: 'center', gap: '8px',
                        padding: '14px 36px', background: '#f5c518', color: '#1a1a1a', borderRadius: '12px',
                        fontWeight: 700, fontSize: '14px', textDecoration: 'none', textTransform: 'uppercase',
                        letterSpacing: '0.5px', transition: 'all 0.2s',
                    }}
                        onMouseEnter={(e) => { e.currentTarget.style.background = '#e6b800'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.background = '#f5c518'; e.currentTarget.style.transform = 'translateY(0)'; }}
                    >
                        <ArrowLeft size={16} />
                        Browse Products
                    </Link>
                </motion.div>
            </div>
        );
    }

    /* ===== Order Success ===== */
    if (step === 'success') {
        return (
            <div style={{
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                minHeight: '75vh', background: '#f8f8f5', fontFamily: "'Inter', sans-serif",
                padding: '48px 24px',
            }}>
                <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.5, type: 'spring' }}
                    style={{
                        background: '#ffffff', padding: '48px', borderRadius: '24px',
                        textAlign: 'center', maxWidth: '520px', width: '100%',
                        boxShadow: '0 10px 40px rgba(0,0,0,0.05)', border: '1px solid #f0f0f0',
                    }}
                >
                    <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
                        style={{
                            width: '80px', height: '80px', borderRadius: '50%',
                            background: '#e8f5e9', display: 'flex', alignItems: 'center', justifyContent: 'center',
                            margin: '0 auto 24px',
                        }}
                    >
                        <CheckCircle2 size={40} color="#2e7d32" />
                    </motion.div>

                    <h1 style={{
                        fontFamily: "'Outfit', sans-serif", fontSize: '28px', fontWeight: 700,
                        color: '#1a1a1a', marginBottom: '8px',
                    }}>
                        Order Placed Successfully!
                    </h1>
                    <p style={{ fontSize: '15px', color: '#888', marginBottom: '8px' }}>
                        Thank you for your order, {form.fullName || 'valued customer'}!
                    </p>
                    <p style={{
                        fontSize: '13px', color: '#aaa', marginBottom: '28px',
                        maxWidth: '380px', margin: '0 auto 28px',
                    }}>
                        We&apos;ll send a confirmation email to <strong style={{ color: '#555' }}>{form.email}</strong> with your order details and tracking information.
                    </p>

                    <div style={{
                        background: '#f8f8f5', borderRadius: '12px', padding: '20px 24px',
                        marginBottom: '28px', display: 'flex', justifyContent: 'space-around',
                        flexWrap: 'wrap', gap: '16px',
                    }}>
                        {placedOrder?.orderNumber && (
                            <>
                                <div style={{ textAlign: 'center' }}>
                                    <p style={{ fontSize: '12px', color: '#999', marginBottom: '4px' }}>Order Number</p>
                                    <p style={{ fontSize: '18px', fontWeight: 800, color: '#2e7d32', letterSpacing: '1px' }}>
                                        {placedOrder.orderNumber}
                                    </p>
                                </div>
                                <div style={{ width: '1px', background: '#e0e0e0' }} />
                            </>
                        )}
                        <div style={{ textAlign: 'center' }}>
                            <p style={{ fontSize: '12px', color: '#999', marginBottom: '4px' }}>Order Total</p>
                            <p style={{ fontSize: '20px', fontWeight: 800, color: '#1a1a1a' }}>
                                ₹{(placedOrder?.totalAmount || grandTotal).toLocaleString('en-IN')}
                            </p>
                        </div>
                        <div style={{ width: '1px', background: '#e0e0e0' }} />
                        <div style={{ textAlign: 'center' }}>
                            <p style={{ fontSize: '12px', color: '#999', marginBottom: '4px' }}>Payment</p>
                            <p style={{ fontSize: '14px', fontWeight: 700, color: '#1a1a1a' }}>
                                {paymentOptions.find(p => p.value === form.paymentMethod)?.label || 'Cash on Delivery'}
                            </p>
                        </div>
                    </div>

                    <Link href="/shop" style={{
                        display: 'inline-flex', alignItems: 'center', gap: '8px',
                        padding: '14px 28px', background: '#f5c518', color: '#1a1a1a', borderRadius: '12px',
                        fontWeight: 700, fontSize: '14px', textDecoration: 'none', textTransform: 'uppercase',
                        letterSpacing: '0.5px', transition: 'all 0.2s',
                    }}
                        onMouseEnter={(e) => { e.currentTarget.style.background = '#e6b800'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.background = '#f5c518'; e.currentTarget.style.transform = 'translateY(0)'; }}
                    >
                        Continue Shopping
                    </Link>
                </motion.div>
            </div>
        );
    }

    /* ===== Login Guard ===== */
    if (!authLoading && !user) {
        return (
            <div style={{
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                minHeight: '65vh', background: '#f8f8f5', fontFamily: "'Inter', sans-serif",
                padding: '48px 24px',
            }}>
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                    style={{
                        background: '#ffffff', padding: '48px', borderRadius: '24px',
                        textAlign: 'center', maxWidth: '460px', width: '100%',
                        boxShadow: '0 10px 40px rgba(0,0,0,0.05)', border: '1px solid #f0f0f0',
                    }}
                >
                    <div style={{
                        width: '80px', height: '80px', borderRadius: '50%',
                        background: '#fff8e1', display: 'flex', alignItems: 'center', justifyContent: 'center',
                        margin: '0 auto 24px',
                    }}>
                        <Lock size={36} color="#f5c518" />
                    </div>
                    <h1 style={{
                        fontFamily: "'Outfit', sans-serif", fontSize: '24px', fontWeight: 700,
                        color: '#1a1a1a', marginBottom: '8px',
                    }}>
                        Sign in to continue
                    </h1>
                    <p style={{ fontSize: '14px', color: '#888', marginBottom: '28px' }}>
                        Please log in or create an account to place your order.
                    </p>
                    <Link href="/auth" style={{
                        display: 'inline-flex', alignItems: 'center', gap: '8px',
                        padding: '14px 36px', background: '#f5c518', color: '#1a1a1a', borderRadius: '12px',
                        fontWeight: 700, fontSize: '14px', textDecoration: 'none', textTransform: 'uppercase',
                        letterSpacing: '0.5px', transition: 'all 0.2s',
                    }}
                        onMouseEnter={(e) => { e.currentTarget.style.background = '#e6b800'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.background = '#f5c518'; e.currentTarget.style.transform = 'translateY(0)'; }}
                    >
                        Sign In / Sign Up
                    </Link>
                    <div style={{ marginTop: '16px' }}>
                        <Link href="/cart" style={{
                            fontSize: '13px', color: '#888', textDecoration: 'none', transition: 'color 0.2s',
                        }}
                            onMouseEnter={(e) => e.currentTarget.style.color = '#1a1a1a'}
                            onMouseLeave={(e) => e.currentTarget.style.color = '#888'}
                        >
                            ← Back to Cart
                        </Link>
                    </div>
                </motion.div>
            </div>
        );
    }

    /* ===== Checkout Form ===== */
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
                <Link href="/cart" style={{ color: '#999', textDecoration: 'none', transition: 'color 0.2s' }}
                    onMouseEnter={(e) => e.currentTarget.style.color = '#1a1a1a'}
                    onMouseLeave={(e) => e.currentTarget.style.color = '#999'}>
                    Cart
                </Link>
                <ChevronRight size={14} style={{ color: '#ccc' }} />
                <span style={{ color: '#1a1a1a', fontWeight: 500 }}>Checkout</span>
            </nav>

            <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '0 48px 72px' }}>
                <div style={{ marginBottom: '28px' }}>
                    <h1 style={{
                        fontFamily: "'Outfit', sans-serif", fontSize: '28px', fontWeight: 700,
                        color: '#1a1a1a',
                    }}>
                        Checkout
                    </h1>
                </div>

                <form onSubmit={handlePlaceOrder}>
                    <div style={{
                        display: 'grid', gridTemplateColumns: '1fr 400px', gap: '32px', alignItems: 'start',
                    }}>
                        {/* Left — Forms */}
                        <div>
                            {/* Contact Information */}
                            <motion.div
                                initial={{ opacity: 0, y: 15 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.4 }}
                                style={sectionCard}
                            >
                                <div style={{
                                    display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px',
                                }}>
                                    <div style={{
                                        width: '36px', height: '36px', borderRadius: '10px',
                                        background: '#fff8e1', display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    }}>
                                        <User size={18} color="#f5c518" />
                                    </div>
                                    <h2 style={{
                                        fontFamily: "'Outfit', sans-serif", fontSize: '18px', fontWeight: 700,
                                        color: '#1a1a1a',
                                    }}>
                                        Contact Information
                                    </h2>
                                </div>

                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                                    <div>
                                        <label style={labelStyle}>
                                            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                <User size={12} /> Full Name *
                                            </span>
                                        </label>
                                        <input type="text" required value={form.fullName}
                                            onChange={(e) => handleChange('fullName', e.target.value)}
                                            placeholder="John Doe" style={inputStyle}
                                            onFocus={focusHandler} onBlur={blurHandler} />
                                    </div>
                                    <div>
                                        <label style={labelStyle}>
                                            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                <Mail size={12} /> Email Address *
                                            </span>
                                        </label>
                                        <input type="email" required value={form.email}
                                            onChange={(e) => handleChange('email', e.target.value)}
                                            placeholder="john@example.com" style={inputStyle}
                                            onFocus={focusHandler} onBlur={blurHandler} />
                                    </div>
                                    <div style={{ gridColumn: '1 / -1' }}>
                                        <label style={labelStyle}>
                                            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                <Phone size={12} /> Phone Number *
                                            </span>
                                        </label>
                                        <input type="tel" required value={form.phone}
                                            onChange={(e) => handleChange('phone', e.target.value)}
                                            placeholder="+880 1XXX-XXXXXX" style={inputStyle}
                                            onFocus={focusHandler} onBlur={blurHandler} />
                                    </div>
                                </div>
                            </motion.div>

                            {/* Shipping Address */}
                            <motion.div
                                initial={{ opacity: 0, y: 15 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.4, delay: 0.1 }}
                                style={sectionCard}
                            >
                                <div style={{
                                    display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px',
                                }}>
                                    <div style={{
                                        width: '36px', height: '36px', borderRadius: '10px',
                                        background: '#e8f5e9', display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    }}>
                                        <MapPin size={18} color="#2e7d32" />
                                    </div>
                                    <h2 style={{
                                        fontFamily: "'Outfit', sans-serif", fontSize: '18px', fontWeight: 700,
                                        color: '#1a1a1a',
                                    }}>
                                        Delivery Address
                                    </h2>
                                </div>

                                {/* Saved Addresses as radio buttons */}
                                {addressesLoading ? (
                                    <div style={{ padding: '20px', textAlign: 'center', color: '#888', fontSize: '14px' }}>
                                        <Loader2 size={20} style={{ animation: 'spin 1s linear infinite', marginBottom: '8px' }} />
                                        <p>Loading saved addresses...</p>
                                    </div>
                                ) : (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: addressChoice === 'new' ? '20px' : '0' }}>
                                        {savedAddresses.map((addr) => (
                                            <label
                                                key={addr.id}
                                                onClick={() => handleSelectAddress(addr.id)}
                                                style={{
                                                    display: 'flex', gap: '14px', padding: '16px',
                                                    borderRadius: '12px', cursor: 'pointer',
                                                    border: addressChoice === addr.id ? '2px solid #2e7d32' : '1.5px solid #e0e0e0',
                                                    background: addressChoice === addr.id ? '#f1f8e9' : '#fff',
                                                    transition: 'all 0.2s',
                                                }}
                                            >
                                                <input type="radio" name="address" value={addr.id}
                                                    checked={addressChoice === addr.id}
                                                    onChange={() => handleSelectAddress(addr.id)}
                                                    style={{ accentColor: '#2e7d32', width: '18px', height: '18px', marginTop: '2px', flexShrink: 0 }} />
                                                <div style={{ flex: 1 }}>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                                                        <p style={{ fontSize: '14px', fontWeight: 700, color: '#1a1a1a', margin: 0 }}>
                                                            {addr.full_name}
                                                        </p>
                                                        <span style={{
                                                            fontSize: '11px', fontWeight: 600, color: '#888',
                                                            background: '#f0f0f0', padding: '2px 8px', borderRadius: '6px',
                                                            textTransform: 'uppercase',
                                                        }}>
                                                            {addr.label}
                                                        </span>
                                                        {addr.is_default && (
                                                            <span style={{
                                                                fontSize: '10px', fontWeight: 700, color: '#2e7d32',
                                                                background: '#e8f5e9', padding: '2px 8px', borderRadius: '6px',
                                                                textTransform: 'uppercase',
                                                            }}>
                                                                Default
                                                            </span>
                                                        )}
                                                    </div>
                                                    <p style={{ fontSize: '13px', color: '#666', margin: '0 0 2px', lineHeight: 1.5 }}>
                                                        {addr.address_line_1}
                                                        {addr.address_line_2 ? `, ${addr.address_line_2}` : ''}
                                                        {addr.landmark ? ` (${addr.landmark})` : ''}
                                                    </p>
                                                    <p style={{ fontSize: '12px', color: '#888', margin: 0 }}>
                                                        {addr.city}, {addr.state} {addr.postal_code} · {addr.country}
                                                    </p>
                                                    <p style={{ fontSize: '12px', color: '#888', margin: '2px 0 0' }}>
                                                        📞 {addr.phone}
                                                    </p>
                                                </div>
                                            </label>
                                        ))}

                                        {/* Add New Address radio */}
                                        <label
                                            onClick={() => handleSelectAddress('new')}
                                            style={{
                                                display: 'flex', alignItems: 'center', gap: '14px', padding: '14px 16px',
                                                borderRadius: '12px', cursor: 'pointer',
                                                border: addressChoice === 'new' ? '2px solid #f5c518' : '1.5px solid #e0e0e0',
                                                background: addressChoice === 'new' ? '#fffdf0' : '#fff',
                                                transition: 'all 0.2s',
                                            }}
                                        >
                                            <input type="radio" name="address" value="new"
                                                checked={addressChoice === 'new'}
                                                onChange={() => handleSelectAddress('new')}
                                                style={{ accentColor: '#f5c518', width: '18px', height: '18px' }} />
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                <MapPin size={16} color={addressChoice === 'new' ? '#f5c518' : '#888'} />
                                                <span style={{ fontSize: '14px', fontWeight: 600, color: '#1a1a1a' }}>
                                                    {savedAddresses.length > 0 ? 'Use a different address' : 'Enter delivery address'}
                                                </span>
                                            </div>
                                        </label>
                                    </div>
                                )}

                                {/* New Address form — only visible when 'new' is selected */}
                                {addressChoice === 'new' && (
                                    <motion.div
                                        initial={{ opacity: 0, height: 0 }}
                                        animate={{ opacity: 1, height: 'auto' }}
                                        transition={{ duration: 0.3 }}
                                        style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}
                                    >
                                        <div>
                                            <label style={labelStyle}>Address Line 1 *</label>
                                            <input type="text" required value={form.addressLine1}
                                                onChange={(e) => handleChange('addressLine1', e.target.value)}
                                                placeholder="House #, Road #, Area" style={inputStyle}
                                                onFocus={focusHandler} onBlur={blurHandler} />
                                        </div>
                                        <div>
                                            <label style={labelStyle}>Address Line 2</label>
                                            <input type="text" value={form.addressLine2}
                                                onChange={(e) => handleChange('addressLine2', e.target.value)}
                                                placeholder="Apartment, suite, unit, etc. (optional)" style={inputStyle}
                                                onFocus={focusHandler} onBlur={blurHandler} />
                                        </div>
                                        <div>
                                            <label style={labelStyle}>Landmark</label>
                                            <input type="text" value={form.landmark}
                                                onChange={(e) => handleChange('landmark', e.target.value)}
                                                placeholder="Near mosque, school, etc. (optional)" style={inputStyle}
                                                onFocus={focusHandler} onBlur={blurHandler} />
                                        </div>
                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                                            <div>
                                                <label style={labelStyle}>City *</label>
                                                <input type="text" required value={form.city}
                                                    onChange={(e) => handleChange('city', e.target.value)}
                                                    placeholder="Dhaka" style={inputStyle}
                                                    onFocus={focusHandler} onBlur={blurHandler} />
                                            </div>
                                            <div>
                                                <label style={labelStyle}>State / Division</label>
                                                <input type="text" value={form.state}
                                                    onChange={(e) => handleChange('state', e.target.value)}
                                                    placeholder="Dhaka Division" style={inputStyle}
                                                    onFocus={focusHandler} onBlur={blurHandler} />
                                            </div>
                                        </div>
                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                                            <div>
                                                <label style={labelStyle}>Postal Code *</label>
                                                <input type="text" required value={form.postalCode}
                                                    onChange={(e) => handleChange('postalCode', e.target.value)}
                                                    placeholder="1200" style={inputStyle}
                                                    onFocus={focusHandler} onBlur={blurHandler} />
                                            </div>
                                            <div>
                                                <label style={labelStyle}>Country *</label>
                                                <input type="text" required value={form.country}
                                                    onChange={(e) => handleChange('country', e.target.value)}
                                                    placeholder="India" style={inputStyle}
                                                    onFocus={focusHandler} onBlur={blurHandler} />
                                            </div>
                                        </div>
                                    </motion.div>
                                )}
                            </motion.div>

                            {/* Payment Method */}
                            <motion.div
                                initial={{ opacity: 0, y: 15 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.4, delay: 0.2 }}
                                style={sectionCard}
                            >
                                <div style={{
                                    display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px',
                                }}>
                                    <div style={{
                                        width: '36px', height: '36px', borderRadius: '10px',
                                        background: '#e3f2fd', display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    }}>
                                        <CreditCard size={18} color="#1565c0" />
                                    </div>
                                    <h2 style={{
                                        fontFamily: "'Outfit', sans-serif", fontSize: '18px', fontWeight: 700,
                                        color: '#1a1a1a',
                                    }}>
                                        Payment Method
                                    </h2>
                                </div>

                                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                    {paymentOptions.map((opt) => (
                                        <label
                                            key={opt.value}
                                            style={{
                                                display: 'flex', alignItems: 'center', gap: '14px',
                                                padding: '14px 16px', borderRadius: '12px', cursor: 'pointer',
                                                border: form.paymentMethod === opt.value ? '2px solid #f5c518' : '1.5px solid #e0e0e0',
                                                background: form.paymentMethod === opt.value ? '#fffdf0' : '#fff',
                                                transition: 'all 0.2s',
                                            }}
                                        >
                                            <input type="radio" name="payment" value={opt.value}
                                                checked={form.paymentMethod === opt.value}
                                                onChange={() => handleChange('paymentMethod', opt.value)}
                                                style={{ accentColor: '#f5c518', width: '18px', height: '18px' }} />
                                            <div style={{ flex: 1 }}>
                                                <p style={{ fontSize: '14px', fontWeight: 600, color: '#1a1a1a', margin: 0 }}>
                                                    {opt.label}
                                                </p>
                                                <p style={{ fontSize: '12px', color: '#888', margin: '2px 0 0' }}>
                                                    {opt.desc}
                                                </p>
                                            </div>
                                            <opt.icon size={20} color={form.paymentMethod === opt.value ? '#f5c518' : '#ccc'} />
                                        </label>
                                    ))}
                                </div>
                            </motion.div>

                            {/* Order Notes */}
                            <motion.div
                                initial={{ opacity: 0, y: 15 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.4, delay: 0.3 }}
                                style={sectionCard}
                            >
                                <label style={labelStyle}>Order Notes (optional)</label>
                                <input type="text" value={form.notes}
                                    onChange={(e) => handleChange('notes', e.target.value)}
                                    placeholder="Any special instructions for your order..."
                                    style={inputStyle}
                                    onFocus={focusHandler} onBlur={blurHandler} />
                            </motion.div>

                            {/* Back to Cart */}
                            <Link href="/cart" style={{
                                display: 'inline-flex', alignItems: 'center', gap: '8px',
                                color: '#555', fontSize: '14px', fontWeight: 500, textDecoration: 'none',
                                marginTop: '4px', transition: 'color 0.2s',
                            }}
                                onMouseEnter={(e) => e.currentTarget.style.color = '#1a1a1a'}
                                onMouseLeave={(e) => e.currentTarget.style.color = '#555'}
                            >
                                <ArrowLeft size={16} />
                                Back to Cart
                            </Link>
                        </div>

                        {/* Right — Order Summary */}
                        <motion.div
                            initial={{ opacity: 0, y: 15 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.4, delay: 0.15 }}
                            style={{
                                background: '#ffffff', borderRadius: '16px', padding: '28px',
                                border: '1px solid #f0f0f0', position: 'sticky', top: '100px',
                            }}
                        >
                            <h2 style={{
                                fontFamily: "'Outfit', sans-serif", fontSize: '20px', fontWeight: 700,
                                color: '#1a1a1a', marginBottom: '20px',
                            }}>
                                Order Summary
                            </h2>

                            {/* Cart Items */}
                            <div style={{
                                display: 'flex', flexDirection: 'column', gap: '14px',
                                maxHeight: '260px', overflowY: 'auto', marginBottom: '20px',
                                paddingRight: '4px',
                            }}>
                                {items.map((item) => (
                                    <div key={`${item.id}-${item.size || ''}`}
                                        style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                                        <div style={{
                                            position: 'relative', width: '56px', height: '56px',
                                            borderRadius: '10px', overflow: 'hidden', flexShrink: 0, background: '#f8f6f3',
                                        }}>
                                            <Image src={item.image} alt={item.name} fill sizes="56px"
                                                style={{ objectFit: 'cover' }} />
                                            <div style={{
                                                position: 'absolute', top: '-4px', right: '-4px',
                                                width: '20px', height: '20px', borderRadius: '50%',
                                                background: '#1a1a1a', color: '#fff', fontSize: '10px',
                                                fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center',
                                            }}>
                                                {item.quantity}
                                            </div>
                                        </div>
                                        <div style={{ flex: 1, minWidth: 0 }}>
                                            <p style={{
                                                fontSize: '13px', fontWeight: 600, color: '#1a1a1a',
                                                lineHeight: 1.3, margin: 0,
                                                display: '-webkit-box', WebkitLineClamp: 1,
                                                WebkitBoxOrient: 'vertical', overflow: 'hidden',
                                            }}>
                                                {item.name}
                                            </p>
                                            {item.size && (
                                                <p style={{ fontSize: '11px', color: '#999', margin: '2px 0 0' }}>
                                                    Size: {item.size}
                                                </p>
                                            )}
                                        </div>
                                        <p style={{ fontSize: '14px', fontWeight: 700, color: '#1a1a1a', flexShrink: 0 }}>
                                            ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                                        </p>
                                    </div>
                                ))}
                            </div>

                            {/* Divider */}
                            <div style={{ height: '1px', background: '#f0f0f0', marginBottom: '16px' }} />

                            {/* Coupon Input */}
                            {!appliedCoupon ? (
                                <div style={{ marginBottom: '16px' }}>
                                    <div style={{
                                        display: 'flex', gap: '0',
                                        border: '1.5px solid #e0e0e0', borderRadius: '10px', overflow: 'hidden',
                                    }}>
                                        <div style={{
                                            display: 'flex', alignItems: 'center', gap: '8px',
                                            padding: '0 14px', background: '#fafafa', borderRight: '1px solid #e0e0e0',
                                        }}>
                                            <Tag size={16} color="#888" />
                                        </div>
                                        <input type="text" placeholder="Enter coupon code"
                                            value={couponCode}
                                            onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                                            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleApplyCoupon(); } }}
                                            style={{
                                                flex: 1, border: 'none', outline: 'none', padding: '12px 14px',
                                                fontSize: '13px', fontFamily: "'Inter', sans-serif", color: '#1a1a1a',
                                                background: '#fff',
                                            }} />
                                        <button type="button" onClick={handleApplyCoupon}
                                            disabled={couponLoading}
                                            style={{
                                                padding: '0 18px', background: '#1a1a1a', color: '#fff', border: 'none',
                                                fontSize: '13px', fontWeight: 600, cursor: 'pointer',
                                                fontFamily: "'Inter', sans-serif", transition: 'background 0.2s',
                                                opacity: couponLoading ? 0.6 : 1,
                                            }}
                                            onMouseEnter={(e) => e.currentTarget.style.background = '#333'}
                                            onMouseLeave={(e) => e.currentTarget.style.background = '#1a1a1a'}
                                        >
                                            {couponLoading ? '...' : 'Apply'}
                                        </button>
                                    </div>
                                    {couponError && (
                                        <p style={{
                                            fontSize: '12px', color: '#ef4444', margin: '6px 0 0',
                                            display: 'flex', alignItems: 'center', gap: '4px',
                                        }}>
                                            <AlertCircle size={12} /> {couponError}
                                        </p>
                                    )}
                                </div>
                            ) : (
                                <div style={{
                                    display: 'flex', alignItems: 'center', gap: '10px',
                                    background: '#e8f5e9', borderRadius: '10px', padding: '10px 14px',
                                    marginBottom: '16px', border: '1px solid #a5d6a7',
                                }}>
                                    <Tag size={16} color="#2e7d32" />
                                    <div style={{ flex: 1 }}>
                                        <p style={{ fontSize: '13px', fontWeight: 700, color: '#2e7d32', margin: 0 }}>
                                            {appliedCoupon.code}
                                        </p>
                                        <p style={{ fontSize: '11px', color: '#4caf50', margin: '2px 0 0' }}>
                                            {appliedCoupon.discountType === 'percentage'
                                                ? `${appliedCoupon.discountValue}% off`
                                                : appliedCoupon.discountType === 'fixed_amount'
                                                    ? `₹${appliedCoupon.discountValue} off`
                                                    : 'Free shipping'}
                                        </p>
                                    </div>
                                    <button type="button" onClick={handleRemoveCoupon}
                                        style={{
                                            width: '24px', height: '24px', borderRadius: '50%',
                                            background: 'rgba(0,0,0,0.08)', border: 'none',
                                            cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                                        }}>
                                        <X size={14} color="#555" />
                                    </button>
                                </div>
                            )}

                            {/* Price Breakdown */}
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '16px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}>
                                    <span style={{ color: '#666' }}>Subtotal ({totalItems} items)</span>
                                    <span style={{ fontWeight: 600, color: '#1a1a1a' }}>₹{totalPrice.toLocaleString('en-IN')}</span>
                                </div>
                                {discountAmount > 0 && (
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}>
                                        <span style={{ color: '#2e7d32' }}>Coupon Discount</span>
                                        <span style={{ fontWeight: 600, color: '#2e7d32' }}>-₹{Math.round(discountAmount).toLocaleString('en-IN')}</span>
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
                                    ₹{Math.round(grandTotal).toLocaleString('en-IN')}
                                </span>
                            </div>

                            {/* Submit Error */}
                            {submitError && (
                                <div style={{
                                    background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: '10px',
                                    padding: '12px 16px', marginBottom: '16px', display: 'flex',
                                    alignItems: 'center', gap: '8px',
                                }}>
                                    <AlertCircle size={16} color="#ef4444" />
                                    <p style={{ fontSize: '13px', color: '#dc2626', margin: 0 }}>{submitError}</p>
                                </div>
                            )}

                            {/* Place Order Button */}
                            <button type="submit" disabled={submitting}
                                style={{
                                    width: '100%', padding: '16px', background: submitting ? '#e0e0e0' : '#f5c518',
                                    color: '#1a1a1a', border: 'none', borderRadius: '12px', fontSize: '15px',
                                    fontWeight: 700, letterSpacing: '0.5px',
                                    cursor: submitting ? 'not-allowed' : 'pointer',
                                    transition: 'all 0.2s ease', textTransform: 'uppercase',
                                    fontFamily: "'Inter', sans-serif", marginBottom: '12px',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                                    opacity: submitting ? 0.7 : 1,
                                }}
                                onMouseEnter={(e) => { if (!submitting) { e.currentTarget.style.background = '#e6b800'; e.currentTarget.style.transform = 'translateY(-1px)'; } }}
                                onMouseLeave={(e) => { if (!submitting) { e.currentTarget.style.background = '#f5c518'; e.currentTarget.style.transform = 'translateY(0)'; } }}
                            >
                                {submitting ? (
                                    <><Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> Placing Order...</>
                                ) : (
                                    <><Lock size={16} /> Place Order</>
                                )}
                            </button>
                            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>

                            {/* Trust Icons */}
                            <div style={{
                                display: 'flex', justifyContent: 'center', gap: '24px', marginTop: '16px',
                                paddingTop: '16px', borderTop: '1px solid #f0f0f0',
                            }}>
                                {[
                                    { icon: ShieldCheck, label: '100% Genuine' },
                                    { icon: Lock, label: 'Secure Checkout' },
                                    { icon: Truck, label: 'Fast Delivery' },
                                ].map((item, i) => (
                                    <div key={i} style={{
                                        display: 'flex', alignItems: 'center', gap: '6px',
                                    }}>
                                        <item.icon size={14} color="#2e7d32" />
                                        <span style={{ fontSize: '11px', fontWeight: 600, color: '#888' }}>
                                            {item.label}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </motion.div>
                    </div>
                </form>
            </div>
        </div>
    );
}
