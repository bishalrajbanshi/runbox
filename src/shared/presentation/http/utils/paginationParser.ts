export type PaginationOptions = {
  page: number;
  limit: number;
  sort?: Record<string, 1 | -1>;
  search?: string;
};

export class PaginationParser {
  static parse(query: Record<string, unknown>): PaginationOptions {
    const page = Math.max(1, Number.parseInt(String(query.page ?? 1), 10) || 1);
    const limit = Math.min(
      100,
      Math.max(1, Number.parseInt(String(query.limit ?? query.perPage ?? 10), 10) || 10)
    );
    const search = typeof query.search === 'string' ? query.search : undefined;

    let sort: Record<string, 1 | -1> | undefined;
    if (typeof query.sortBy === 'string' && query.sortBy.trim()) {
      const order =
        String(query.sortOrder ?? 'desc').toLowerCase() === 'asc' ? (1 as const) : (-1 as const);
      sort = { [query.sortBy.trim()]: order };
    }

    return { page, limit, sort, search };
  }
}
