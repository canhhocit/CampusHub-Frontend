import React from 'react';
import { Modal } from './Modal';
import { AlertTriangle, Info, CheckCircle2 } from 'lucide-react';
import { Button } from './Button';

interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: 'danger' | 'warning' | 'primary' | 'success';
  isLoading?: boolean;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = 'Xác nhận',
  cancelText = 'Hủy bỏ',
  variant = 'primary',
  isLoading = false,
}) => {
  const getIcon = () => {
    switch (variant) {
      case 'danger':
        return (
          <div className="w-10 h-10 rounded-none bg-error-50 text-error-600 border border-error-100 flex items-center justify-center shrink-0">
            <AlertTriangle size={20} />
          </div>
        );
      case 'warning':
        return (
          <div className="w-10 h-10 rounded-none bg-warning-50 text-warning-700 border border-warning-100 flex items-center justify-center shrink-0">
            <AlertTriangle size={20} />
          </div>
        );
      case 'success':
        return (
          <div className="w-10 h-10 rounded-none bg-success-50 text-success-700 border border-success-100 flex items-center justify-center shrink-0">
            <CheckCircle2 size={20} />
          </div>
        );
      default:
        return (
          <div className="w-10 h-10 rounded-none bg-info-50 text-info-700 flex items-center justify-center shrink-0 border border-border">
            <Info size={20} />
          </div>
        );
    }
  };

  const getConfirmButtonVariant = () => {
    switch (variant) {
      case 'danger':
        return 'danger' as const;
      case 'warning':
        return 'warning' as const;
      case 'success':
        return 'success' as const;
      default:
        return 'primary' as const;
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} maxWidth="sm" showCloseButton={!isLoading}>
      <div className="flex gap-4">
        {getIcon()}
        <div className="flex-1">
          <h4 className="text-sm font-bold text-[#111111]">{title}</h4>
          <p className="text-xs text-[#5C5B57] mt-1.5 leading-relaxed">{message}</p>
        </div>
      </div>

      <div className="mt-6 flex items-center justify-end gap-2 pt-4 border-t border-border">
        <Button
          variant="quiet"
          size="sm"
          onClick={onClose}
          disabled={isLoading}
        >
          {cancelText}
        </Button>
        <Button
          variant={getConfirmButtonVariant()}
          size="sm"
          onClick={onConfirm}
          isLoading={isLoading}
        >
          {confirmText}
        </Button>
      </div>
    </Modal>
  );
};
