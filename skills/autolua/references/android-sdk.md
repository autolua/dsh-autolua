# AutoLua Android SDK — Lua\* 类公开函数参考

来源：AutoLua SDK 源码中 `com.autolua.sdk.android.Lua*` 类。

说明：

-   包名为 `com.autolua.sdk.android`。带 `@LuaClass` 标记的类负责直接向 Lua/脚本侧暴露能力；其余 `Lua*` 类主要是运行时/Android 组件层，方法也列出供集成或扩展时参考。
-   下面方法均从 Java 源码的 `public` 方法提取，重载会保留；返回值写成 `方法(参数) -> 返回类型`。
-   在 Lua 中可用 `luajava.bindClass("com.autolua.sdk.android.LuaUtil")` 或 `local LuaUtil = import("com.autolua.sdk.android.LuaUtil")` 取类，再调用其公开静态方法；实例方法需要先构造/取得实例。
-   需要 `Context`/`Activity` 参数时通常传 `activity`（它本身就是 Android Context）。具体重载的可用性以目标版本 SDK 类加载结果和 `autolua_api_search` 为准。

```lua
local LuaUtil = luajava.bindClass("com.autolua.sdk.android.LuaUtil")
local LuaBitmap = luajava.bindClass("com.autolua.sdk.android.LuaBitmap")
local md5 = LuaUtil.getFileMD5("/sdcard/demo.txt")
local bmp = LuaBitmap.getLocalBitmap(activity, "/sdcard/demo.png")
```

> 同包中的 `Http` 也带 `@LuaClass` 标记；需要 HTTP 请求示例时可在 SDK 源码 `Http.java` 查阅。

## @LuaClass 暴露类

### LuaAdapter

-   `handleMessage(Message msg) -> void`
-   `setAnimation(LuaFunction<Animation> animation) -> void`
-   `setAnimationUtil(LuaFunction<Animation> animation) -> void`
-   `getCount() -> int`
-   `getItem(int position) -> Object`
-   `getItemId(int position) -> long`
-   `getData() -> LuaTable<Integer, LuaTable<String, Object>>`
-   `add(LuaTable<String, Object> item) -> void`
-   `addAll(LuaTable<Integer, LuaTable<String, Object>> items) -> void`
-   `insert(int position, LuaTable<String, Object> item) -> void`
-   `remove(int position) -> void`
-   `clear() -> void`
-   `setNotifyOnChange(boolean notifyOnChange) -> void`
-   `notifyDataSetChanged() -> void`
-   `run() -> void`
-   `getDropDownView(int position, View convertView, ViewGroup parent) -> View`
-   `setStyle(LuaTable<String, Object> theme) -> void`
-   `getView(int position, View convertView, ViewGroup parent) -> View`
-   `getBitmap(LuaContext context, String path) -> Drawable`
-   `getFilter() -> Filter`
-   `filter(CharSequence constraint) -> void`
-   `setFilter(LuaFunction filter) -> void`

### LuaArrayAdapter

-   `getDropDownView(int position, View convertView, ViewGroup parent) -> View`
-   `getView(int position, View convertView, ViewGroup parent) -> View`
-   `setAnimation(Animation animation) -> void`
-   `getAnimation() -> Animation`
-   `handleMessage(Message msg) -> void`
-   `getBitmap(LuaContext context, String path) -> Drawable`
-   `run() -> void`

### LuaAsyncTask

-   `gc() -> void`
-   `isGc() -> boolean`
-   `execute() -> void`
-   `update(Object msg) -> void`
-   `update(String msg) -> void`
-   `update(int msg) -> void`
-   `execute() -> int`

### LuaBitmap

-   `setCacheTime(long time) -> void`
-   `getCacheTime() -> long`
-   `checkCache(LuaContext context, String url) -> boolean`
-   `getLocalBitmap(String url) -> Bitmap`
-   `getLocalBitmap(LuaContext context, String url) -> Bitmap`
-   `getHttpBitmap(String url) -> Bitmap`
-   `getHttpBitmap(LuaContext context, String url) -> Bitmap`
-   `getAssetBitmap(Context context, String name) -> Bitmap`
-   `getBitmap(LuaContext context, String path) -> Bitmap`
-   `decodeScale(int IMAGE_MAX_SIZE, File fis) -> Bitmap`
-   `getImageFromPath(String filePath) -> Bitmap`
-   `getBitmapFromFile(File file, int width, int height) -> Bitmap`
-   `removeBitmap(Bitmap obj) -> void`

### LuaBitmapDrawable

-   `setCacheTime(long time) -> void`
-   `getCacheTime() -> long`
-   `parseOk(boolean parseStatus, int frameIndex) -> void`
-   `run() -> void`
-   `getIntrinsicWidth() -> int`
-   `getIntrinsicHeight() -> int`
-   `draw(Canvas canvas) -> void`
-   `setScaleType(int scaleType) -> void`
-   `setFillColor(int fillColor) -> void`
-   `setAlpha(int alpha) -> void`
-   `setColorFilter(ColorFilter colorFilter) -> void`
-   `getOpacity() -> int`
-   `getHttpBitmap(LuaContext context, String url) -> String`
-   `gc() -> void`
-   `isGc() -> boolean`

### LuaDrawable

-   `draw(Canvas p1) -> void`
-   `setAlpha(int p1) -> void`
-   `setColorFilter(ColorFilter p1) -> void`
-   `getOpacity() -> int`
-   `getPaint() -> Paint`

### LuaExAdapter

-   （未提取到 public 方法，请查看 Java 源码）

### LuaExpandableListAdapter

