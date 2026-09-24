import { createElement, useEffect, useMemo, useRef } from 'react';

import { routeMapHtml, updateUserScript, type RouteMapProps } from './routeMapHtml';

/** Web build: same Leaflet page in an iframe (react-native-webview has no web implementation). */
export function RouteMap(props: RouteMapProps) {
  const ref = useRef<HTMLIFrameElement | null>(null);
  const { route, origin, destination, dark, color, user } = props;
  const html = useMemo(
    () => routeMapHtml({ route, origin, destination, dark, color }),
    [route, origin, destination, dark, color],
  );

  useEffect(() => {
    const win = ref.current?.contentWindow as
      (Window & { eval(s: string): unknown }) | null | undefined;
    try {
      win?.eval(updateUserScript(user));
    } catch {
      // iframe not ready yet — onLoad below replays it
    }
  }, [user]);

  return createElement('iframe', {
    ref,
    srcDoc: html,
    title: 'Route map',
    style: { border: 0, width: '100%', height: '100%' },
    onLoad: () => {
      const win = ref.current?.contentWindow as
        (Window & { eval(s: string): unknown }) | null | undefined;
      win?.eval(updateUserScript(user));
    },
  });
}
