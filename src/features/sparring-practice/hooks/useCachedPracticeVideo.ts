import { File, Paths } from 'expo-file-system';
import { useEffect, useState } from 'react';

type CachedPracticeVideoState = {
  localUri: string | null;
  downloading: boolean;
  progress: number | null;
  error: string | null;
};

function cacheFilenameForUrl(url: string): string {
  let hash = 5381;
  for (let i = 0; i < url.length; i += 1) {
    hash = ((hash << 5) + hash + url.charCodeAt(i)) >>> 0;
  }
  return `tkd-practice-${hash.toString(36)}.mp4`;
}

/**
 * Tải video MP4 về cache cục bộ trên thiết bị (`file://`) để phát ổn định và không chiếm băng thông WiFi lúc chấm điểm.
 */
export function useCachedPracticeVideo(
  remoteUrl: string | null,
): CachedPracticeVideoState {
  const [state, setState] = useState<CachedPracticeVideoState>({
    localUri: null,
    downloading: false,
    progress: null,
    error: null,
  });

  useEffect(() => {
    if (!remoteUrl) {
      setState({ localUri: null, downloading: false, progress: null, error: null });
      return;
    }
    if (/^(file:|content:)/i.test(remoteUrl)) {
      setState({ localUri: remoteUrl, downloading: false, progress: 100, error: null });
      return;
    }

    let active = true;
    const controller = new AbortController();
    const targetFile = new File(Paths.cache, cacheFilenameForUrl(remoteUrl));

    if (targetFile.exists && targetFile.size > 0) {
      setState({ localUri: targetFile.uri, downloading: false, progress: 100, error: null });
      return () => {
        try {
          if (targetFile.exists) targetFile.delete();
        } catch {
          // Bỏ qua lỗi dọn cache
        }
      };
    }

    setState({ localUri: null, downloading: true, progress: 0, error: null });

    void File.downloadFileAsync(remoteUrl, targetFile, {
      idempotent: true,
      signal: controller.signal,
      onProgress: ({ bytesWritten, totalBytes }) => {
        if (!active || totalBytes <= 0) return;
        const pct = Math.min(100, Math.round((bytesWritten / totalBytes) * 100));
        setState((prev) =>
          prev.progress === pct ? prev : { ...prev, progress: pct },
        );
      },
    })
      .then((downloaded) => {
        if (!active) return;
        setState({
          localUri: downloaded.uri,
          downloading: false,
          progress: 100,
          error: null,
        });
      })
      .catch((err: unknown) => {
        if (!active || controller.signal.aborted) return;
        const msg =
          err instanceof Error ? err.message : 'Không thể tải video về máy.';
        setState({
          localUri: null,
          downloading: false,
          progress: null,
          error: msg,
        });
      });

    return () => {
      active = false;
      controller.abort();
      try {
        if (targetFile.exists) targetFile.delete();
      } catch {
        // Bỏ qua lỗi dọn cache
      }
    };
  }, [remoteUrl]);

  return state;
}
