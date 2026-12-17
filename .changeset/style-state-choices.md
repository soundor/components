---
'@soundor/components': minor
---

SegmentedControl, Select, DropdownMenu and ContextMenu, and SelectableList take slot styles as functions of their state. A segment, a menu row, a Select's option and a list item or action are each styled for their own state, with a segment's `value`: `SegmentState` and `SegmentedControlState`, `SelectState` and `SelectOptionState`, `MenuItemState`, `SelectableListItemState` and `SelectableListActionState`. A SelectableList's `styles.action` now reaches its action buttons; only the theme's did.
