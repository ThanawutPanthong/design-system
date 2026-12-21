// The change list since the previous Release, or from main in a preview. When CATALOG_CHANGES_FILE is set,
// .storybook/main.ts swaps this file for that JSON, which describeDesignChanges in scripts/design-changes.ts writes.
// The type repeats DesignChangeReport from there, because the app may not import scripts/.
type TextPart = string | { readonly code: string };
export type DesignChangeReport =
  | { readonly message: string }
  | { readonly sections: readonly { readonly title: string; readonly lines: readonly (readonly TextPart[])[] }[] };

const designChanges: DesignChangeReport | undefined = undefined;
export default designChanges;