-   `handleMessage(Message msg) -> void`
-   `setAnimationUtil(LuaFunction<Animation> animation) -> void`
-   `getGroupCount() -> int`
-   `getChildrenCount(int groupPosition) -> int`
-   `getGroup(int groupPosition) -> Object`
-   `getChild(int groupPosition, int childPosition) -> Object`
-   `getGroupId(int groupPosition) -> long`
-   `getChildId(int groupPosition, int childPosition) -> long`
-   `hasStableIds() -> boolean`
-   `getGroupItem(int groupPosition) -> GroupItem`
-   `getGroupData() -> LuaTable<Integer, LuaTable<String, Object>>`
-   `getChildData() -> LuaTable<Integer, LuaTable<Integer, LuaTable<String, Object>>>`
-   `add(LuaTable<String, Object> groupItem) -> GroupItem`
-   `add(LuaTable<String, Object> groupItem, LuaTable<Integer, LuaTable<String, Object>> childItem) -> GroupItem`
-   `insert(int position, LuaTable<String, Object> groupItem, LuaTable<Integer, LuaTable<String, Object>> childItem) -> GroupItem`
-   `remove(int idx) -> void`
-   `clear() -> void`
-   `setNotifyOnChange(boolean notifyOnChange) -> void`
-   `getGroupView(int groupPosition, boolean isExpanded, View convertView, ViewGroup parent) -> View`
-   `getChildView(int groupPosition, int childPosition, boolean isLastChild, View convertView, ViewGroup parent) -> View`
-   `isChildSelectable(int groupPosition, int childPosition) -> boolean`
-   `getData() -> LuaTable<Integer, LuaTable<String, Object>>`
-   `add(LuaTable<String, Object> item) -> void`
-   `insert(int position, LuaTable<String, Object> item) -> void`
-   `remove(int position) -> void`
-   `getBitmap(LuaContext context, String path) -> Drawable`
-   `run() -> void`

### LuaFileObserver

-   `setOnEventListener(OnEventListener listener) -> void`
-   `onEvent(int event, String path) -> void`

### LuaFragment

-   `setLayout(LuaTable layout) -> void`
-   `setLayout(View layout) -> void`
-   `onCreateView(LayoutInflater inflater, ViewGroup container, Bundle savedInstanceState) -> View`

### LuaMultiAdapter

-   `handleMessage(Message msg) -> void`
-   `getViewTypeCount() -> int`
-   `getItemViewType(int position) -> int`
-   `setAnimation(LuaTable<Integer, LuaFunction<Animation>> animation) -> void`
-   `setAnimationUtil(LuaTable<Integer, LuaFunction<Animation>> animation) -> void`
-   `getCount() -> int`
-   `getItem(int position) -> Object`
-   `getItemId(int position) -> long`
-   `getData() -> LuaTable<Integer, LuaTable<String, Object>>`
-   `add(LuaTable<String, Object> item) -> void`
-   `addAll(LuaTable<Integer, LuaTable<String, Object>> items) -> void`
-   `insert(int position, LuaTable<String, Object> item) -> void`
-   `remove(int position) -> void`
-   `clear() -> void`
-   `setNotifyOnChange(boolean notifyOnChange) -> void`
-   `notifyDataSetChanged() -> void`
-   `run() -> void`
-   `getDropDownView(int position, View convertView, ViewGroup parent) -> View`
-   `setStyle(LuaTable<String, Object> theme) -> void`
-   `getView(int position, View convertView, ViewGroup parent) -> View`
-   `getBitmap(LuaContext context, String path) -> Drawable`

### LuaThread

-   `gc() -> void`
-   `isGc() -> boolean`
-   `__call(Object[] arg) -> Object`
-   `__index(final String key) -> Object`
-   `__index(String key) -> Object`
-   `__newIndex(String key, Object value) -> void`
-   `run() -> void`
-   `call(String func) -> void`
-   `call(String func, Object[] args) -> void`
-   `set(String key, Object value) -> void`
-   `get(String key) -> Object`
-   `quit() -> void`
-   `doAsset(String name, Object... args) -> void`
-   `handleMessage(Message msg) -> void`

### LuaTimer

-   `gc() -> void`
-   `isGc() -> boolean`
-   `start(long delay, long period) -> void`
-   `start(long delay) -> void`
-   `stop() -> void`
-   `setEnabled(boolean enabled) -> void`
-   `isEnabled() -> boolean`
-   `getEnabled() -> boolean`
-   `setPeriod(long period) -> void`
-   `getPeriod() -> long`

### LuaTimerTask

-   `run() -> void`
-   `cancel() -> boolean`
-   `setArg(Object[] arg) -> void`
-   `setArg(LuaObject arg) -> void`
-   `setEnabled(boolean enabled) -> void`
-   `isEnabled() -> boolean`
-   `set(String key, Object value) -> void`
-   `get(String key) -> Object`
-   `doAsset(String name, Object... args) -> void`

### LuaUtil

-   `captureScreen(Activity activity) -> Bitmap`
-   `readAsset(Context context, String name) -> byte[]`
-   `readAll(InputStream inputStream) -> byte[]`
-   `copyFile(String from, String to) -> void`
-   `copyFile(InputStream in, OutputStream out) -> boolean`
-   `copyDir(String from, String to) -> boolean`
-   `copyDir(File from, File to) -> boolean`
-   `rmDir(File dir) -> boolean`
-   `rmDir(File dir, String ext) -> void`
-   `readZip(String zippath, String filepath) -> byte[]`
-   `zip(String sourceFilePath, String zipFileName) -> boolean`
-   `unzip(String zipPath, String destPath) -> boolean`
-   `getFileMD5(String file) -> String`
-   `getResourceFileSize(int resId) -> long`
-   `getFileMD5(File file) -> String`
-   `getFileMD5(InputStream in) -> String`
-   `getResourceFileMd5(int resId) -> String`
-   `getFileSha1(String file) -> String`
-   `getFileSha1(File file) -> String`
-   `getFileSha1(InputStream in) -> String`
-   `getAllName(Context context, String path) -> String[]`
-   `getFileType(String path) -> String`
-   `getFileType(File file) -> String`
-   `getFileType(InputStream inputStream) -> String`
-   `getFileHeader(InputStream inputStream) -> String`
-   `toBlack(String path, float n, int h, int o) -> BitmapDrawable`
-   `getDifferenceValue(String path1, String path2) -> int`
-   `checkPixel(int x, int y, int[][] colors) -> int`

