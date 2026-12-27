import { useEffect, useState } from "react";

/** Installs the site as an app, where the browser allows it. */
export const useInstallApp = (params: {
  onClick: () => void;
  onOpenDownloadAppIOSModal: () => void;
}) => {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    // Check if device is iOS
    const isIOSDevice =
      /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream;
    setIsIOS(isIOSDevice);

    // Check if app is installed using multiple methods
    const isInStandaloneMode =
      window.matchMedia("(display-mode: standalone)").matches || // Works on Android
      (navigator as any).standalone || // Works on iOS
      window.location.href.includes("utm_source=pwa"); // Optional: URL parameter fallback

    if (isInStandaloneMode) {
      setIsInstalled(true);
      return;
    }

    // Only add install prompt listener for non-iOS devices
    if (!isIOSDevice) {
      // Listen for install prompt
      window.addEventListener("beforeinstallprompt", (e) => {
        e.preventDefault();
        setDeferredPrompt(e);
      });

      // Listen for successful install
      window.addEventListener("appinstalled", () => {
        setIsInstalled(true);
        setDeferredPrompt(null);
      });
    }
  }, []);

  const onInstall = async () => {
    params.onClick();

    if (isIOS) {
      return params.onOpenDownloadAppIOSModal();
    }

    if (!deferredPrompt) return;

    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;

    if (outcome === "accepted") {
      setDeferredPrompt(null);
    }
  };

  return {
    // Not once installed, nor when the browser cannot install (except iOS).
    can_install: !isInstalled && (!!deferredPrompt || isIOS),
    install: onInstall,
  };
};
