import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatPrice(price: number | string): string {
  const numPrice = typeof price === 'string' ? parseFloat(price) : price;
  if (isNaN(numPrice)) return 'HK$0.00';
  
  return new Intl.NumberFormat('en-HK', {
    style: 'currency',
    currency: 'HKD',
  }).format(numPrice);
}