### LuaWebView

-   `onLongClick(View v) -> boolean`
-   `shouldOverrideUrlLoading(WebView view, String url) -> boolean`
-   `shouldInterceptRequest(WebView view, String url) -> WebResourceResponse`
-   `onReceivedSslError(WebView view, final SslErrorHandler handler, SslError error) -> void`
-   `onClick(DialogInterface dialog, int which) -> void`
-   `gc() -> void`
-   `isGc() -> boolean`
-   `setProgressBarEnabled(boolean visibility) -> void`
-   `setProgressBar(ProgressBar pb) -> void`
-   `setDownloadListener(DownloadListener listener) -> void`
-   `setOnDownloadStartListener(final OnDownloadStartListener listener) -> void`
-   `onDownloadStart(String p1, String p2, String p3, String p4, long p5) -> void`
-   `setOnDownloadCompleteListener(OnDownloadCompleteListener listener) -> void`
-   `destroy() -> void`
-   `onKeyDown(int keyCode, KeyEvent event) -> boolean`
-   `setOnKeyListener(View.OnKeyListener l) -> void`
-   `addJSInterface(JsInterface object, String name) -> void`
-   `addJsInterface(JsInterface object, String name) -> void`
-   `setWebViewClient(LuaWebViewClient client) -> void`
-   `openFile(String dir) -> void`
-   `onItemClick(AdapterView<?> p1, View p2, int p3, long p4) -> void`
-   `onReceive(Context p1, Intent p2) -> void`
-   `onDownloadStart(String url, String userAgent, String contentDisposition, String mimetype, long contentLength) -> void`
-   `onClick(DialogInterface p1, int p2) -> void`
-   `execute(String arg) -> String`
-   `callLuaFunction(String name, String arg) -> String`
-   `run() -> void`
-   `doLuaString(String name) -> Object`
-   `log(String name) -> void`
-   `setAdsFilter(LuaFunction<Boolean> filter) -> void`
-   `onPageStarted(WebView view, String url, Bitmap favicon) -> void`
-   `onPageFinished(WebView view, String url) -> void`
-   `onLoadResource(WebView view, String url) -> void`
-   `shouldInterceptRequest(WebView view, WebResourceRequest request) -> WebResourceResponse`
-   `onTooManyRedirects(WebView view, Message cancelMsg, Message continueMsg) -> void`
-   `onReceivedError(WebView view, int errorCode, String description, String failingUrl) -> void`
-   `onFormResubmission(WebView view, Message dontResend, Message resend) -> void`
-   `doUpdateVisitedHistory(WebView view, String url, boolean isReload) -> void`
-   `onProceededAfterSslError(WebView view, SslError error) -> void`
-   `onReceivedClientCertRequest(WebView view, ClientCertRequest handler, String host_and_port) -> void`
-   `onReceivedHttpAuthRequest(WebView view, HttpAuthHandler handler, String host, String realm) -> void`
-   `shouldOverrideKeyEvent(WebView view, KeyEvent event) -> boolean`
-   `onUnhandledKeyEvent(WebView view, KeyEvent event) -> void`
-   `onScaleChanged(WebView view, float oldScale, float newScale) -> void`
-   `onReceivedLoginRequest(WebView view, String realm, String account, String args) -> void`
-   `onJsAlert(WebView view, String url, String message, final JsResult result) -> boolean`
-   `onJsConfirm(WebView view, String url, String message, final JsResult result) -> boolean`
-   `onJsPrompt(WebView view, String url, String message, String defaultValue, final JsPromptResult result) -> boolean`
-   `onCancel(DialogInterface dialog) -> void`
-   `onProgressChanged(WebView view, int newProgress) -> void`
-   `onReceivedTitle(WebView view, String title) -> void`
-   `onReceivedIcon(WebView view, Bitmap icon) -> void`
-   `getDefaultVideoPoster() -> Bitmap`
-   `openFileChooser(ValueCallback<Uri> uploadMsg, String acceptType) -> void`
-   `openFileChooser(ValueCallback<Uri> uploadMsg) -> void`
-   `openFileChooser(ValueCallback<Uri> uploadMsg, String acceptType, String capture) -> void`
-   `setOnReceivedTitleListener(OnReceivedTitleListener listener) -> void`
-   `setOnReceivedIconListener(OnReceivedIconListener listener) -> void`

## 其他 Lua\* 运行时 / Android 组件类

### LuaAccessibilityService

