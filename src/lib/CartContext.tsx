'use client';

import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';

/* ===== Types ===== */
export interface CartItem {
    id: string;
    slug: string;
    name: string;
    image: string;
    price: number;
    originalPrice?: number;
    sizeId?: string;
    size?: string;
    quantity: number;
}

interface CartContextType {
    items: CartItem[];
    addToCart: (item: Omit<CartItem, 'quantity'>, quantity?: number) => void;
    removeFromCart: (id: string, size?: string) => void;
    updateQuantity: (id: string, quantity: number, size?: string) => void;
    clearCart: () => void;
    totalItems: number;
    totalPrice: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

/* ===== Provider ===== */
export function CartProvider({ children }: { children: React.ReactNode }) {
    const [items, setItems] = useState<CartItem[]>([]);
    const [isHydrated, setIsHydrated] = useState(false);

    // Load from localStorage on mount
    useEffect(() => {
        try {
            const stored = localStorage.getItem('valleycentia-cart');
            if (stored) {
                setItems(JSON.parse(stored));
            }
        } catch {
            // ignore parse errors
        }
        setIsHydrated(true);
    }, []);

    // Persist to localStorage on change
    useEffect(() => {
        if (isHydrated) {
            localStorage.setItem('valleycentia-cart', JSON.stringify(items));
        }
    }, [items, isHydrated]);

    const addToCart = useCallback((item: Omit<CartItem, 'quantity'>, quantity = 1) => {
        setItems((prev) => {
            const key = item.size ? `${item.id}-${item.size}` : item.id;
            const existing = prev.find(
                (i) => (i.size ? `${i.id}-${i.size}` : i.id) === key
            );
            if (existing) {
                return prev.map((i) =>
                    (i.size ? `${i.id}-${i.size}` : i.id) === key
                        ? { ...i, quantity: Math.min(i.quantity + quantity, 10) }
                        : i
                );
            }
            return [...prev, { ...item, quantity }];
        });
    }, []);

    const removeFromCart = useCallback((id: string, size?: string) => {
        setItems((prev) => {
            const key = size ? `${id}-${size}` : id;
            return prev.filter((i) => (i.size ? `${i.id}-${i.size}` : i.id) !== key);
        });
    }, []);

    const updateQuantity = useCallback((id: string, quantity: number, size?: string) => {
        if (quantity < 1) return;
        setItems((prev) => {
            const key = size ? `${id}-${size}` : id;
            return prev.map((i) =>
                (i.size ? `${i.id}-${i.size}` : i.id) === key
                    ? { ...i, quantity: Math.min(quantity, 10) }
                    : i
            );
        });
    }, []);

    const clearCart = useCallback(() => setItems([]), []);

    const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);
    const totalPrice = items.reduce((sum, i) => sum + i.price * i.quantity, 0);

    return (
        <CartContext.Provider
            value={{ items, addToCart, removeFromCart, updateQuantity, clearCart, totalItems, totalPrice }}
        >
            {children}
        </CartContext.Provider>
    );
}

/* ===== Hook ===== */
export function useCart() {
    const ctx = useContext(CartContext);
    if (!ctx) throw new Error('useCart must be used within CartProvider');
    return ctx;
}
