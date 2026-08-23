import JSZip from "jszip";
import { saveAs } from "file-saver";

export interface ZipFileEntry {
  name: string;
  blob: Blob;
}

export async function createAndDownloadZip(
  files: ZipFileEntry[],
  zipFilename: string = "documorph-export.zip",
  onProgress?: (percent: number) => void
): Promise<void> {
  const zip = new JSZip();

  files.forEach((file) => {
    zip.file(file.name, file.blob);
  });

  const content = await zip.generateAsync(
    {
      type: "blob",
      compression: "DEFLATE",
      compressionOptions: { level: 6 },
    },
    (metadata) => {
      if (onProgress) {
        onProgress(Math.round(metadata.percent));
      }
    }
  );

  saveAs(content, zipFilename);
}

export function downloadSingleFile(blob: Blob, filename: string): void {
  saveAs(blob, filename);
}
