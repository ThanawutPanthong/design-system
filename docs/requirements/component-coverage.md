# Component coverage

The first Web slice verifies dedicated mappings for Button and TextField on MUI 9.6.0. The Native SDK implements all ten foundation exports and seven interactive controls. Device verification and broader Web and Native tiers remain open.

## Web

Every supported `@mui/material` component remains directly available to consumers. Track availability, global theme application, partial mapping, and fully mapped and tested status independently.

| Category | Spec priority inventory |
| --- | --- |
| Layout | Box, Stack, Container, Grid |
| Actions | Button, ButtonGroup, IconButton, FAB |
| Inputs | TextField, Input, Select, Autocomplete |
| Selection | Checkbox, Radio, Switch, Slider, Rating |
| Display | Typography, Avatar, Badge, Chip, Divider |
| Surfaces | Paper, Card, Accordion, AppBar |
| Feedback | Alert, Progress, Skeleton, Snackbar |
| Overlay | Dialog, Modal, Popover, Tooltip |
| Navigation | Tabs, Menu, Drawer, Breadcrumbs, Pagination, Stepper |
| Data display | List, Table and related components |

See the [pinned MUI export inventory](mui-inventory.md) and the [Web slot, variant and state mappings](../adapters/mui.md#recipe-coverage). MUI X and other separately distributed components require approval.

## Native

| Tier | Spec target inventory |
| --- | --- |
| Foundation | View, Text, Pressable, Image, ScrollView, Stack, Horizontal Stack, Vertical Stack, Spacer, Divider |
| Interactive | Button, IconButton, TextInput, Switch, Checkbox, Radio, SearchInput, appropriate touchables |
| Display and feedback | Card, Avatar, Badge, Chip, ActivityIndicator, ProgressBar, Skeleton, Alert or inline notification, EmptyState |
| Overlay and navigation | Modal, Dialog, BottomSheet, Tooltip, Tabs, SegmentedControl, Snackbar or Toast |
| Advanced | Select, Slider, Autocomplete, DatePicker, TimePicker, advanced lists, organizational components |

Track implementation and iOS/Android verification separately. The first-release scope and advanced third-party dependencies still need an owner decision.

| Implemented foundation group | Classification | Evidence |
| --- | --- | --- |
| View, Text, Pressable, Image, ScrollView | Themed Native primitives | Recipe projection, Native props and callbacks, refs where supported, style precedence and theme behavior covered in automated tests |
| Stack, HorizontalStack, VerticalStack, Spacer, Divider | Layout helpers composed on Native View | Axis, spacing and style override cases covered in automated tests |

| Implemented interactive group | Classification | Evidence |
| --- | --- | --- |
| Button, IconButton, Checkbox, Radio | Composed on Native Pressable | Press, disabled, loading, selection and mixed-state behavior as applicable |
| TextInput, SearchInput | Themed Native text input and search composition | Native refs, controlled and uncontrolled input, and clear behavior |
| Switch | Themed Native primitive | Controlled value, track and thumb colors, native callbacks and disabled state |

Both tiers are included in the production Expo exports. Native device interaction and accessibility evidence remains pending. [Foundation API](../components/native-foundation.md) · [Interactive API](../components/native-interactive.md)

In the React Native 0.85.3 slice, TextInput wraps a Native primitive and Button is composed on Pressable. View, Text, Pressable, Image, ScrollView, Switch, ActivityIndicator and Modal retain their upstream availability. DrawerLayoutAndroid and InputAccessoryView are platform-specific upstream controls. Native APIs such as AccessibilityInfo, Appearance, Keyboard and StyleSheet remain utilities. Evaluate advanced controls individually before selecting optional dependencies. [React Native Core inventory](https://reactnative.dev/docs/0.85/components-and-apis)

## Playground feature coverage

| Playground | Inventory in use | Try it |
| --- | --- | --- |
| React and Vite | All 130 entries in the [pinned MUI inventory](mui-inventory.md), including slots and startup infrastructure | Open the default or Ember Arcade entry. Browse and save games, book a cabinet with a player pass, and sort, page or inspect scores. The default entry also has a contact draft and confirmation flow. |
| React Native and Expo | All 17 implemented SDK components | Issue a player pass, add an email to the invite list, and search, filter or change the layout of saved games. |

## First vertical slice

| Recipe | Web target | Native target | Key evidence |
| --- | --- | --- | --- |
| Button | MuiButton | [Pressable-based Button](../components/native-button.md) | Shared appearance/size/intent values, light/dark, disabled/loading activation, pressed and applicable focus states, consumer override, callback once |
| TextInput | MuiTextField and documented input, label and helper slots | [Themed React Native TextInput](../components/native-text-input.md) | Focus plus error, read-only vs disabled, controlled/uncontrolled values, secure and multiline input, ref, focus/blur, accessibility and overrides |

Coverage records must include slot, variant, state, platform limitations, and evidence. Component completion requires typed public props, correct native behavior where applicable, documented examples and verified styles and accessibility.