-   `getDensity() -> int`
-   `getWidth() -> int`
-   `getHeight() -> int`
-   `setCallback(AccessibilityServiceCallbacks callback) -> void`
-   `onCreate() -> void`
-   `onAccessibilityEvent(AccessibilityEvent p1) -> void`
-   `onInterrupt() -> void`
-   `onDestroy() -> void`
-   `onConfigurationChanged(Configuration newConfig) -> void`
-   `getInstance() -> LuaAccessibilityService`
-   `getHandler() -> Handler`
-   `isServiceConnected() -> boolean`
-   `isConnected() -> boolean`
-   `click(Point p) -> boolean`
-   `click(int x, int y) -> boolean`
-   `longClick(Point p) -> boolean`
-   `longClick(int x, int y) -> boolean`
-   `press(Point p, int delay) -> boolean`
-   `press(int x, int y, int delay) -> boolean`
-   `swipe(Point p1, Point p2, int delay) -> boolean`
-   `swipe(int x1, int y1, int x2, int y2, int delay) -> boolean`
-   `swipe(Path path, int delay) -> boolean`
-   `postExecute(long time, final String menu, final AccessibilityNodeInfo node, final LuaFunction callback) -> void`
-   `run() -> void`
-   `postExecute(long time, final String menu, final AccessibilityNodeInfo node) -> void`
-   `postClick(long time, final LuaTable buttons) -> void`
-   `postClick(long time, final LuaTable buttons, final LuaFunction callback) -> void`
-   `click(LuaTable buttons) -> boolean`
-   `click(LuaTable buttons, final LuaFunction callback) -> boolean`
-   `onDone(boolean bool, LuaTable bs, String name, int idx) -> void`
-   `loopClick(final LuaTable buttons) -> ClickRunnable`
-   `findAndClick(String[] buttons) -> boolean`
-   `findAndClick(String name) -> boolean`
-   `findNode(String name) -> boolean`
-   `click(String appName, String label, int[] buttons) -> boolean`
-   `startScreenshot() -> void`
-   `startScreenshot(VirtualDisplay.Callback callback) -> void`
-   `getScreenshot() -> Bitmap`
-   `getScreenshot(final LuaFunction listener) -> void`
-   `stopScreenshot() -> void`
-   `execute(String menu, final AccessibilityNodeInfo node) -> boolean`
-   `scrollForward(AccessibilityNodeInfo node) -> boolean`
-   `scrollBackward(AccessibilityNodeInfo node) -> boolean`
-   `performBack() -> void`
-   `performHome() -> void`
-   `performRecents() -> void`
-   `performNotifications() -> void`
-   `performClick(AccessibilityNodeInfo nodeInfo) -> boolean`
-   `performLongClick(AccessibilityNodeInfo node) -> boolean`
-   `clickAncestor(AccessibilityNodeInfo node) -> void`
-   `isClickable(AccessibilityNodeInfo source) -> boolean`
-   `isListView(AccessibilityNodeInfo source) -> boolean`
-   `getText(AccessibilityNodeInfo source) -> String`
-   `getNodeInfoText(AccessibilityNodeInfo source) -> String`
-   `insert(AccessibilityNodeInfo mEditView, CharSequence text) -> boolean`
-   `paste(AccessibilityNodeInfo mEditView, CharSequence text) -> boolean`
-   `paste(AccessibilityNodeInfo mEditView) -> boolean`
-   `paste() -> boolean`
-   `paste(CharSequence text) -> boolean`
-   `copy() -> boolean`
-   `copy(CharSequence t) -> boolean`
-   `appendCopy() -> boolean`
-   `appendCopy(CharSequence t) -> boolean`
-   `setText(String s) -> boolean`
-   `setText(AccessibilityNodeInfo mEditView, String s) -> boolean`
-   `findAndSetText(String name, String s) -> boolean`
-   `getEditText() -> AccessibilityNodeInfo`
-   `getAllEditTextList() -> ArrayList<AccessibilityNodeInfo>`
-   `getEditText(AccessibilityNodeInfo node, ArrayList<AccessibilityNodeInfo> textList) -> void`
-   `getAllText(int minLength) -> String`
-   `getAllTextList() -> ArrayList<String>`
-   `getAllTextList(AccessibilityNodeInfo focus) -> ArrayList<String>`
-   `getFocusView() -> AccessibilityNodeInfo`
-   `getAppName() -> String`
-   `getClassName() -> String`
-   `findAccessibilityNodeInfo(String name) -> AccessibilityNodeInfo`
-   `getActivityName() -> String`
-   `startApp(String appName) -> boolean`
-   `deleteApp(String appName) -> boolean`
-   `installApp(String appName) -> boolean`

### LuaActivity

