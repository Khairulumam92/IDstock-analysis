/**
 * Validation utilities for form inputs
 */

export const validators = {
  email: (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  },

  stockCode: (code: string): boolean => {
    return /^[A-Z]{4}$/.test(code.toUpperCase());
  },

  password: (password: string): { valid: boolean; message?: string } => {
    if (password.length < 8) {
      return { valid: false, message: 'Password harus minimal 8 karakter' };
    }
    if (!/[A-Z]/.test(password)) {
      return { valid: false, message: 'Password harus mengandung huruf besar' };
    }
    if (!/[a-z]/.test(password)) {
      return { valid: false, message: 'Password harus mengandung huruf kecil' };
    }
    if (!/[0-9]/.test(password)) {
      return { valid: false, message: 'Password harus mengandung angka' };
    }
    return { valid: true };
  },

  price: (price: string | number): boolean => {
    const numPrice = typeof price === 'string' ? parseFloat(price) : price;
    return !isNaN(numPrice) && numPrice > 0;
  },

  quantity: (quantity: string | number): boolean => {
    const numQty = typeof quantity === 'string' ? parseInt(quantity) : quantity;
    return !isNaN(numQty) && numQty > 0 && Number.isInteger(numQty);
  },

  date: (date: string): boolean => {
    const dateObj = new Date(date);
    return !isNaN(dateObj.getTime());
  },

  url: (url: string): boolean => {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  },
};

export default validators;