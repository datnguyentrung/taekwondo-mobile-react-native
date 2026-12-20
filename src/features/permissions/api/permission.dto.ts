export type PermissionAction =
  | 'CREATE'
  | 'UPDATE'
  | 'READ'
  | 'DELETE'
  | 'APPROVE'
  | (string & {});

export type PermissionClassification =
  | 'BUSINESS'
  | 'INTERNAL'
  | 'PLATFORM_ONLY'
  | 'SENSITIVE'
  | (string & {});

export interface PermissionCreateRequest {
  code: string;
  model: string;
  action: PermissionAction;
  description: string;
}

export type PermissionUpdateRequest = PermissionCreateRequest;

export interface PermissionResponse {
  permissionId: number;
  code: string;
  model: string;
  action: PermissionAction;
  description: string;
}

export interface PermissionSimpleResponse {
  permissionId: number;
  code: string;
  model: string;
  action: PermissionAction;
}

export interface PermissionCatalogItem {
  permissionId: number;
  code: string;
  model: string;
  action: PermissionAction;
  label: string;
  description?: string | null;
  category: string;
  categoryLabel: string;
  categoryOrder: number;
  modelLabel: string;
  modelDescription?: string | null;
  modelOrder: number;
  displayOrder: number;
  classification: PermissionClassification;
  assignable: boolean;
  requires: string[];
  recommended?: string[];
}

export interface PermissionListParams {
  page?: number;
  size?: number;
  sort?: string | string[];
}