-   `onCreate(Bundle savedInstanceState) -> void`
-   `setFragment(Fragment fragment) -> void`
-   `onKeyShortcut(int keyCode, KeyEvent event) -> boolean`
-   `regGc(LuaGcable obj) -> void`
-   `getUriForPath(String path) -> Uri`
-   `getUriForFile(File path) -> Uri`
-   `getPathFromUri(Uri uri) -> String`
-   `getFileFromUri(Uri uri) -> File`
-   `initMain() -> void`
-   `getFilePathFromIntent(Intent intent) -> String`
-   `getLuaPath() -> String`
-   `getQuery(String name) -> String`
-   `isDebug() -> boolean`
-   `getArg(int idx) -> Object`
-   `getLuaLpath() -> String`
-   `getLuaCpath() -> String`
-   `getContext() -> Context`
-   `getClassLoaders() -> ArrayList<ClassLoader>`
-   `getLibraries() -> HashMap<String, String>`
-   `getLuaState() -> LuaState`
-   `getDecorView() -> View`
-   `getLuaExtDir() -> String`
-   `getLuaExtDir(String name) -> String`
-   `setLuaExtDir(String dir) -> void`
-   `getLuaDir() -> String`
-   `setLuaDir(String dir) -> void`
-   `unZipAssets(String assetName, String outputDirectory) -> void`
-   `loadApp(String path) -> DexClassLoader`
-   `loadResources(String path) -> void`
-   `getAssets() -> AssetManager`
-   `getLuaResources() -> LuaResources`
-   `getSuperResources() -> Resources`
-   `getResources() -> Resources`
-   `getTheme() -> Resources.Theme`
-   `loadLib(String name) -> Object`
-   `createShortcut(String text, String name) -> void`
-   `isShortcutSupported() -> boolean`
-   `createShortcut(String text, String name, String icon) -> void`
-   `installApk(String path) -> boolean`
-   `shareFile(String path) -> void`
-   `createDocument(String mimeType, String fileName, int requestCode) -> void`
-   `copyToDocumentUri(String sourcePath, Uri targetUri) -> void`
-   `openFileWithExternalApp(String path) -> void`
-   `registerReceiver(LuaBroadcastReceiver receiver, IntentFilter filter) -> Intent`
-   `registerReceiver(LuaBroadcastReceiver.OnReceiveListener ltr, IntentFilter filter) -> Intent`
-   `registerReceiver(IntentFilter filter) -> Intent`
-   `onReceive(Context context, Intent intent) -> void`
-   `onContentChanged() -> void`
-   `getActivity(String name) -> LuaActivity`
-   `onKeyDown(int keyCode, KeyEvent event) -> boolean`
-   `onKeyUp(int keyCode, KeyEvent event) -> boolean`
-   `onKeyLongPress(int keyCode, KeyEvent event) -> boolean`
-   `onTouchEvent(MotionEvent event) -> boolean`
-   `onCreateOptionsMenu(Menu menu) -> boolean`
-   `onOptionsItemSelected(MenuItem item) -> boolean`
-   `getOptionsMenu() -> Menu`
-   `onCreateContextMenu(ContextMenu menu, View v, ContextMenu.ContextMenuInfo menuInfo) -> void`
-   `onContextItemSelected(MenuItem item) -> boolean`
-   `onConfigurationChanged(Configuration newConfig) -> void`
-   `getWidth() -> int`
-   `getHeight() -> int`
-   `getGlobalData() -> Map<String, Object>`
-   `getSharedData(String key) -> Object`
-   `getSharedData(String key, Object def) -> Object`
-   `setSharedData(String key, Object value) -> boolean`
-   `bindService(int flag) -> boolean`
-   `onServiceConnected(ComponentName comp, IBinder binder) -> void`
-   `onServiceDisconnected(ComponentName comp) -> void`
-   `bindService(ServiceConnection conn, int flag) -> boolean`
-   `stopService() -> boolean`
-   `startService() -> ComponentName`
-   `startService(Object[] arg) -> ComponentName`
-   `startService(String path) -> ComponentName`
-   `startService(String path, Object[] arg) -> ComponentName`
-   `newActivity(String path, boolean newDocument) -> void`
-   `newActivity(String path, Object[] arg, boolean newDocument) -> void`
-   `newActivity(int req, String path, boolean newDocument) -> void`
-   `newActivity(String path) -> void`
-   `startProjectActivity(String path) -> void`
-   `newActivity(String path, Object[] arg) -> void`
-   `newActivity(int req, String path) -> void`
-   `newActivity(int req, String path, Object[] arg) -> void`
-   `newActivity(int req, String path, Object[] arg, boolean newDocument) -> void`
-   `newActivity(int req, String path, int in, int out, Object[] arg, boolean newDocument) -> void`
-   `newActivity(String path, int in, int out, boolean newDocument) -> void`
-   `newActivity(String path, int in, int out, Object[] arg, boolean newDocument) -> void`
-   `newActivity(int req, String path, int in, int out, boolean newDocument) -> void`
-   `newActivity(String path, int in, int out) -> void`
-   `newActivity(String path, int in, int out, Object[] arg) -> void`
-   `newActivity(int req, String path, int in, int out) -> void`
-   `newActivity(int req, String path, int in, int out, Object[] arg) -> void`
-   `finish(boolean finishTask) -> void`
-   `newTask(LuaObject func) -> LuaAsyncTask`
-   `newTask(LuaObject func, LuaObject callback) -> LuaAsyncTask`
-   `newTask(LuaObject func, LuaObject update, LuaObject callback) -> LuaAsyncTask`
-   `newThread(LuaObject func) -> LuaThread`
-   `newThread(LuaObject func, Object[] arg) -> LuaThread`
-   `newTimer(LuaObject func) -> LuaTimer`
-   `newTimer(LuaObject func, Object[] arg) -> LuaTimer`
-   `task(long delay, LuaObject func) -> LuaAsyncTask`
-   `task(long delay, Object[] arg, LuaObject func) -> LuaAsyncTask`
-   `task(LuaObject func) -> LuaAsyncTask`
-   `task(LuaObject func, Object[] arg) -> LuaAsyncTask`
-   `task(LuaObject func, Object[] arg, LuaObject callback) -> LuaAsyncTask`
-   `task(LuaObject func, LuaObject update, LuaObject callback) -> LuaAsyncTask`
-   `task(LuaObject func, Object[] arg, LuaObject update, LuaObject callback) -> LuaAsyncTask`
-   `thread(LuaObject func) -> LuaThread`
-   `thread(LuaObject func, Object[] arg) -> LuaThread`
-   `timer(LuaObject func, long period) -> LuaTimer`
-   `timer(LuaObject func, long period, Object[] arg) -> LuaTimer`
-   `timer(LuaObject func, long delay, long period) -> LuaTimer`
-   `timer(LuaObject func, long delay, long period, Object[] arg) -> LuaTimer`
-   `ticker(final LuaObject func, long period) -> Ticker`
-   `onTick() -> void`
-   `loadBitmap(String path) -> Bitmap`
-   `setContentView(String layout) -> void`
-   `setContentView(String layout, LuaObject env) -> void`
-   `setContentView(LuaObject layout) -> void`
-   `setContentView(LuaObject layout, LuaObject env) -> void`
-   `loadWebView(String assetPath) -> void`
-   `result(Object[] data) -> void`
-   `setTitle(CharSequence title) -> void`
-   `sendError(String title, Exception exception) -> void`
-   `showToast(String text) -> void`
-   `canDrawOverlays(Context context, boolean isIntent) -> boolean`
-   `isAccessibilityServiceEnabled(Context context) -> boolean`
-   `resolveLuaEntryPath(String originalPath) -> String`
-   `startScript(String path) -> void`
-   `startScript(String path, String arg) -> void`
-   `stopScript() -> void`
-   `startKeepAliveService() -> void`
-   `sendMsg(String msg) -> void`
-   `runFunc(String funcName, Object... args) -> Object`
-   `runFunc(String funcName) -> Object`
-   `doFile(String filePath, Object[] args) -> Object`
-   `doFile(String filePath) -> Object`
-   `doString(String funcSrc, Object... args) -> Object`
-   `set(String key, Object value) -> void`
-   `call(String func, Object[] args) -> void`
-   `loadDex(String path) -> DexClassLoader`
-   `getLuaPath(String path) -> String`
-   `getLuaPath(String dir, String name) -> String`
-   `getLuaDir(String name) -> String`
-   `getLuaExtPath(String path) -> String`
-   `getLuaExtPath(String dir, String name) -> String`

