// The change list since the previous Release, or from main in a preview. The catalog build swaps this file for the
// JSON that describeDesignChanges in scripts/design-changes.ts writes; pnpm dev:figma has no previous Release, so it
// has none.
// The type repeats DesignChangeReport from there, because the app may not import scripts/.
type TextPart = string | { readonly code: string };
export type DesignChangeReport =
  | { readonly message: string }
  | { readonly sections: readonly { readonly title: string; readonly lines: readonly (readonly TextPart[])[] }[] };

const designChanges: DesignChangeReport | undefined = undefined;
export default designChanges;
