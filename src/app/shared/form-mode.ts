export enum FormMode {
  CREATE = 'CREATE',
  UPDATE = 'UPDATE',
}

export interface HasUnsavedChanges {
  hasUnsavedChanges(): boolean;
}