### LuaActivityX

-   （未提取到 public 方法，请查看 Java 源码）

### LuaAnimation

-   （未提取到 public 方法，请查看 Java 源码）

### LuaApplication

-   `getUriForPath(String path) -> Uri`
-   `getUriForFile(File path) -> Uri`
-   `getPathFromUri(Uri uri) -> String`
-   `getFileFromUri(Uri uri) -> File`
-   `getInstance() -> LuaApplication`
-   `getClassLoaders() -> ArrayList<ClassLoader>`
-   `getLibraries() -> HashMap<String, String>`
-   `regGc(LuaGcable obj) -> void`
-   `getLuaPath() -> String`
-   `getLuaPath(String path) -> String`
-   `getLuaPath(String dir, String name) -> String`
-   `getLuaExtPath(String path) -> String`
-   `getLuaExtPath(String dir, String name) -> String`
-   `getWidth() -> int`
-   `getHeight() -> int`
-   `getLuaDir(String dir) -> String`
-   `getLuaExtDir(String name) -> String`
-   `getLibDir() -> String`
-   `getOdexDir() -> String`
-   `onCreate() -> void`
-   `onActivityResumed(Activity a) -> void`
-   `onActivityDestroyed(Activity a) -> void`
-   `onActivityCreated(Activity a, Bundle b) -> void`
-   `onActivityStarted(Activity a) -> void`
-   `onActivityPaused(Activity a) -> void`
-   `onActivityStopped(Activity a) -> void`
-   `onActivitySaveInstanceState(Activity a, Bundle b) -> void`
-   `genLuaLpathByDir(String dir) -> String`
-   `call(String name, Object[] args) -> void`
-   `set(String name, Object object) -> void`
-   `getGlobalData() -> HashMap<String, Object>`
-   `getSharedData(String key) -> Object`
-   `getSharedData(String key, Object def) -> Object`
-   `setSharedData(String key, Object value) -> boolean`
-   `get(String name) -> Object`
-   `getLuaDir() -> String`
-   `getMdDir() -> String`
-   `getLuaExtDir() -> String`
-   `getLuaLpath() -> String`
-   `getLuaCpath() -> String`
-   `getContext() -> Context`
-   `getLuaState() -> LuaState`
-   `doFile(String path, Object[] arg) -> Object`
-   `sendMsg(String msg) -> void`
-   `sendError(String title, Exception msg) -> void`
-   `getCurrentActivity() -> Activity`
-   `showGlobalDialog(String title, String message) -> void`

### LuaAssetLoader

-   `execute() -> int`
-   `readAsset(String name) -> byte[]`

### LuaBroadcastReceiver

-   `onReceive(Context context, Intent intent) -> void`

### LuaCameraView

-   `surfaceDestroyed(SurfaceHolder holder) -> void`
-   `surfaceCreated(SurfaceHolder holder) -> void`
-   `surfaceChanged(SurfaceHolder holder, int format, int width, int height) -> void`

### LuaClient

-   `start(String dstName, int dstPort) -> boolean`
-   `stop() -> boolean`
-   `setOnReadLineListener(OnReadLineListener listener) -> void`
-   `gc() -> void`
-   `isGc() -> boolean`
-   `write(String text) -> boolean`
-   `flush() -> boolean`
-   `newLine() -> boolean`
-   `run() -> void`
-   `close() -> boolean`

### LuaContentObserver

-   `onChange(boolean selfChange, Uri uri) -> void`
-   `setOnChangeListener(OnChangeListener listener) -> void`
-   `gc() -> void`
-   `isGc() -> boolean`

### LuaDexClassLoader

-   `getDexPath() -> String`

### LuaDexLoader

-   `getInstance() -> LuaDexLoader`
-   `getTheme() -> Resources.Theme`
-   `getClassLoaders() -> ArrayList<ClassLoader>`
-   `loadApp(String pkg) -> LuaDexClassLoader`
-   `loadLibs(String luaDir) -> void`
-   `getLibraries() -> HashMap<String, String>`
-   `loadDex(String path) -> DexClassLoader`
-   `loadResources(String path) -> void`
-   `getAssets() -> AssetManager`
-   `getResources() -> Resources`

### LuaDialog

