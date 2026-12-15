import { escapeRegex } from '../../../utils/stringHelpers.js';
import { Request } from 'express';

/**
 * Interface for pagination and sorting options
 */
export interface IPaginationOptions {
  page: number;
  perPage: number;
  sortBy: string;
  sortOrder: 1 | -1;
}


export interface ISearchConfig {
  fields?: string[];
  searchValue?: string;
}


export interface IPaginationData<T> {
  records: T[];
  totalRecords: number;
  perPage: number;
  totalPages: number;
  currentPage: number;
}

export class PaginationHelper {

  private static readonly DEFAULTS = {
    page: 1,
    perPage: 10,
    sortBy: 'createdAt',
    sortOrder: -1 as 1 | -1,
  };


  private static validatePage(page: number): number {
    return page < 1 ? 1 : page;
  }


  private static validatePerPage(perPage: number): number {
    const maxPerPage = 100;
    return perPage < 1 ? this.DEFAULTS.perPage : perPage > maxPerPage ? maxPerPage : perPage;
  }

  private static readonly SORT_FIELD_PATTERN =
    /^[A-Za-z_][A-Za-z0-9_]*(\.[A-Za-z_][A-Za-z0-9_]*)*$/;

  /** Sorting by a hidden field leaks its ordering (e.g. binary-searching a reset code). */
  private static readonly SENSITIVE_SORT_FIELD = /password|otp|token|secret|hash|salt|key/i;

  /** Returns a safe plain field path, or null so the caller's default applies. */
  private static sanitizeSortBy(raw: unknown): string | null {
    if (typeof raw !== 'string') return null;
    const field = raw.trim();
    if (!field || field.length > 64) return null;
    if (!this.SORT_FIELD_PATTERN.test(field)) return null;
    if (this.SENSITIVE_SORT_FIELD.test(field)) return null;
    return field;
  }

  /**
   * Parses query parameters from Express request
   * @param req - Express request object
   * @param defaultSortBy - Default field to sort by
   * @returns IPaginationOptions object
   */
  static parsePaginationParams(
    req: Request,
    defaultSortBy: string = 'createdAt'
  ): IPaginationOptions {
    const page = this.validatePage(parseInt(req.query.page as string) || this.DEFAULTS.page);
    const perPage = this.validatePerPage(
      parseInt(req.query.perPage as string) ||
        parseInt(req.query.limit as string) ||
        this.DEFAULTS.perPage
    );
    const sortBy = this.sanitizeSortBy(req.query.sortBy) ?? defaultSortBy;
    const sortOrder =
      (req.query.sortOrder as string)?.toLowerCase() === 'asc' ? (1 as const) : (-1 as const);

    return {
      page,
      perPage,
      sortBy,
      sortOrder,
    };
  }

  /**
   * Builds MongoDB filter object with search functionality
   * @param searchValue - Search query string
   * @param searchFields - Fields to search in (e.g., ['name', 'description'])
   * @returns MongoDB filter object
   */
  static buildSearchFilter(
    searchValue: string,
    searchFields: string[] = ['name']
  ): Record<string, unknown> {
    if (!searchValue || searchValue.trim() === '') {
      return {};
    }

    const trimmedSearch = escapeRegex(searchValue.trim());

    // If only one search field, use simple regex
    if (searchFields.length === 1) {
      return {
        [searchFields[0]]: { $regex: trimmedSearch, $options: 'i' },
      };
    }

    // If multiple search fields, use $or operator
    return {
      $or: searchFields.map(field => ({
        [field]: { $regex: trimmedSearch, $options: 'i' },
      })),
    };
  }

  /**
   * Athlete list search: match name always; match email only when set (so no-email athletes still list and match by name).
   */
  static buildAthleteSearchFilter(searchValue?: string): Record<string, unknown> {
    if (!searchValue || searchValue.trim() === '') {
      return {};
    }
    const trimmedSearch = escapeRegex(searchValue.trim());
    const regex = { $regex: trimmedSearch, $options: 'i' };
    return {
      $or: [
        { name: regex },
        {
          $and: [{ email: { $type: 'string' } }, { email: { $ne: '' } }, { email: regex }],
        },
      ],
    };
  }

  /**
   * Combines multiple filters into a single MongoDB query filter
   * @param filters - Array of filter objects to combine
   * @returns Combined MongoDB filter
   */
  static combineFilters(...filters: Record<string, unknown>[]): Record<string, unknown> {
    const combinedFilters = filters.filter(f => Object.keys(f).length > 0);

    if (combinedFilters.length === 0) {
      return {};
    }

    if (combinedFilters.length === 1) {
      return combinedFilters[0];
    }

    // Use $and to combine multiple filters
    return {
      $and: combinedFilters,
    };
  }

  /**
   * Builds MongoDB sort object
   * @param sortBy - Field to sort by
   * @param sortOrder - Sort order (1 for ascending, -1 for descending)
   * @returns MongoDB sort object
   */
  static buildSort(sortBy: string, sortOrder: 1 | -1 = -1): Record<string, 1 | -1> {
    return {
      [sortBy]: sortOrder,
    };
  }

  /**
   * Calculates pagination metadata
   * @param totalRecords - Total number of records
   * @param currentPage - Current page number
   * @param perPage - Items per page
   * @returns Object with pagination metadata
   */
  static calculatePaginationMeta(totalRecords: number, currentPage: number, perPage: number) {
    const totalPages = Math.ceil(totalRecords / perPage);
    const hasPrevious = currentPage > 1;
    const hasNext = currentPage < totalPages;
    const prev = hasPrevious ? currentPage - 1 : null;
    const next = hasNext ? currentPage + 1 : null;
    const pagingCounter = (currentPage - 1) * perPage + 1;

    return {
      totalPages,
      hasPrevious,
      hasNext,
      prev,
      next,
      pagingCounter,
    };
  }

  /**
   * Advanced filter builder for complex queries
   * Supports multiple filter types: search, exact match, range, etc.
   * @param filters - Object with filter specifications
   * @returns MongoDB filter query
   */
  static buildAdvancedFilter(filters: Record<string, unknown>): Record<string, unknown> {
    const mongoFilter: Record<string, unknown> = {};

    for (const [key, value] of Object.entries(filters)) {
      if (value === null || value === undefined || value === '') {
        continue;
      }

      mongoFilter[key] = value;
    }

    return mongoFilter;
  }
}

/** MyStriide list repositories — paginated domain result before DTO mapping. */
export interface IPaginatedResponse<T> {
  data: T[];
  meta: {
    totalItems: number;
    perPage: number;
    totalPages: number;
    page: number;
    hasPrevPage: boolean;
    hasNextPage: boolean;
  };
}

export type PaginatedResponseDto<T> = IPaginatedResponse<T>;

export function toPaginatedDto<T, R>(
  result: IPaginatedResponse<T>,
  map: (item: T) => R
): IPaginatedResponse<R> {
  return {
    data: result.data.map(map),
    meta: result.meta,
  };
}

export function buildPaginationMeta<T>(result: IPaginatedResponse<T>) {
  return result.meta;
}
