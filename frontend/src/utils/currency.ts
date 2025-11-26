/**
 * Currency formatting utilities for Bangladesh Taka (BDT)
 */

export const DEFAULT_CURRENCY = 'BDT'
export const CURRENCY_SYMBOL = '৳'
export const LOCALE = 'en-BD' // Bangladesh locale

/**
 * Format price in BDT with proper formatting
 * Converts to Lakh/Crore for large amounts (Bangladesh convention)
 */
export const formatPrice = (price: number, options?: {
  showSymbol?: boolean
  showInWords?: boolean
  compact?: boolean
}): string => {
  const {
    showSymbol = true,
    showInWords = false,
    compact = false
  } = options || {}

  if (!price || isNaN(price)) return `${CURRENCY_SYMBOL}0`

  // For compact display on cards
  if (compact) {
    if (price >= 10000000) { // 1 Crore = 10 Million
      const crore = price / 10000000
      return `${CURRENCY_SYMBOL}${crore.toFixed(2)} Cr`
    } else if (price >= 100000) { // 1 Lakh = 100 Thousand
      const lakh = price / 100000
      return `${CURRENCY_SYMBOL}${lakh.toFixed(2)} L`
    }
  }

  // For detailed display with words
  if (showInWords && price >= 100000) {
    if (price >= 10000000) {
      const crore = price / 10000000
      return `${CURRENCY_SYMBOL}${crore.toFixed(2)} Crore`
    } else if (price >= 100000) {
      const lakh = price / 100000
      return `${CURRENCY_SYMBOL}${lakh.toFixed(2)} Lakh`
    }
  }

  // Standard formatting with comma separators (Indian numbering system)
  const formatted = new Intl.NumberFormat(LOCALE, {
    style: 'currency',
    currency: DEFAULT_CURRENCY,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(price)

  if (!showSymbol) {
    return formatted.replace(CURRENCY_SYMBOL, '').trim()
  }

  return formatted
}

/**
 * Format price per square foot
 */
export const formatPricePerSqft = (pricePerSqft: number): string => {
  if (!pricePerSqft || isNaN(pricePerSqft)) return `${CURRENCY_SYMBOL}0/sqft`
  return `${CURRENCY_SYMBOL}${pricePerSqft.toLocaleString(LOCALE, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  })}/sqft`
}

/**
 * Format amount for payments (always shows decimals)
 */
export const formatAmount = (amount: number, currency: string = DEFAULT_CURRENCY): string => {
  if (!amount || isNaN(amount)) return `${CURRENCY_SYMBOL}0.00`

  if (currency === 'BDT' || currency === DEFAULT_CURRENCY) {
    return new Intl.NumberFormat(LOCALE, {
      style: 'currency',
      currency: DEFAULT_CURRENCY,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount)
  }

  // Fallback for other currencies
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)
}

/**
 * Parse BDT string to number
 */
export const parseCurrency = (value: string): number => {
  const cleaned = value.replace(/[৳,\s]/g, '')
  return parseFloat(cleaned) || 0
}

/**
 * Convert Lakh/Crore notation to actual number
 */
export const convertToNumber = (value: string): number => {
  const cleaned = value.toLowerCase().replace(/[৳,\s]/g, '')
  
  if (cleaned.includes('crore') || cleaned.includes('cr')) {
    const num = parseFloat(cleaned.replace(/crore|cr/g, ''))
    return num * 10000000
  }
  
  if (cleaned.includes('lakh') || cleaned.includes('l')) {
    const num = parseFloat(cleaned.replace(/lakh|l/g, ''))
    return num * 100000
  }
  
  return parseFloat(cleaned) || 0
}

/**
 * Format number with Indian numbering system (uses commas at different positions)
 */
export const formatNumberIndian = (num: number): string => {
  return num.toLocaleString('en-IN')
}
