/** Нужная нам часть официального IFrame Player API: https://developers.google.com/youtube/iframe_api_reference */
export type YouTubePlayer = { getCurrentTime?: () => number; getDuration?: () => number };
type Api = {
  Player: new (
    frame: HTMLIFrameElement,
    options: { events: { onStateChange?: () => void; onError?: () => void } },
  ) => YouTubePlayer;
};
type YouTubeWindow = Window & { YT?: Api; onYouTubeIframeAPIReady?: () => void };

let loading: Promise<Api> | undefined;

export function loadYouTubeApi(): Promise<Api> {
  return (loading ??= new Promise<Api>((resolve, reject) => {
    const page = window as YouTubeWindow;
    page.onYouTubeIframeAPIReady = () => resolve(page.YT!);
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.onerror = () => {
      loading = undefined;
      script.remove();
      reject(new Error("YouTube не отвечает"));
    };
    document.head.append(script);
  }));
}