-   `setButton(CharSequence text) -> void`
-   `setButton1(CharSequence text) -> void`
-   `setButton2(CharSequence text) -> void`
-   `setButton3(CharSequence text) -> void`
-   `setPosButton(CharSequence text) -> void`
-   `setNegButton(CharSequence text) -> void`
-   `setNeuButton(CharSequence text) -> void`
-   `setOkButton(CharSequence text) -> void`
-   `setCancelButton(CharSequence text) -> void`
-   `setOnClickListener(LuaDialog.OnClickListener listener) -> void`
-   `setPositiveButton(CharSequence text, DialogInterface.OnClickListener listener) -> void`
-   `setNegativeButton(CharSequence text, DialogInterface.OnClickListener listener) -> void`
-   `setNeutralButton(CharSequence text, DialogInterface.OnClickListener listener) -> void`
-   `getTitle() -> String`
-   `setTitle(CharSequence title) -> void`
-   `getMessage() -> String`
-   `setMessage(CharSequence message) -> void`
-   `setIcon(Drawable icon) -> void`
-   `getView() -> View`
-   `setView(View view) -> void`
-   `setItems(String[] items) -> void`
-   `setAdapter(ListAdapter adp) -> void`
-   `setSingleChoiceItems(CharSequence[] items) -> void`
-   `setSingleChoiceItems(CharSequence[] items, int checkedItem) -> void`
-   `setMultiChoiceItems(CharSequence[] items) -> void`
-   `setMultiChoiceItems(CharSequence[] items, int[] checkedItems) -> void`
-   `getListView() -> ListView`
-   `setOnItemClickListener(final AdapterView.OnItemClickListener listener) -> void`
-   `setOnItemLongClickListener(final AdapterView.OnItemLongClickListener listener) -> void`
-   `setOnItemSelectedListener(final AdapterView.OnItemSelectedListener listener) -> void`
-   `setOnCancelListener(DialogInterface.OnCancelListener listener) -> void`
-   `setOnDismissListener(DialogInterface.OnDismissListener listener) -> void`
-   `show() -> void`
-   `hide() -> void`
-   `isShowing() -> boolean`
-   `onClick(DialogInterface dialog, int which) -> void`
-   `close() -> void`
-   `dismiss() -> void`

### LuaEngine

-   `handleMessage(Message msg) -> void`
-   `execute() -> int`
-   `getL() -> LuaState`
-   `setHandler(Handler handler) -> void`
-   `runFunc(String funcName, Object... args) -> Object`
-   `doFile(String filePath) -> Object`
-   `doString(String funcSrc, Object... args) -> Object`
-   `doFile(String filePath, Object... args) -> Object`
-   `doBytes(byte[] bytes, Object... args) -> Object`
-   `sendMsg(String msg) -> void`
-   `handleDefaultMessage(Message msg) -> void`
-   `get(String key) -> Object`
-   `call(String func) -> void`
-   `call(String func, Object[] args) -> void`
-   `set(String key, Object value) -> void`
-   `push(int what, String s) -> void`
-   `push(int what, String s, Object[] args) -> void`

### LuaPreferenceFragment

-   `onCreate(Bundle savedInstanceState) -> void`
-   `setPreference(LuaTable<Integer, LuaTable> preferences) -> void`
-   `setOnPreferenceChangeListener(Preference.OnPreferenceChangeListener listener) -> void`
-   `setOnPreferenceClickListener(Preference.OnPreferenceClickListener listener) -> void`
-   `onPreferenceChange(Preference preference, Object newValue) -> boolean`
-   `onPreferenceClick(Preference preference) -> boolean`

### LuaPrint

-   `execute() -> int`

### LuaResources

-   `setText(int id, String text) -> void`
-   `setString(int id, String text) -> void`
-   `setTextArray(int id, String[] text) -> void`
-   `setStringArray(int id, String[] text) -> void`
-   `setIntArray(int id, int[] arr) -> void`
-   `setBoolean(int id, Boolean bool) -> void`
-   `setDrawable(int id, Drawable drawable) -> void`
-   `setColor(int id, int color) -> void`
-   `setFont(int id, Typeface font) -> void`
-   `getText(int id) -> CharSequence`
-   `getText(int id, CharSequence def) -> CharSequence`
-   `getDrawable(int id) -> Drawable`
-   `getDrawable(int id, Theme theme) -> Drawable`
-   `getColor(int id) -> int`
-   `__call(Object... arg) -> Object`
-   `put(String key, Object value) -> int`
-   `get(String key) -> Object`
-   `__index(String key) -> Object`
-   `__newIndex(String key, Object value) -> void`
-   `setSuperResources(Resources superRes) -> void`
-   `getBoolean(int id) -> boolean`
-   `getTextArray(int id) -> CharSequence[]`
-   `getColorStateList(int id, Theme theme) -> ColorStateList`
-   `getConfiguration() -> Configuration`
-   `getDisplayMetrics() -> DisplayMetrics`
-   `getDimension(int id) -> float`
-   `getFraction(int id, int base, int pbase) -> float`
-   `getDimensionPixelOffset(int id) -> int`
-   `getDimensionPixelSize(int id) -> int`
-   `getIdentifier(String name, String defType, String defPackage) -> int`
-   `getInteger(int id) -> int`
-   `getColorStateList(int id) -> ColorStateList`
-   `getDrawableForDensity(int id, int density) -> Drawable`
-   `getColor(int id, Theme theme) -> int`
-   `getIntArray(int id) -> int[]`
-   `getMovie(int id) -> Movie`
-   `getResourceEntryName(int resid) -> String`
-   `getResourceName(int resid) -> String`
-   `getResourcePackageName(int resid) -> String`
-   `getResourceTypeName(int resid) -> String`
-   `getString(int id) -> String`
-   `getString(int id, Object... formatArgs) -> String`
-   `getStringArray(int id) -> String[]`
-   `getFont(int id) -> Typeface`
-   `getValue(int id, TypedValue outValue, boolean resolveRefs) -> void`
-   `getValue(String name, TypedValue outValue, boolean resolveRefs) -> void`
-   `getAnimation(int id) -> XmlResourceParser`
-   `getValueForDensity(int id, int density, TypedValue outValue, boolean resolveRefs) -> void`
-   `getLayout(int id) -> XmlResourceParser`
-   `getXml(int id) -> XmlResourceParser`
-   `getQuantityText(int id, int quantity) -> CharSequence`
-   `getDrawableForDensity(int id, int density, @Nullable Theme theme) -> Drawable`
-   `getQuantityString(int id, int quantity) -> String`
-   `getQuantityString(int id, int quantity, Object... formatArgs) -> String`
-   `openRawResourceFd(int id) -> AssetFileDescriptor`
-   `openRawResource(int id) -> InputStream`
-   `openRawResource(int id, TypedValue value) -> InputStream`
-   `obtainAttributes(AttributeSet set, int[] attrs) -> TypedArray`
-   `obtainTypedArray(int id) -> TypedArray`
-   `parseBundleExtra(String tagName, AttributeSet attrs, Bundle outBundle) -> void`
-   `parseBundleExtras(XmlResourceParser parser, Bundle outBundle) -> void`

