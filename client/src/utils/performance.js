/**
 * Performance monitoring utilities
 */

/**
 * Measure First Contentful Paint (FCP)
 */
export function measureFCP() {
  return new Promise((resolve) => {
    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (entry.name === 'first-contentful-paint') {
          console.log('FCP:', entry.startTime, 'ms')
          resolve(entry.startTime)
          observer.disconnect()
        }
      }
    })
    observer.observe({ entryTypes: ['paint'] })
  })
}

/**
 * Measure Largest Contentful Paint (LCP)
 */
export function measureLCP() {
  return new Promise((resolve) => {
    const observer = new PerformanceObserver((list) => {
      const entries = list.getEntries()
      const lastEntry = entries[entries.length - 1]
      console.log('LCP:', lastEntry.renderTime || lastEntry.loadTime, 'ms')
      resolve(lastEntry.renderTime || lastEntry.loadTime)
    })
    observer.observe({ entryTypes: ['largest-contentful-paint'] })
  })
}

/**
 * Measure Cumulative Layout Shift (CLS)
 */
export function measureCLS() {
  let clsScore = 0
  const observer = new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      if (!entry.hadRecentInput) {
        clsScore += entry.value
      }
    }
    console.log('CLS:', clsScore)
  })
  observer.observe({ entryTypes: ['layout-shift'] })
  return clsScore
}

/**
 * Measure Time to Interactive (TTI)
 */
export function measureTTI() {
  return new Promise((resolve) => {
    if ('PerformanceObserver' in window) {
      const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (entry.name === 'first-input') {
            console.log('TTI (FID):', entry.processingStart - entry.startTime, 'ms')
            resolve(entry.processingStart - entry.startTime)
            observer.disconnect()
          }
        }
      })
      observer.observe({ entryTypes: ['first-input'] })
    }
  })
}

/**
 * Report Web Vitals to analytics
 */
export function reportWebVitals(onPerfEntry) {
  if (onPerfEntry && onPerfEntry instanceof Function) {
    Promise.all([
      measureFCP(),
      measureLCP(),
      measureTTI()
    ]).then(([fcp, lcp, tti]) => {
      const cls = measureCLS()
      onPerfEntry({ fcp, lcp, tti, cls })
    })
  }
}

/**
 * Lazy load images with Intersection Observer
 */
export function lazyLoadImages() {
  const images = document.querySelectorAll('img[data-src]')
  
  const imageObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const img = entry.target
        img.src = img.dataset.src
        img.removeAttribute('data-src')
        observer.unobserve(img)
      }
    })
  }, {
    rootMargin: '50px'
  })

  images.forEach(img => imageObserver.observe(img))
}

/**
 * Debounce function for performance
 */
export function debounce(func, wait = 300) {
  let timeout
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout)
      func(...args)
    }
    clearTimeout(timeout)
    timeout = setTimeout(later, wait)
  }
}

/**
 * Throttle function for scroll events
 */
export function throttle(func, limit = 100) {
  let inThrottle
  return function executedFunction(...args) {
    if (!inThrottle) {
      func(...args)
      inThrottle = true
      setTimeout(() => inThrottle = false, limit)
    }
  }
}

/**
 * Check if device has low performance
 */
export function isLowEndDevice() {
  // Check for reduced motion preference
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return true
  }

  // Check for connection type
  const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection
  if (connection) {
    const slowConnections = ['slow-2g', '2g', '3g']
    if (slowConnections.includes(connection.effectiveType)) {
      return true
    }
  }

  // Check for device memory
  if (navigator.deviceMemory && navigator.deviceMemory < 4) {
    return true
  }

  // Check for hardware concurrency
  if (navigator.hardwareConcurrency && navigator.hardwareConcurrency < 4) {
    return true
  }

  return false
}

/**
 * Preload critical resources
 */
export function preloadCriticalResources(resources) {
  resources.forEach(resource => {
    const link = document.createElement('link')
    link.rel = 'preload'
    link.href = resource.url
    link.as = resource.type
    if (resource.type === 'font') {
      link.crossOrigin = 'anonymous'
    }
    document.head.appendChild(link)
  })
}

/**
 * Monitor bundle size
 */
export function monitorBundleSize() {
  if ('performance' in window && 'getEntriesByType' in performance) {
    const resources = performance.getEntriesByType('resource')
    let totalSize = 0

    resources.forEach(resource => {
      if (resource.name.includes('.js') || resource.name.includes('.css')) {
        totalSize += resource.transferSize || 0
        console.log(`${resource.name}: ${(resource.transferSize / 1024).toFixed(2)} KB`)
      }
    })

    console.log(`Total bundle size: ${(totalSize / 1024).toFixed(2)} KB`)
    return totalSize
  }
}

export default {
  measureFCP,
  measureLCP,
  measureCLS,
  measureTTI,
  reportWebVitals,
  lazyLoadImages,
  debounce,
  throttle,
  isLowEndDevice,
  preloadCriticalResources,
  monitorBundleSize
}
