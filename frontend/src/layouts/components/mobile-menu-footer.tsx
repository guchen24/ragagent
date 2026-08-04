type MobileMenuFooterProps = {
  onClose: () => void;
};

export function MobileMenuFooter({ onClose: _onClose }: MobileMenuFooterProps) {
  return <div className="shrink-0 border-t border-border-button py-3" />;
}
