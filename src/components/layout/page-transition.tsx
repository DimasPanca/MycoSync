'use client'

import * as React from 'react'
import { usePathname } from 'next/navigation'
import { motion } from 'framer-motion'

/**
 * Wraps page content with a subtle fade-and-rise transition keyed on the
 * pathname, so navigating between dashboard pages animates in smoothly.
 */
export function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  return (
    <motion.div
      key={pathname}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  )
}
