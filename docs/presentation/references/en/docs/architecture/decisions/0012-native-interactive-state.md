# 0012 Native interactive state and style ownership

Switch uses React Native's native control. Its recipe projects track and thumb foreground colors through native props, while the app owns its Boolean value. Checkbox and Radio use the themed Pressable and expose controlled state and native accessibility roles. Press events remain native, and the app updates the selected value.

IconButton reuses Button activation, accessibility and loading behavior. SearchInput reuses the SDK TextInput and provides its clear action through the trailing accessory. SearchInput forwards the Native input ref. Clearing controlled input requests a new value, and clearing uncontrolled input calls the native clear method and reports the change.

The recipes use the optional Native lookup introduced for the foundation tier. The adapter reports unsupported Switch track or thumb properties. Neither the schema version nor the runtime dependency set changes. [Native interactive components](../../components/native-interactive.md)
