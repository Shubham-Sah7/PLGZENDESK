import { cn } from "@/lib/utils"

export function SlackGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn("size-4", className)} aria-hidden>
      <path
        d="M3.9 7.4A1.9 1.9 0 0 0 2 9.3a1.9 1.9 0 0 0 1.9 1.9h1.9V9.3a1.9 1.9 0 0 0-1.9-1.9Z"
        fill="#36C5F0"
      />
      <rect x="7.4" y="2" width="3.8" height="9.2" rx="1.9" fill="#36C5F0" />
      <path
        d="M16.6 3.9A1.9 1.9 0 0 0 14.7 2a1.9 1.9 0 0 0-1.9 1.9v1.9h1.9a1.9 1.9 0 0 0 1.9-1.9Z"
        fill="#2EB67D"
      />
      <rect x="12.8" y="7.4" width="9.2" height="3.8" rx="1.9" fill="#2EB67D" />
      <path
        d="M20.1 16.6A1.9 1.9 0 0 0 22 14.7a1.9 1.9 0 0 0-1.9-1.9h-1.9v1.9a1.9 1.9 0 0 0 1.9 1.9Z"
        fill="#ECB22E"
      />
      <rect
        x="12.8"
        y="12.8"
        width="3.8"
        height="9.2"
        rx="1.9"
        fill="#ECB22E"
      />
      <path
        d="M7.4 20.1A1.9 1.9 0 0 0 9.3 22a1.9 1.9 0 0 0 1.9-1.9v-1.9H9.3a1.9 1.9 0 0 0-1.9 1.9Z"
        fill="#E01E5A"
      />
      <rect x="2" y="12.8" width="9.2" height="3.8" rx="1.9" fill="#E01E5A" />
    </svg>
  )
}

export function TeamsGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn("size-4", className)} aria-hidden>
      <circle cx="19" cy="7.5" r="2.1" fill="#5059C9" />
      <path
        d="M16 10.5h4.2c1 0 1.8.8 1.8 1.8v3.9a2.8 2.8 0 0 1-2.8 2.8H16v-8.5Z"
        fill="#5059C9"
      />
      <circle cx="14" cy="5.8" r="2.7" fill="#7B83EB" />
      <path
        d="M9 10a1 1 0 0 1 1-1h7a2 2 0 0 1 2 2v5a5 5 0 0 1-5 5h-.5A4.5 4.5 0 0 1 9 16.5V10Z"
        fill="#7B83EB"
      />
      <rect
        x="2.5"
        y="6.5"
        width="12"
        height="12"
        rx="2.2"
        fill="#3B42A8"
        opacity="0.28"
      />
      <rect x="2" y="6" width="12" height="12" rx="2.2" fill="#4B53BC" />
      <path d="M5.2 9.2h5.6v1.5H8.85v4.6H7.15v-4.6H5.2V9.2Z" fill="white" />
    </svg>
  )
}

export function EmailGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn("size-4", className)} aria-hidden>
      <rect x="2" y="4.5" width="20" height="15" rx="2.5" fill="#2563EB" />
      <path
        d="M2 7.5 12 13.7 22 7.5V17a2.5 2.5 0 0 1-2.5 2.5h-15A2.5 2.5 0 0 1 2 17V7.5Z"
        fill="#3B82F6"
      />
      <path
        d="M2.4 5.9A2.5 2.5 0 0 1 4.5 4.5h15a2.5 2.5 0 0 1 2.1 1.4L12 12.1 2.4 5.9Z"
        fill="#60A5FA"
      />
      <path
        d="M4.2 7.2 12 12.1l7.8-4.9"
        fill="none"
        stroke="white"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function WebPortalGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn("size-4", className)} aria-hidden>
      <circle cx="12" cy="12" r="9.5" fill="#0D9488" />
      <ellipse
        cx="12"
        cy="12"
        rx="4.4"
        ry="9.5"
        fill="none"
        stroke="white"
        strokeWidth="1.5"
      />
      <path
        d="M3 9h18M3 15h18"
        stroke="white"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle
        cx="12"
        cy="12"
        r="9.5"
        fill="none"
        stroke="#0F766E"
        strokeWidth="1"
      />
    </svg>
  )
}
