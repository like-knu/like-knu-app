import RNWebView from 'react-native-webview';

// react-native-webview declares `class WebView<P = undefined> extends Component<WebViewProps & P>`.
// Under TypeScript 6, `WebViewProps & undefined` collapses to `never`, so the default
// instantiation accepts no props. Pin P to `object` until the library fixes its typings.
const WebView = RNWebView<object>;
type WebView = RNWebView<object>;

export default WebView;
