export function formatBytes(bytes: number, decimals = 1): string {
  if (bytes === 0) return "0 B";
  if (isNaN(bytes) || bytes < 0) return "0 B";

  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ["B", "KB", "MB", "GB"];

  const i = Math.floor(Math.log(bytes) / Math.log(k));
  const clampedI = Math.min(i, sizes.length - 1);

  return `${parseFloat((bytes / Math.pow(k, clampedI)).toFixed(dm))} ${sizes[clampedI]}`;
}

export function calculateSavings(
  originalBytes: number,
  newBytes: number
): {
  diffBytes: number;
  percent: number;
  isReduced: boolean;
  formattedDiff: string;
} {
  if (originalBytes <= 0) {
    return {
      diffBytes: 0,
      percent: 0,
      isReduced: false,
      formattedDiff: "0 B",
    };
  }

  const diffBytes = originalBytes - newBytes;
  const percent = Math.round((Math.abs(diffBytes) / originalBytes) * 100);
  const isReduced = diffBytes > 0;

  return {
    diffBytes: Math.abs(diffBytes),
    percent,
    isReduced,
    formattedDiff: formatBytes(Math.abs(diffBytes)),
  };
}

export function formatDimensions(width: number, height: number): string {
  if (!width || !height) return "—";
  return `${Math.round(width)} × ${Math.round(height)} px`;
}

export function calculateAspectRatio(width: number, height: number): string {
  if (!width || !height) return "—";
  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
  const divisor = gcd(Math.round(width), Math.round(height));
  const rWidth = Math.round(width) / divisor;
  const rHeight = Math.round(height) / divisor;
  
  if (rWidth > 50 || rHeight > 50) {
    return `${(width / height).toFixed(2)}:1`;
  }
  return `${rWidth}:${rHeight}`;
}
