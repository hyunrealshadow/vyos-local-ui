import { Fragment, type KeyboardEvent, type ReactNode } from 'react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@unrealshadow/ui-kit/components/dropdown-menu';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@unrealshadow/ui-kit/components/table';
import { Skeleton } from '@unrealshadow/ui-kit/components/skeleton';
import { useIsMobile } from '@/hooks/useMediaQuery';
import { SortTriangles } from './SortTriangles';

export type SortDir = 'asc' | 'desc';

export interface ResponsiveSortState<F extends string> {
  field: F;
  dir: SortDir;
}

export function cycleSort<F extends string>(
  prev: ResponsiveSortState<F> | null,
  field: F,
): ResponsiveSortState<F> | null {
  if (!prev || prev.field !== field) return { field, dir: 'asc' };
  if (prev.dir === 'asc') return { field, dir: 'desc' };
  return null;
}

export interface ResponsiveSortOption<F extends string> {
  field: F;
  dir: SortDir;
  label: string;
}

export interface ResponsiveColumn<T, F extends string = string> {
  id: string;
  header: ReactNode;
  mobileLabel?: ReactNode;
  sortField?: F;
  headerClassName?: string;
  cellClassName?: string;
  cell: (row: T) => ReactNode;
  mobileCell?: (row: T) => ReactNode;
  mobileAlign?: 'center' | 'start';
  hideOnMobile?: boolean;
}

export interface ResponsiveTableProps<T, F extends string = string> {
  data: T[];
  columns: Array<ResponsiveColumn<T, F>>;
  getRowKey: (row: T) => string;
  sort?: ResponsiveSortState<F> | null;
  onSortColumn?: (field: F) => void;
  sortOptions?: Array<ResponsiveSortOption<F>>;
  onSortChange?: (sort: ResponsiveSortState<F> | null) => void;
  sortingLabel?: string;
  defaultSortLabel?: string;
  mobileResults?: ReactNode;
  mobileToolbarExtra?: ReactNode;
  onRowClick?: (row: T) => void;
  actions?: (row: T) => ReactNode;
  actionsColumnClassName?: string;
  actionsAriaLabel?: string;
  minTableWidthClass?: string;
  hasSubRows?: (row: T) => boolean;
  renderSubRows?: (row: T, ctx: { isZebra: boolean; rowBg: string }) => ReactNode;
  mobileCardHeader?: (row: T) => ReactNode;
  renderMobileCard?: (row: T) => ReactNode;
  rowClassName?: (row: T) => string;
  loading?: boolean;
  loadingRows?: number;
}

