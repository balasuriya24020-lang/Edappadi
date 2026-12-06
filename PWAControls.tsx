import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileArchive,
  Loader2,
  Share2,
  Smartphone,
  WifiOff,
  X,
} from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWA';
import {
  fetchAndroidZipInfo,
  prepareAndroidProjectZip,
  sharePreparedZip,
  type PreparedZipArtifact,
  type ZipDownloadInfo,
} from '../lib/downloadZip';

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [zipInfo, setZipInfo] = useState<ZipDownloadInfo | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [preparedZip, setPreparedZip] = useState<PreparedZipArtifact | null>(null);
  const [downloadStatus, setDownloadStatus] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    if (!showGuide) return;
    setDownloadStatus(null);
    fetchAndroidZipInfo().then(setZipInfo);
  }, [showGuide]);

  useEffect(() => {
    return () => {
      if (preparedZip?.blobUrl) {
        URL.revokeObjectURL(preparedZip.blobUrl);
      }
    };
  }, [preparedZip]);

  if (isInstalled) return null;

  const handlePrepareZip = async () => {
    if (preparedZip?.blobUrl) {
      URL.revokeObjectURL(preparedZip.blobUrl);
      setPreparedZip(null);
    }
    setDownloading(true);
    setProgress(0);
    setDownloadStatus(null);
    const result = await prepareAndroidProjectZip(setProgress);
    setDownloading(false);
    if (result.ok) {
      setPreparedZip(result.artifact);
      setDownloadStatus({
        type: 'success',
        text: `ZIP verified (${result.artifact.sizeLabel}). If it did not auto-save on Android Chrome, tap Save ZIP File or Share to Android Files below.`,
      });
    } else {
      setDownloadStatus({
        type: 'error',
        text: result.error,
      });
    }
  };

  const handleNativeShare = async () => {
    if (!preparedZip) return;
    const res = await sharePreparedZip(preparedZip);
    if (res.ok) {
      setDownloadStatus({
        type: 'success',
        text: `Shared ${preparedZip.filename} (${preparedZip.sizeLabel}).`,
      });
    } else if (!res.cancelled && res.error) {
      setDownloadStatus({
        type: 'error',
        text: res.error,
      });
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className={`inline-flex items-center justify-center gap-1.5 rounded-xl font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[40px] ${
          compact
            ? 'bg-[#FEF08A] text-[#14532D] hover:bg-[#FACC15] px-3 py-1.5 text-xs'
            : 'bg-[#15803D] text-white hover:bg-[#166534] px-4 py-2 text-sm'
        }`}
      >
        <Smartphone className="w-4 h-4" />
        <span>Get Android App</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-xl border border-[#E2EAE2]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <img
                  src="/logo.png"
                  alt="EDAPPADI EXPRESS Logo"
                  className="w-12 h-12 rounded-xl object-contain bg-white border border-[#E2EAE2] p-1"
                />
                <div>
                  <h3 className="text-lg font-bold text-[#111C14]">EDAPPADI EXPRESS Android App</h3>
                  <p className="text-xs text-[#4B5E4F]">Capacitor Android Project & PWA</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#4B5E4F] hover:bg-[#F1F5F0]"
                aria-label="Close Android app guide"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-sm text-[#2D3D31]">
              <div className="rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#14532D] text-xs">
                    Complete Capacitor Android Project (.zip)
                  </span>
                  {zipInfo?.available && (
                    <span className="text-[11px] font-mono text-[#15803D] tabular-nums">
                      {zipInfo.sizeLabel}
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#233327]">
                  Includes complete source code (<code className="font-mono">src/</code>,{' '}
                  <code className="font-mono">server/</code>), native{' '}
                  <code className="font-mono">android/</code> Gradle project (
                  <code className="font-mono">com.edappadiexpress.app</code>), official icons, and
                  GitHub Actions APK builder.
                </p>

                {!preparedZip ? (
                  <button
                    type="button"
                    disabled={downloading}
                    onClick={handlePrepareZip}
                    className="w-full min-h-[44px] rounded-xl bg-[#15803D] text-white font-bold text-xs inline-flex items-center justify-center gap-2 hover:bg-[#166534] disabled:opacity-70 transition-colors"
                  >
                    {downloading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-[#FACC15]" />
                        <span>
                          Preparing Verified ZIP{progress > 0 ? ` (${progress}%)` : '...'}
                        </span>
                      </>
                    ) : (
                      <>
                        <FileArchive className="w-4 h-4 text-[#FACC15]" />
                        <span>Download Android Project (.zip)</span>
                      </>
                    )}
                  </button>
                ) : (
                  <div className="space-y-2">
                    <a
                      href={preparedZip.blobUrl}
                      download={preparedZip.filename}
                      className="w-full min-h-[44px] rounded-xl bg-[#15803D] text-white font-bold text-xs inline-flex items-center justify-center gap-2 hover:bg-[#166534] transition-colors"
                    >
                      <Download className="w-4 h-4 text-[#FACC15]" />
                      <span>
                        Save ZIP File ({preparedZip.sizeLabel})
                      </span>
                    </a>
                    {preparedZip.canNativeShare && (
                      <button
                        type="button"
                        onClick={handleNativeShare}
                        className="w-full min-h-[44px] rounded-xl bg-[#FACC15] text-[#111C14] font-bold text-xs inline-flex items-center justify-center gap-2 hover:bg-[#EAB308] transition-colors"
                      >
                        <Share2 className="w-4 h-4" />
                        <span>Save / Share to Android Files</span>
                      </button>
                    )}
                  </div>
                )}

                {downloadStatus && (
                  <div
                    className={`rounded-lg px-3 py-2 text-xs flex items-start gap-2 ${
                      downloadStatus.type === 'success'
                        ? 'bg-white border border-[#BBF7D0] text-[#14532D]'
                        : 'bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B]'
                    }`}
                  >
                    {downloadStatus.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#15803D]" />
                    ) : (
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#DC2626]" />
                    )}
                    <span>{downloadStatus.text}</span>
                  </div>
                )}
              </div>

              {isInstallable && (
                <button
                  type="button"
                  onClick={async () => {
                    await install();
                    setShowGuide(false);
                  }}
                  className="w-full min-h-[42px] rounded-xl bg-[#FACC15] text-[#111C14] font-bold text-xs inline-flex items-center justify-center gap-2 hover:bg-[#EAB308]"
                >
                  <Download className="w-4 h-4" />
                  <span>Install Web App Directly on This Device</span>
                </button>
              )}

              {isIOS ? (
                <p className="text-xs text-[#4B5E4F]">
                  On iPhone/iPad Safari: tap <strong>Share → Add to Home Screen</strong>.
                </p>
              ) : (
                <div className="rounded-xl bg-[#111C14] text-[#DCFCE7] p-3 text-[11px] font-mono space-y-0.5 overflow-x-auto">
                  <div className="text-[#FACC15]"># Build APK after extracting ZIP:</div>
                  <div>npm install &amp;&amp; npm run build</div>
                  <div>npx cap sync android</div>
                  <div>cd android &amp;&amp; ./gradlew assembleDebug</div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-4 w-full min-h-[42px] rounded-xl border border-[#CBD8CB] text-[#233327] font-semibold text-xs hover:bg-[#F4F8F3] transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-20 md:bottom-4 left-4 right-4 md:right-auto z-50 flex items-center gap-2.5 rounded-xl bg-[#14532D] px-4 py-2.5 text-xs font-medium text-white shadow-lg">
      <WifiOff className="w-4 h-4 text-[#FACC15] shrink-0" />
      <span>Offline mode — showing cached EDAPPADI EXPRESS catalog.</span>
    </div>
  );
};
