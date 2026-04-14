'use client'

import React from 'react'
import { Button } from '@/components/ui/button'

interface ConfirmModalProps {
  open: boolean
  title: string
  message: string
  onConfirm: () => void
  onCancel: () => void
}

export default function ConfirmModal({ open, title, message, onConfirm, onCancel }: ConfirmModalProps) {
  if (!open) return null

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center">
      <div className="absolute inset-0 bg-black/30" onClick={onCancel} />
      <div className="relative z-10 w-full max-w-sm mx-4 p-6 rounded-[0.875rem] bg-white/90 backdrop-blur-[16px] border border-white/20 shadow-lg">
        <h3 className="text-lg font-semibold text-[hsl(0,0%,9%)] mb-2">{title}</h3>
        <p className="text-sm text-[hsl(0,0%,45%)] mb-6">{message}</p>
        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={onCancel} className="rounded-[0.875rem]">
            Cancel
          </Button>
          <Button onClick={onConfirm} className="rounded-[0.875rem] bg-[hsl(0,84%,60%)] hover:bg-[hsl(0,84%,50%)] text-white">
            Clear All
          </Button>
        </div>
      </div>
    </div>
  )
}
