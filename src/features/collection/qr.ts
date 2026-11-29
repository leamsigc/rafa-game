import QRCode from "qrcode";
import jsQR from "jsqr";

/** Renders a trade payload to a PNG data URL suitable for an <img>. */
export async function makeQrDataUrl(text: string): Promise<string> {
  return QRCode.toDataURL(text, {
    errorCorrectionLevel: "M",
    margin: 1,
    width: 340,
    color: { dark: "#111827", light: "#ffffff" },
  });
}

export interface QrScanHandle {
  stop: () => void;
}

/**
 * Streams the rear camera into a video element and resolves as soon as a QR
 * code is recognised. Falls back cleanly if the camera is unavailable — the
 * trade dialog always allows pasting the code instead.
 */
export async function startQrScan(
  video: HTMLVideoElement,
  onResult: (value: string) => void,
  onError: (message: string) => void
): Promise<QrScanHandle> {
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "environment" },
      audio: false,
    });
  } catch {
    onError("Camera unavailable — paste the trade code instead.");
    return { stop: () => undefined };
  }

  video.srcObject = stream;
  try {
    await video.play();
  } catch {
    // Autoplay can be blocked; the frames still arrive once the user taps.
  }

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  let raf = 0;
  let stopped = false;

  const stop = () => {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(raf);
    stream.getTracks().forEach((track) => track.stop());
    if (video.srcObject === stream) video.srcObject = null;
  };

  const tick = () => {
    if (stopped) return;
    if (ctx && video.readyState >= video.HAVE_ENOUGH_DATA && video.videoWidth > 0) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      ctx.drawImage(video, 0, 0);
      const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(frame.data, frame.width, frame.height, {
        inversionAttempts: "dontInvert",
      });
      if (code?.data) {
        onResult(code.data);
        stop();
        return;
      }
    }
    raf = requestAnimationFrame(tick);
  };

  raf = requestAnimationFrame(tick);
  return { stop };
}
