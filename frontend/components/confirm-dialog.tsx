'use client'

import { useState } from 'react'
import { AlertCircle, CheckCircle } from 'lucide-react'

interface ConfirmDialogProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => void
  title?: string
  message: string
  confirmText?: string
  cancelText?: string
  variant?: 'danger' | 'warning' | 'info'
}

export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = 'Confirmar',
  cancelText = 'Cancelar',
  variant = 'warning'
}: ConfirmDialogProps) {
  if (!isOpen) return null

  const handleConfirm = () => {
    onConfirm()
    onClose()
  }

  const handleCancel = () => {
    onClose()
  }

  const variantStyles = {
    danger: {
      icon: <AlertCircle className="w-12 h-12 text-red-500" />,
      confirmButton: 'bg-red-600 hover:bg-red-700 text-white',
      border: 'border-red-200'
    },
    warning: {
      icon: <AlertCircle className="w-12 h-12 text-yellow-500" />,
      confirmButton: 'bg-yellow-600 hover:bg-yellow-700 text-white',
      border: 'border-yellow-200'
    },
    info: {
      icon: <CheckCircle className="w-12 h-12 text-blue-500" />,
      confirmButton: 'bg-primary hover:opacity-90 text-primary-foreground',
      border: 'border-blue-200'
    }
  }

  const style = variantStyles[variant]

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Overlay */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={handleCancel}
      />

      {/* Dialog */}
      <div className={`relative bg-white rounded-lg shadow-2xl max-w-md w-full mx-4 border-2 ${style.border} animate-in fade-in zoom-in duration-200`}>
        {/* Header con icono */}
        <div className="flex flex-col items-center pt-8 pb-4 px-6">
          <div className="mb-4">
            {style.icon}
          </div>
          {title && (
            <h3 className="text-xl font-bold text-gray-900 text-center">
              {title}
            </h3>
          )}
        </div>

        {/* Message */}
        <div className="px-6 pb-6">
          <p className="text-gray-700 text-center leading-relaxed">
            {message}
          </p>
        </div>

        {/* Actions */}
        <div className="flex gap-3 px-6 pb-6">
          <button
            onClick={handleCancel}
            className="flex-1 px-4 py-3 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium transition-colors"
          >
            {cancelText}
          </button>
          <button
            onClick={handleConfirm}
            className={`flex-1 px-4 py-3 rounded-lg font-medium transition-colors ${style.confirmButton}`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  )
}

// Hook para usar el diálogo de confirmación
export function useConfirmDialog() {
  const [dialogState, setDialogState] = useState<{
    isOpen: boolean
    title?: string
    message: string
    variant?: 'danger' | 'warning' | 'info'
    confirmText?: string
    cancelText?: string
    onConfirm: () => void
  }>({
    isOpen: false,
    message: '',
    onConfirm: () => {}
  })

  const confirm = (
    message: string,
    options?: {
      title?: string
      variant?: 'danger' | 'warning' | 'info'
      confirmText?: string
      cancelText?: string
    }
  ): Promise<boolean> => {
    return new Promise((resolve) => {
      setDialogState({
        isOpen: true,
        message,
        title: options?.title,
        variant: options?.variant || 'warning',
        confirmText: options?.confirmText,
        cancelText: options?.cancelText,
        onConfirm: () => resolve(true)
      })
    })
  }

  const closeDialog = () => {
    setDialogState(prev => ({ ...prev, isOpen: false }))
  }

  return {
    confirm,
    ConfirmDialogComponent: (
      <ConfirmDialog
        isOpen={dialogState.isOpen}
        onClose={closeDialog}
        onConfirm={dialogState.onConfirm}
        title={dialogState.title}
        message={dialogState.message}
        variant={dialogState.variant}
        confirmText={dialogState.confirmText}
        cancelText={dialogState.cancelText}
      />
    )
  }
}
