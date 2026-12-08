import { useEffect, useMemo, useRef } from 'react';
import { WebView } from 'react-native-webview';

import { routeMapHtml, updateUserScript, type RouteMapProps } from './routeMapHtml';

/** OSM/Leaflet overview map (replaces the Google map for route preview). */
export function RouteMap(props: RouteMapProps) {
  const ref = useRef<WebView<object>>(null);
  const { route, origin, destination, dark, color, user } = props;
  const html = useMemo(
    () => routeMapHtml({ route, origin, destination, dark, color }),
    [route, origin, destination, dark, color],
  );

  useEffect(() => {
    ref.current?.injectJavaScript(updateUserScript(user));
  }, [user]);

  return (
    <WebView<object>
      ref={ref}
      originWhitelist={['*']}
      source={{ html, baseUrl: 'https://localhost/' }}
      onLoadEnd={() => ref.current?.injectJavaScript(updateUserScript(user))}
      style={{ flex: 1, backgroundColor: 'transparent' }}
      scrollEnabled={false}
      setSupportMultipleWindows={false}
    />
  );
}
