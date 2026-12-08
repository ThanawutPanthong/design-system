# 0011 Optional Native foundation recipes

The foundation components use React Native View, Text, Pressable, Image and ScrollView. Each configured slot has a fixed native style category. ScrollView uses independent viewport and content styles. Consumer styles retain final precedence, and Pressable keeps the native press lifecycle and callback state.

Use optional recipe lookup for the foundation exports so configurations created before these recipes can still build and run. Keep strict recipe lookup for the public `useDesignRecipe` hook. Stack retains its structural direction when the recipe is missing. Divider can fall back to the existing semantic border token. Spacer uses spacing dimensions directly, with orientation supplied by its layout prop.

The reference and template add the Native recipes using the existing schema. Unsupported MUI projections remain visible as optional capability diagnostics. [Foundation API](../../components/native-foundation.md)