export function ResponsiveTable<T, F extends string = string>({
  data,
  columns,
  getRowKey,
  sort,
  onSortColumn,
  sortOptions,
  onSortChange,
  sortingLabel,
  defaultSortLabel = 'Default',
  mobileResults,
  mobileToolbarExtra,
  onRowClick,
  actions,
  actionsColumnClassName = 'w-[48px]',
  actionsAriaLabel = 'Actions',
  minTableWidthClass = 'min-w-[680px]',
  hasSubRows,
  renderSubRows,
  mobileCardHeader,
  renderMobileCard,
  rowClassName,
  loading = false,
  loadingRows = 3,
}: ResponsiveTableProps<T, F>) {
  const isMobile = useIsMobile();

  const handleInteractiveKeyDown = (e: KeyboardEvent, action: () => void) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const target = e.target as HTMLElement | null;
    if (target && target !== e.currentTarget && target.closest('button, a, input, select, textarea')) {
      return;
    }
    e.preventDefault();
    action();
  };

  if (isMobile) {
    if (loading) {
      return (
        <div className="flex flex-col">
          {mobileResults && <div className="pb-4">{mobileResults}</div>}
          <div className="flex flex-col gap-3">
            {Array.from({ length: loadingRows }, (_, idx) => (
              <Skeleton key={idx} className="h-[104px] w-full rounded-[6px]" />
            ))}
          </div>
        </div>
      );
    }

    const sortValue = sort ? `${sort.field}:${sort.dir}` : '__default__';
    const currentSortLabel =
      sort && sortOptions
        ? sortOptions.find((o) => o.field === sort.field && o.dir === sort.dir)?.label ??
          defaultSortLabel
        : defaultSortLabel;
    const showToolbar = Boolean(mobileResults || mobileToolbarExtra || (sortOptions && onSortChange));
    const mobileColumns = columns.filter((col) => !col.hideOnMobile);

    return (
      <div className="flex flex-col">
        {showToolbar && (
          <div className="flex items-center justify-between gap-2 pb-4">
            {mobileResults}

            <div className="ml-auto flex shrink-0 items-center gap-3">
              {mobileToolbarExtra}

              {sortOptions && onSortChange && (
                <DropdownMenu>
                  <DropdownMenuTrigger
                    aria-label={
                      sortingLabel ? `${sortingLabel} ${currentSortLabel}` : currentSortLabel
                    }
                    className="inline-flex cursor-pointer items-center gap-2 rounded-[4px] font-sans text-[14px] font-medium leading-[16px] tracking-[-0.04em] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101]"
                  >
                    {sortingLabel && (
                      <span className="text-[#A3AEB3] dark:text-[#676D7C]">
                        {sortingLabel}
                      </span>
                    )}
                    <span className="text-[#676D7C] dark:text-[#D5E0E7]">
                      {currentSortLabel}
                    </span>
                    <svg
                      width="8"
                      height="4"
                      viewBox="0 0 8 4"
                      fill="none"
                      aria-hidden="true"
                      className="shrink-0"
                    >
                      <path d="M4 4L8 0H0L4 4Z" fill="#676D7C" />
                    </svg>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    align="end"
                    sideOffset={6}
                    className="w-[170px] rounded-[4px] border border-[#D5E0E7] bg-white px-0 py-2 shadow-[var(--vyos-shadow-dropdown)] ring-0 dark:border-[#454852] dark:bg-[#303237]"
                  >
                    <DropdownMenuRadioGroup
                      value={sortValue}
                      onValueChange={(val) => {
                        if (val === '__default__') {
                          onSortChange(null);
                          return;
                        }
                        const [field, dir] = val.split(':') as [F, SortDir];
                        onSortChange({ field, dir });
                      }}
                    >
                      <DropdownMenuRadioItem
                        value="__default__"
                        className={`h-[34px] cursor-pointer rounded-none px-[18px] font-sans text-[14px] font-medium tracking-[-0.04em] text-[#676D7C] focus:bg-[#F3F5F8] dark:text-[#D5E0E7] dark:focus:bg-[#F3F5F8]/10 [&>span]:hidden ${
                          sortValue === '__default__' ? 'bg-[#F3F5F8] dark:bg-[#F3F5F8]/10' : ''
                        }`}
                      >
                        {defaultSortLabel}
                      </DropdownMenuRadioItem>
                      {sortOptions.map((opt) => {
                        const val = `${opt.field}:${opt.dir}`;
                        const active = val === sortValue;
                        return (
                          <DropdownMenuRadioItem
                            key={val}
                            value={val}
                            className={`h-[34px] cursor-pointer rounded-none px-[18px] font-sans text-[14px] font-medium tracking-[-0.04em] text-[#676D7C] focus:bg-[#F3F5F8] dark:text-[#D5E0E7] dark:focus:bg-[#F3F5F8]/10 [&>span]:hidden ${
                              active ? 'bg-[#F3F5F8] dark:bg-[#F3F5F8]/10' : ''
                            }`}
                          >
                            {opt.label}
                          </DropdownMenuRadioItem>
                        );
                      })}
                    </DropdownMenuRadioGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>
          </div>
        )}

        <div className="flex flex-col gap-[10px]">
          {data.map((row) => {
            const key = getRowKey(row);
            if (renderMobileCard) {
              return <Fragment key={key}>{renderMobileCard(row)}</Fragment>;
            }

            return (
              <div
                key={key}
                role={onRowClick ? 'button' : undefined}
                tabIndex={onRowClick ? 0 : undefined}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                onKeyDown={
                  onRowClick
                    ? (e) => handleInteractiveKeyDown(e, () => onRowClick(row))
                    : undefined
                }
                className={`flex flex-col gap-1.5 rounded-[6px] bg-[#F6F8FA] p-4 dark:bg-[#303237]/50 ${
                  onRowClick
                    ? 'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#FF9101]'
                    : ''
                }`}
              >
                {(mobileCardHeader || actions) && (
                  <div className="flex min-h-[28px] items-center justify-between">
                    <div className="flex min-w-0 items-center gap-2">
                      {mobileCardHeader?.(row)}
                    </div>
                    {actions && (
                      <div className="flex shrink-0 items-center gap-1.5">
                        {actions(row)}
                      </div>
                    )}
                  </div>
                )}

                {mobileColumns.map((col) => {
                  const isStart = col.mobileAlign === 'start';
                  return (
                    <div
                      key={col.id}
                      className={`flex min-h-[26px] justify-between gap-3 ${
                        isStart ? 'items-start pt-0.5' : 'items-center'
                      }`}
                    >
                      <span
                        className={`shrink-0 font-sans text-[14px] font-normal tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3] ${
                          isStart ? 'leading-6' : ''
                        }`}
                      >
                        {col.mobileLabel ?? col.header}:
                      </span>
                      <div className="flex min-w-0 justify-end text-right">
                        {col.mobileCell ? col.mobileCell(row) : col.cell(row)}
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <Table className={`${minTableWidthClass} border-collapse text-left`}>
      <TableHeader className="bg-transparent [&_tr]:border-0">
        <TableRow className="h-[40px] border-0 hover:bg-transparent">
          {columns.map((col, idx) => {
            const isFirst = idx === 0;
            const isSortable = Boolean(col.sortField && onSortColumn);
            const isActive = Boolean(isSortable && sort && sort.field === col.sortField);
            return (
              <TableHead
                key={col.id}
                aria-sort={
                  isSortable
                    ? isActive
                      ? sort?.dir === 'asc'
                        ? 'ascending'
                        : 'descending'
                      : 'none'
                    : undefined
                }
                className={`h-[40px] whitespace-normal py-0 font-normal ${
                  isFirst ? 'pl-4 pr-2 lg:pl-6' : 'px-2'
                } ${col.headerClassName ?? ''}`}
              >
                {isSortable && col.sortField ? (
                  loading ? (
                    <span className="inline-flex items-center gap-0.5 font-sans text-[14px] font-medium leading-[20px] tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]">
                      <span>{col.header}</span>
                      <SortTriangles active={false} dir="asc" />
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onSortColumn?.(col.sortField!)}
                      className="inline-flex cursor-pointer items-center gap-0.5 rounded-[2px] font-sans text-[14px] font-medium leading-[20px] tracking-[-0.04em] text-[#676D7C] transition-colors hover:text-[#303237] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] dark:text-[#A3AEB3] dark:hover:text-white"
                    >
                      <span>{col.header}</span>
                      <SortTriangles active={isActive} dir={sort?.dir ?? 'asc'} />
                    </button>
                  )
                ) : (
                  <span className="inline-flex items-center font-sans text-[14px] font-medium leading-[20px] tracking-[-0.04em] text-[#676D7C] dark:text-[#A3AEB3]">
                    {col.header}
                  </span>
                )}
              </TableHead>
            );
          })}
          {actions && (
            <TableHead
              className={`h-[40px] py-0 pr-3 text-right ${actionsColumnClassName}`}
              aria-label={actionsAriaLabel}
            />
          )}
        </TableRow>
      </TableHeader>

      <TableBody className="[&_tr:last-child]:border-0">
        {loading ? (
          <TableRow className="border-0 hover:bg-transparent">
            <TableCell colSpan={columns.length + (actions ? 1 : 0)} className="p-0">
              <div className="flex flex-col gap-1">
                {Array.from({ length: loadingRows }, (_, idx) => (
                  <Skeleton key={idx} className="h-[38px] w-full rounded-[4px]" />
                ))}
              </div>
            </TableCell>
          </TableRow>
        ) : (
          data.map((row, idx) => {
          const key = getRowKey(row);
          const isZebra = idx % 2 === 0;
          const rowBg = isZebra
            ? 'bg-[#F6F8FA] dark:bg-[#303237]/50'
            : 'bg-white dark:bg-transparent';
          const expandedSubRows = Boolean(hasSubRows?.(row));

          return (
            <Fragment key={key}>
              <TableRow
                tabIndex={onRowClick ? 0 : undefined}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                onKeyDown={
                  onRowClick
                    ? (e) => handleInteractiveKeyDown(e, () => onRowClick(row))
                    : undefined
                }
                className={`h-[40px] border-0 transition-colors hover:bg-[#FFF5DB]/45 dark:hover:bg-[#4D371F]/30 ${rowBg} ${
                  onRowClick
                    ? 'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#FF9101]'
                    : ''
                } ${rowClassName?.(row) ?? ''}`}
              >
                {columns.map((col, colIdx) => {
                  const isFirst = colIdx === 0;
                  const isLast = !actions && colIdx === columns.length - 1;
                  const cornerClass = [
                    isFirst ? (expandedSubRows ? 'rounded-tl-[4px]' : 'rounded-l-[4px]') : '',
                    isLast ? (expandedSubRows ? 'rounded-tr-[4px]' : 'rounded-r-[4px]') : '',
                  ]
                    .filter(Boolean)
                    .join(' ');

                  return (
                    <TableCell
                      key={col.id}
                      className={`whitespace-normal py-2 ${
                        isFirst ? 'pl-4 pr-2 lg:pl-6' : 'px-2'
                      } ${cornerClass} ${col.cellClassName ?? ''}`}
                    >
                      {col.cell(row)}
                    </TableCell>
                  );
                })}

                {actions && (
                  <TableCell
                    className={`py-2 pr-3 text-right ${actionsColumnClassName} ${
                      expandedSubRows ? 'rounded-tr-[4px]' : 'rounded-r-[4px]'
                    }`}
                  >
                    <div className="inline-flex items-center gap-1.5">
                      {actions(row)}
                    </div>
                  </TableCell>
                )}
              </TableRow>

              {renderSubRows?.(row, { isZebra, rowBg })}
            </Fragment>
          );
          })
        )}
      </TableBody>
    </Table>
  );
}
