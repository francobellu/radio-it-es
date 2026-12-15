import { Download, Share, PlusSquare, X } from 'lucide-react';

interface InstallSheetProps {
  isIos: boolean;
  canNativeInstall: boolean;
  onInstallClick: () => void;
  onClose: () => void;
}

export function InstallSheet({
  isIos,
  canNativeInstall,
  onInstallClick,
  onClose
}: InstallSheetProps) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="install-sheet"
        role="dialog"
        aria-modal="true"
        aria-label="Instalar aplicación"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="install-sheet__header">
          <h3>Instalar OndaMed en tu móvil</h3>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Cerrar">
            <X size={20} />
          </button>
        </div>

        <p className="install-sheet__desc">
          Añade OndaMed a tu pantalla de inicio para usarla a pantalla completa, más rápido y como
          una app nativa.
        </p>

        {canNativeInstall ? (
          <button type="button" className="primary-btn" onClick={onInstallClick}>
            <Download size={18} /> Instalar ahora
          </button>
        ) : isIos ? (
          <ol className="install-steps">
            <li>
              <Share size={18} />
              <span>
                Pulsa el botón <strong>Compartir</strong> en la barra inferior de Safari.
              </span>
            </li>
            <li>
              <PlusSquare size={18} />
              <span>
                Elige <strong>Añadir a pantalla de inicio</strong> y pulsa <strong>Añadir</strong>.
              </span>
            </li>
          </ol>
        ) : (
          <ol className="install-steps">
            <li>
              <Download size={18} />
              <span>
                Abre el menú de tu navegador (<strong>⋮</strong>) y selecciona{' '}
                <strong>Instalar aplicación</strong> o <strong>Añadir a pantalla de inicio</strong>.
              </span>
            </li>
          </ol>
        )}
      </div>
    </div>
  );
}
