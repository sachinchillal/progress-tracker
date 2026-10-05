/** A unique identifier (could be UUID, ULID, etc.) */
export type Id = number;

/** Common audit metadata (optional) */
export interface AuditInfo {
  createdAt: number; // ISO date string
  updatedAt: number; // ISO date string
}

/** Folder entity: can contain subfolders and items */
export interface Folder extends AuditInfo {
  id: Id;
  name: string;

  /** Optional description or notes about the folder */
  description: string;

  /** Nested subfolders */
  children: Folder[];

  /** Items directly under this folder */
  items: Item[];

  /** Optional parent link for convenience (avoid cycles in JSON if needed) */
  parentId?: Id;

  /** Arbitrary metadata specific to this folder */
  // custom?: Record<string, unknown>;
}

/** Base shape for all items */
export interface BaseItem extends AuditInfo {
  id: Id;

  /** Human-friendly name for the item */
  name: string;

  /**
   * Arbitrary dynamic properties for this item.
   * Use this for per-item schema extensions (e.g., "placeholder", "regex", "currency", etc.)
   */
  custom?: Record<string, unknown>;

  /** Optional link to the containing folder (helpful in flat storage) */
  folderId: Id;
}

/** Text input (single line) */
// export interface TextItem extends BaseItem {
//   kind: "text";
//   value?: string; // current value
//   required?: boolean;
//   maxLength?: number;
// }

// /** Multiline text (textarea) */
// export interface TextAreaItem extends BaseItem {
//   kind: "textarea";
//   value?: string;
//   required?: boolean;
//   maxLength?: number;
// }

/** Checkbox (boolean) */
export interface CheckboxItem extends BaseItem {
  kind: "checkbox";
  value: boolean;
}

/** Number input */
export interface NumberItem extends BaseItem {
  kind: "number";
  value?: number;
  required?: boolean;
  min?: number;
  max?: number;
  step?: number;
}

/** Date input (ISO string) */
// export interface DateItem extends BaseItem {
//   kind: "date";
//   value?: string; // e.g., "2026-02-03"
//   required?: boolean;
// }

// /** Select (single choice) */
// export interface SelectItem extends BaseItem {
//   kind: "select";
//   value?: string; // selected option value
//   required?: boolean;
//   options: Array<{ value: string; label: string }>;
// }

// /** Tags / multi-select */
// export interface TagsItem extends BaseItem {
//   kind: "tags";
//   value?: string[]; // selected option values
//   required?: boolean;
//   options?: Array<{ value: string; label: string }>;
// }

/** Union of all supported item kinds */
export type Item =
  | CheckboxItem
  | NumberItem;

/** Root model: you can store a forest (multiple roots) if needed */
export interface Repository {
  roots: Folder[];
}