interface IApiResponse<T> {
  status: string;
  message: string;
  statusCode: number;
  data?: T;
}

interface IErrorResponse {
  status: string;
  message: string;
  statusCode: number;
  error: string | Error | unknown;
}

interface IErrorResponseWithErrorField {
  status: string;
  error: string;
  statusCode: number;
  data: Record<string, unknown>;
}

interface IPaginatedResponse<T> {
  status: string;
  message: string;
  statusCode: number;
  data: {
    records: T[];
    totalRecords: number;
    perPage: number;
    totalPages: number;
    currentPage: number;
    pagingCounter: number;
    hasPrevious: boolean;
    hasNext: boolean;
    prev: number | null;
    next: number | null;
    recordShown: number;
  };
}

interface IPermissionObject {
  document: string;
  permissions: string[];
}

interface IPaginatedResponseWithPermissions<T> {
  status: string;
  message: string;
  statusCode: number;
  data: {
    records: T[];
    permissions: IPermissionObject;
    totalRecords: number;
    perPage: number;
    totalPages: number;
    currentPage: number;
    pagingCounter: number;
    hasPrevious: boolean;
    hasNext: boolean;
    prev: number | null;
    next: number | null;
    recordShown: number;
  };
}

/**
 * Creates a success response object.a
 * @param statusCode - The HTTP status code.
 * @param message - The success message.
 * @param data - Optional data to include in the response.
 * @returns An object representing the success response.
 */
const success = <T>(message: string, statusCode: number, data?: T): IApiResponse<T> => ({
  status: 'success',
  message,
  statusCode,
  data,
});

/**
 * Creates an error response object.
 * @param statusCode - The HTTP status code.
 * @param message - The error message.
 * @param error - The error details.
 * @returns An object representing the error response.
 */
const apiError = (
  message: string,
  statusCode: number,
  error?: string | Error | unknown
): IErrorResponse => ({
  status: 'error',
  message,
  statusCode,
  error,
});

const apiErrorWithErrorField = (
  message: string,
  statusCode: number,
  error: unknown
): IErrorResponseWithErrorField => ({
  status: 'error',
  error:
    typeof error === 'string'
      ? error
      : error instanceof Error
        ? error.message
        : String(error || message),
  statusCode,
  data: {},
});

/**
 * Creates a paginated response object for list endpoints with sorting and filtering.
 * @param records - Array of records to return
 * @param totalRecords - Total number of records in the database
 * @param currentPage - Current page number (1-indexed)
 * @param perPage - Number of records per page
 * @param message - Success message
 * @param statusCode - HTTP status code (default: 200)
 * @returns A paginated response object
 */
const paginatedSuccess = <T>(
  records: T[],
  totalRecords: number,
  currentPage: number,
  perPage: number,
  message: string,
  statusCode: number = 200
): IPaginatedResponse<T> => {
  const totalPages = Math.ceil(totalRecords / perPage);
  const hasPrevious = currentPage > 1;
  const hasNext = currentPage < totalPages;
  const prev = hasPrevious ? currentPage - 1 : null;
  const next = hasNext ? currentPage + 1 : null;
  const pagingCounter = (currentPage - 1) * perPage + 1;
  const recordShown = records.length;

  return {
    status: 'success',
    message,
    statusCode,
    data: {
      records,
      totalRecords,
      perPage,
      totalPages,
      currentPage,
      pagingCounter,
      hasPrevious,
      hasNext,
      prev,
      next,
      recordShown,
    },
  };
};

/**
 * Creates a paginated response object with permissions for list endpoints.
 * @param records - Array of records to return
 * @param permissions - Permission object containing document type and permissions array
 * @param totalRecords - Total number of records in the database
 * @param currentPage - Current page number (1-indexed)
 * @param perPage - Number of records per page
 * @param message - Success message
 * @param statusCode - HTTP status code (default: 200)
 * @returns A paginated response object with permissions at data level
 */
const paginatedSuccessWithPermissions = <T>(
  records: T[],
  permissions: IPermissionObject,
  totalRecords: number,
  currentPage: number,
  perPage: number,
  message: string,
  statusCode: number = 200
): IPaginatedResponseWithPermissions<T> => {
  const totalPages = Math.ceil(totalRecords / perPage);
  const hasPrevious = currentPage > 1;
  const hasNext = currentPage < totalPages;
  const prev = hasPrevious ? currentPage - 1 : null;
  const next = hasNext ? currentPage + 1 : null;
  const pagingCounter = (currentPage - 1) * perPage + 1;
  const recordShown = records.length;

  return {
    status: 'success',
    message,
    statusCode,
    data: {
      records,
      permissions,
      totalRecords,
      perPage,
      totalPages,
      currentPage,
      pagingCounter,
      hasPrevious,
      hasNext,
      prev,
      next,
      recordShown,
    },
  };
};

export {
  apiError,
  apiErrorWithErrorField,
  paginatedSuccess,
  paginatedSuccessWithPermissions,
  success,
};

export type {
  IApiResponse,
  IErrorResponse,
  IErrorResponseWithErrorField,
  IPaginatedResponse,
  IPaginatedResponseWithPermissions,
  IPermissionObject,
};