### LuaRunnable

-   `gc() -> void`
-   `isGc() -> boolean`
-   `__call(Object[] arg) -> Object`
-   `__index(final String key) -> Object`
-   `__index(String key) -> Object`
-   `__newIndex(String key, Object value) -> void`
-   `run() -> void`
-   `call(String func) -> void`
-   `call(String func, Object[] args) -> void`
-   `set(String key, Object value) -> void`
-   `get(String key) -> Object`
-   `quit() -> void`
-   `push(int what, String s) -> void`
-   `push(int what, String s, Object[] args) -> void`
-   `doAsset(String name, Object... args) -> void`
-   `handleMessage(Message msg) -> void`

### LuaServer

-   `start(int port) -> boolean`
-   `stop() -> boolean`
-   `setOnReadLineListener(OnReadLineListener listener) -> void`
-   `gc() -> void`
-   `isGc() -> boolean`
-   `run() -> void`
-   `write(String text) -> boolean`
-   `flush() -> boolean`
-   `newLine() -> boolean`
-   `close() -> boolean`

### LuaService

-   `getService() -> LuaService`
-   `loadResources(String path) -> void`
-   `getAssets() -> AssetManager`
-   `getLuaResources() -> LuaResources`
-   `getSuperResources() -> Resources`
-   `getResources() -> Resources`
-   `registerReceiver(LuaBroadcastReceiver receiver, IntentFilter filter) -> Intent`
-   `registerReceiver(LuaBroadcastReceiver.OnReceiveListener ltr, IntentFilter filter) -> Intent`
-   `registerReceiver(IntentFilter filter) -> Intent`
-   `onReceive(Context context, Intent intent) -> void`
-   `regGc(LuaGcable obj) -> void`
-   `getLuaPath() -> String`
-   `setLuaExtDir(String dir) -> void`
-   `getLuaDir() -> String`
-   `getLuaExtDir() -> String`
-   `getLuaLpath() -> String`
-   `getLuaCpath() -> String`
-   `getContext() -> Context`
-   `getClassLoaders() -> ArrayList<ClassLoader>`
-   `getLibraries() -> HashMap<String, String>`
-   `getLuaState() -> LuaState`
-   `getBinder() -> LuaBinder`
-   `setBinder(LuaBinder mBinder) -> void`
-   `onBind(Intent p1) -> IBinder`
-   `onCreate() -> void`
-   `onStartCommand(Intent intent, int flags, int startId) -> int`
-   `onUnbind(Intent intent) -> boolean`
-   `onDestroy() -> void`
-   `newTask(LuaObject func) -> LuaAsyncTask`
-   `newTask(LuaObject func, LuaObject callback) -> LuaAsyncTask`
-   `newTask(LuaObject func, LuaObject update, LuaObject callback) -> LuaAsyncTask`
-   `newThread(LuaObject func) -> LuaThread`
-   `newThread(LuaObject func, Object[] arg) -> LuaThread`
-   `newTimer(LuaObject func) -> LuaTimer`
-   `newTimer(LuaObject func, Object[] arg) -> LuaTimer`
-   `task(long delay, LuaObject func) -> LuaAsyncTask`
-   `task(long delay, Object[] arg, LuaObject func) -> LuaAsyncTask`
-   `task(LuaObject func) -> LuaAsyncTask`
-   `task(LuaObject func, Object[] arg) -> LuaAsyncTask`
-   `task(LuaObject func, Object[] arg, LuaObject callback) -> LuaAsyncTask`
-   `task(LuaObject func, LuaObject update, LuaObject callback) -> LuaAsyncTask`
-   `task(LuaObject func, Object[] arg, LuaObject update, LuaObject callback) -> LuaAsyncTask`
-   `thread(LuaObject func) -> LuaThread`
-   `thread(LuaObject func, Object[] arg) -> LuaThread`
-   `timer(LuaObject func, long period) -> LuaTimer`
-   `timer(LuaObject func, long period, Object[] arg) -> LuaTimer`
-   `timer(LuaObject func, long delay, long period) -> LuaTimer`
-   `timer(LuaObject func, long delay, long period, Object[] arg) -> LuaTimer`
-   `ticker(final LuaObject func, long period) -> Ticker`
-   `onTick() -> void`
-   `getWidth() -> int`
-   `getHeight() -> int`
-   `getGlobalData() -> Map`
-   `getSharedData(String key) -> Object`
-   `getSharedData(String key, Object def) -> Object`
-   `setSharedData(String key, Object value) -> boolean`
-   `doFile(String filePath) -> Object`
-   `sendMsg(String msg) -> void`
-   `sendError(String title, Exception msg) -> void`
-   `loadLib(String name) -> Object`
-   `showToast(String text) -> void`
-   `runFunc(String funcName, Object... args) -> Object`
-   `runFunc(String funcName) -> Object`
-   `doFile(String filePath, Object[] args) -> Object`
-   `doString(String funcSrc, Object... args) -> Object`
-   `set(String key, Object value) -> void`
-   `call(String func, Object[] args) -> void`
-   `loadDex(String path) -> DexClassLoader`
-   `getLuaPath(String path) -> String`
-   `getLuaPath(String dir, String name) -> String`
-   `getLuaDir(String name) -> String`
-   `getLuaExtDir(String name) -> String`
-   `getLuaExtPath(String path) -> String`
-   `getLuaExtPath(String dir, String name) -> String`
