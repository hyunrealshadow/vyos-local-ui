import { useMemo, useState } from 'react';
import { ChevronUp, Info, MoreVertical, Power, PowerOff, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Sheet, SheetContent, SheetTitle } from '@unrealshadow/ui-kit/components/sheet';
import { TableCell, TableRow } from '@unrealshadow/ui-kit/components/table';
import type { NetworkInterfaceCategory, NetworkInterfaceItem } from '@/api/types';
import { InfoIcon } from '@/components/common/InfoIcon';
import { InterfaceTypeIcon } from '@/components/common/InterfaceTypeIcon';
import { formatCounter } from '@/components/vrf/utils';
import {
  ActionTooltip,
  ConfirmAction,
  MenuActionItem,
  ResponsiveTable,
  StatusDot,
  cycleSort,
  type ResponsiveColumn,
} from '@/components/vyos';
import {
  INTERFACE_MOBILE_SORT_OPTIONS,
  sortInterfaces,
  type InterfaceSortField,
  type InterfaceSortState,
} from './utils';

interface InterfacesTableViewProps {
  items: NetworkInterfaceItem[];
  selectedName: string | null;
  mutatingName: string | null;
  sortBySection?: Partial<Record<NetworkInterfaceCategory, InterfaceSortState | null>>;
  onSortSectionChange?: (
    category: NetworkInterfaceCategory,
    next: InterfaceSortState | null,
  ) => void;
  onMoreInfo: (item: NetworkInterfaceItem) => void;
  onToggleInterface: (item: NetworkInterfaceItem) => void;
  loading?: boolean;
}

const SECTION_ORDER: Array<{
  category: NetworkInterfaceCategory;
  titleKey: string;
}> = [
  { category: 'interface', titleKey: 'interfaces.sections.interfaces' },
  { category: 'bond', titleKey: 'interfaces.sections.bonds' },
  { category: 'bridge', titleKey: 'interfaces.sections.bridges' },
];

export function InterfacesTableView({
  items,
  selectedName,
  mutatingName,
  sortBySection: controlledSortBySection,
  onSortSectionChange,
  onMoreInfo,
  onToggleInterface,
  loading = false,
}: InterfacesTableViewProps) {
  const { t } = useTranslation();
  const [localSortBySection, setLocalSortBySection] = useState<
    Partial<Record<NetworkInterfaceCategory, InterfaceSortState | null>>
  >({});
  const sortBySection = controlledSortBySection ?? localSortBySection;
  const setSectionSort = (
    category: NetworkInterfaceCategory,
    next: InterfaceSortState | null,
  ) => {
    if (onSortSectionChange) onSortSectionChange(category, next);
    else setLocalSortBySection((prev) => ({ ...prev, [category]: next }));
  };
  const [expandedRows, setExpandedRows] = useState<Record<string, boolean>>({});
  const [mobileMenuItem, setMobileMenuItem] = useState<NetworkInterfaceItem | null>(null);

  const sortOptions = useMemo(
    () =>
      INTERFACE_MOBILE_SORT_OPTIONS.map((opt) => ({
        field: opt.field,
        dir: opt.dir,
        label: t(opt.labelKey),
      })),
    [t],
  );

  const canToggle = (item: NetworkInterfaceItem) =>
    Boolean(item.configType && item.name !== 'lo');

  const columns = useMemo<Array<ResponsiveColumn<NetworkInterfaceItem, InterfaceSortField>>>(
    () => [
      {
        id: 'name',
        header: t('interfaces.columns.name'),
        sortField: 'name',
        headerClassName: 'w-[24%]',
        cellClassName: 'w-[24%]',
        cell: (item) => (
          <div className="flex min-w-0 items-center gap-3">
            <InterfaceTypeIcon
              name={item.name}
              configType={item.configType}
              category={item.category}
              muted={!item.active}
              className="size-5 shrink-0"
            />
            <span className="truncate font-sans text-[14px] font-medium leading-[20px] tracking-[-0.04em] text-[#303237] dark:text-[#F3F5F8]">
              {item.name}
            </span>
          </div>
        ),
      },
      {
        id: 'status',
        header: t('interfaces.columns.status'),
        sortField: 'status',
        headerClassName: 'w-[12%]',
        cellClassName: 'w-[12%]',
        cell: (item) => (
          <div className="flex items-center gap-2">
            <StatusDot
              status={item.active ? 'active' : 'disabled'}
              size="md"
              bordered={false}
            />
            <span className="font-sans text-[14px] font-medium leading-[20px] tracking-[-0.04em] text-[#303237] dark:text-[#F3F5F8]">
              {item.active
                ? t('interfaces.status.active')
                : t('interfaces.status.inactive')}
            </span>
          </div>
        ),
      },
      {
        id: 'address',
        header: t('interfaces.columns.address'),
        headerClassName: 'w-[26%]',
        cellClassName: 'w-[26%]',
        cell: (item) => {
          const primary = item.addresses[0];
          const extra = Math.max(0, item.addresses.length - 1);
          if (!primary) {
            return (
              <span className="font-sans text-[14px] font-medium text-[#A3AEB3] dark:text-[#676D7C]">
                —
              </span>
            );
          }
          return (
            <div className="flex min-w-0 items-center gap-1.5">
              <span className="truncate font-sans text-[14px] font-medium leading-[20px] tracking-[-0.04em] text-[#303237] dark:text-[#F3F5F8]">
                {primary}
              </span>
              {extra > 0 &&
                (expandedRows[item.name] ? (
                  <ActionTooltip side="top" content={t('interfaces.collapseAddresses')}>
                    <button
                      type="button"
                      aria-expanded={true}
                      aria-label={t('interfaces.collapseAddresses')}
                      onClick={(e) => {
                        e.stopPropagation();
                        setExpandedRows((prev) => ({
                          ...prev,
                          [item.name]: false,
                        }));
                      }}
                      className="inline-flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-[4px] text-[#676D7C] transition-colors hover:bg-[#F3F5F8] hover:text-[#FF9101] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] dark:text-[#A3AEB3] dark:hover:bg-[#303237] dark:hover:text-[#FF9101]"
                    >
                      <ChevronUp className="size-3.5" />
                    </button>
                  </ActionTooltip>
                ) : (
                  <ActionTooltip
                    side="top"
                    content={
                      <div className="flex flex-col gap-0.5 text-left font-mono text-[12px]">
                        {item.addresses.map((addr) => (
                          <span key={addr}>{addr}</span>
                        ))}
                      </div>
                    }
                  >
                    <button
                      type="button"
                      aria-expanded={false}
                      onClick={(e) => {
                        e.stopPropagation();
                        setExpandedRows((prev) => ({
                          ...prev,
                          [item.name]: true,
                        }));
                      }}
                      className="inline-flex h-[16px] shrink-0 cursor-pointer items-center rounded-[2px] bg-[#A3AEB3] px-1.5 font-sans text-[11px] font-semibold leading-none text-white transition-colors hover:bg-[#FF9101] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] dark:bg-[#A3AEB3] dark:text-[#202027] dark:hover:bg-[#FF9101] dark:hover:text-white"
                    >
                      +{extra}
                    </button>
                  </ActionTooltip>
                ))}
            </div>
          );
        },
      },
      {
        id: 'in',
        header: t('interfaces.columns.in'),
        sortField: 'in',
        headerClassName: 'w-[12%]',
        cellClassName: 'w-[12%]',
        cell: (item) => (
          <span className="font-sans text-[14px] font-medium leading-[20px] tracking-[-0.04em] text-[#303237] dark:text-[#F3F5F8]">
            {formatCounter(item.rxBytes)}
          </span>
        ),
      },
      {
        id: 'out',
        header: t('interfaces.columns.out'),
        sortField: 'out',
        headerClassName: 'w-[12%]',
        cellClassName: 'w-[12%]',
        cell: (item) => (
          <span className="font-sans text-[14px] font-medium leading-[20px] tracking-[-0.04em] text-[#303237] dark:text-[#F3F5F8]">
            {formatCounter(item.txBytes)}
          </span>
        ),
      },
      {
        id: 'error',
        header: t('interfaces.columns.error'),
        sortField: 'error',
        headerClassName: 'w-[8%]',
        cellClassName: 'w-[8%]',
        cell: (item) =>
          item.errors > 0 ? (
            <div className="inline-flex items-center gap-1.5">
              <span className="font-sans text-[14px] font-medium leading-[20px] tracking-[-0.04em] text-[#F65555]">
                {formatCounter(item.errors)}
              </span>
              <ActionTooltip
                side="top"
                content={t('interfaces.errorsBreakdown', {
                  rx: formatCounter(item.rxErrors),
                  tx: formatCounter(item.txErrors),
                })}
              >
                <button
                  type="button"
                  onClick={(e) => e.stopPropagation()}
                  aria-label={t('interfaces.columns.error')}
                  className="inline-flex size-4 cursor-help items-center justify-center rounded-full text-[#F65555] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101]"
                >
                  <InfoIcon className="size-3.5" />
                </button>
              </ActionTooltip>
            </div>
          ) : (
            <span className="font-sans text-[14px] font-medium leading-[20px] tracking-[-0.04em] text-[#303237] dark:text-[#F3F5F8]">
              0
            </span>
          ),
      },
    ],
    [t, expandedRows],
  );

  return (
    <div className="flex flex-col gap-7">
      {SECTION_ORDER.map(({ category, titleKey }) => {
        const groupItems = items.filter((item) => item.category === category);
        if (!loading && groupItems.length === 0) return null;
        const sort = sortBySection[category] ?? null;
        const sortedItems = sortInterfaces(groupItems, sort);

        return (
          <section key={category} className="flex flex-col gap-2">
            <h2 className="hidden font-heading text-[18px] font-semibold leading-[21px] tracking-[-0.03em] text-[#303237] md:block dark:text-white">
              {t(titleKey)}
            </h2>

            <ResponsiveTable
              loading={loading}
              data={sortedItems}
              columns={columns}
              getRowKey={(item) => item.name}
              sort={sort}
              onSortColumn={(field) =>
                setSectionSort(category, cycleSort(sort, field))
              }
              sortOptions={sortOptions}
              onSortChange={(next) => setSectionSort(category, next)}
              sortingLabel={t('vrf.sortingLabel')}
              defaultSortLabel={t('common.sortDefault')}
              mobileResults={
                <h2 className="font-heading text-[18px] font-semibold leading-[21px] tracking-[-0.03em] text-[#303237] dark:text-white">
                  {t(titleKey)}
                </h2>
              }
              hasSubRows={(item) =>
                Boolean(expandedRows[item.name] && item.addresses.length > 1)
              }
              renderSubRows={(item, { rowBg }) =>
                item.addresses.slice(1).map((addr) => (
                  <TableRow
                    key={`${item.name}:${addr}`}
                    className={`h-[40px] border-0 border-t border-[#F3F5F8] hover:bg-transparent dark:border-[#303237] ${rowBg}`}
                  >
                    <TableCell className="py-0 pl-4 pr-2 lg:pl-6" />
                    <TableCell className="px-2 py-0" />
                    <TableCell className="px-2 py-0">
                      <span className="truncate font-sans text-[14px] font-medium leading-[20px] tracking-[-0.04em] text-[#303237] dark:text-[#F3F5F8]">
                        {addr}
                      </span>
                    </TableCell>
                    <TableCell className="px-2 py-0" />
                    <TableCell className="px-2 py-0" />
                    <TableCell className="px-2 py-0" />
                    <TableCell className="py-0 pr-3" />
                  </TableRow>
                ))
              }
              onRowClick={onMoreInfo}
              rowClassName={(item) =>
                selectedName === item.name
                  ? 'ring-1 ring-inset ring-[#FF9101]'
                  : 'hover:bg-white hover:ring-1 hover:ring-inset hover:ring-[#FF9101] dark:hover:bg-[#303237] dark:hover:ring-[#FF9101]'
              }
              actionsColumnClassName="w-[76px]"
              actions={(item) => {
                const busy = mutatingName === item.name;
                return (
                  <>
                    <ActionTooltip content={t('interfaces.actions.detailedInfo')} side="top">
                      <button
                        type="button"
                        aria-label={t('interfaces.actions.detailedInfo')}
                        onClick={() => onMoreInfo(item)}
                        className={`flex size-6 cursor-pointer items-center justify-center rounded-[4px] transition-colors hover:bg-[#F3F5F8] hover:text-[#FF9101] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] dark:hover:bg-[#303237] dark:hover:text-[#FF9101] ${
                          selectedName === item.name
                            ? 'text-[#FF9101]'
                            : 'text-[#A3AEB3] dark:text-[#676D7C]'
                        }`}
                      >
                        <InfoIcon className="size-4" />
                      </button>
                    </ActionTooltip>

                    {canToggle(item) && (
                      <ConfirmAction
                        message={t(
                          item.adminDisabled
                            ? 'interfaces.confirm.activateMessage'
                            : 'interfaces.confirm.deactivateMessage',
                          { name: item.name },
                        )}
                        confirmLabel={
                          item.adminDisabled
                            ? t('interfaces.actions.activate')
                            : t('interfaces.actions.deactivate')
                        }
                        cancelLabel={t('vrf.actions.cancel')}
                        confirmTone={item.adminDisabled ? 'success' : 'danger'}
                        ariaLabel={
                          item.adminDisabled
                            ? t('interfaces.actions.activateInterface')
                            : t('interfaces.actions.deactivateInterface')
                        }
                        tooltip={
                          item.adminDisabled
                            ? t('interfaces.actions.activate')
                            : t('interfaces.actions.deactivate')
                        }
                        disabled={busy}
                        onConfirm={() => onToggleInterface(item)}
                      >
                        {item.adminDisabled ? (
                          <Power className="size-4" />
                        ) : (
                          <PowerOff className="size-4" />
                        )}
                      </ConfirmAction>
                    )}
                  </>
                );
              }}
              renderMobileCard={(item) => {
                const primary = item.addresses[0];
                const extra = Math.max(0, item.addresses.length - 1);
                return (
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => onMoreInfo(item)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onMoreInfo(item);
                      }
                    }}
                    className={`flex min-h-[80px] cursor-pointer flex-col justify-between gap-2 rounded-[6px] bg-[#F6F8FA] p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#FF9101] dark:bg-[#303237]/50 ${
                      selectedName === item.name ? 'ring-1 ring-[#FF9101]' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <InterfaceTypeIcon
                          name={item.name}
                          configType={item.configType}
                          category={item.category}
                          muted={!item.active}
                          className="size-5 shrink-0"
                        />
                        <span className="truncate font-sans text-[14px] font-medium tracking-[-0.04em] text-[#303237] dark:text-white">
                          {item.name}
                        </span>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <div className="flex items-center gap-1.5">
                          <StatusDot
                            status={item.active ? 'active' : 'disabled'}
                            size="md"
                            bordered={false}
                          />
                          <span className="font-sans text-[13px] font-medium text-[#303237] dark:text-[#F3F5F8]">
                            {item.active
                              ? t('interfaces.status.active')
                              : t('interfaces.status.inactive')}
                          </span>
                        </div>
                        <button
                          type="button"
                          aria-label={t('interfaces.actions.moreInfo')}
                          onClick={(e) => {
                            e.stopPropagation();
                            setMobileMenuItem(item);
                          }}
                          className="flex size-6 cursor-pointer items-center justify-center rounded-[4px] text-[#676D7C] hover:bg-[#E7ECF1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9101] dark:text-[#A3AEB3] dark:hover:bg-[#3C3F47]"
                        >
                          <MoreVertical className="size-4" />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 font-sans">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <span className="truncate text-[16px] font-semibold leading-[20px] tracking-[-0.04em] text-[#202027] dark:text-white">
                          {primary ?? '—'}
                        </span>
                        {extra > 0 && (
                          <span className="inline-flex h-[16px] shrink-0 items-center rounded-[2px] bg-[#A3AEB3] px-1.5 text-[11px] font-semibold leading-none text-white dark:bg-[#A3AEB3] dark:text-[#202027]">
                            +{extra}
                          </span>
                        )}
                      </div>
                      <span className="shrink-0 whitespace-nowrap">
                        <span
                          className={`text-[16px] font-semibold leading-[20px] tracking-[-0.04em] ${
                            item.errors > 0
                              ? 'text-[#F65555]'
                              : 'text-[#202027] dark:text-white'
                          }`}
                        >
                          {formatCounter(item.errors)}
                        </span>{' '}
                        <span
                          className={`text-[14px] font-medium leading-[20px] tracking-[-0.04em] ${
                            item.errors > 0
                              ? 'text-[#F65555]'
                              : 'text-[#676D7C] dark:text-[#A3AEB3]'
                          }`}
                        >
                          {t('interfaces.errorsSuffix')}
                        </span>
                      </span>
                    </div>
                  </div>
                );
              }}
            />
          </section>
        );
      })}

      {/* Mobile Context Menu Bottom Sheet */}
      <Sheet
        open={Boolean(mobileMenuItem)}
        onOpenChange={(open) => {
          if (!open) setMobileMenuItem(null);
        }}
      >
        <SheetContent
          side="bottom"
          showCloseButton={false}
          className="flex flex-col gap-0 rounded-t-[8px] border-t border-[#D5E0E7] bg-white p-0 dark:border-[#676D7C]/30 dark:bg-[#202027]"
        >
          {mobileMenuItem && (
            <>
              <SheetTitle className="sr-only">{mobileMenuItem.name}</SheetTitle>
              <div className="flex flex-col py-1.5">
                <MenuActionItem
                  density="sheet"
                  tone="default"
                  icon={<Info strokeWidth={1.75} />}
                  onClick={() => {
                    onMoreInfo(mobileMenuItem);
                    setMobileMenuItem(null);
                  }}
                >
                  {t('interfaces.actions.moreInfo')}
                </MenuActionItem>
                {canToggle(mobileMenuItem) && (
                  <MenuActionItem
                    density="sheet"
                    tone={mobileMenuItem.adminDisabled ? 'success' : 'danger'}
                    disabled={mutatingName === mobileMenuItem.name}
                    icon={
                      mobileMenuItem.adminDisabled ? (
                        <Power strokeWidth={1.75} />
                      ) : (
                        <PowerOff strokeWidth={1.75} />
                      )
                    }
                    onClick={() => {
                      onToggleInterface(mobileMenuItem);
                      setMobileMenuItem(null);
                    }}
                  >
                    {mobileMenuItem.adminDisabled
                      ? t('interfaces.actions.activateInterface')
                      : t('interfaces.actions.deactivateInterface')}
                  </MenuActionItem>
                )}
              </div>
              <MenuActionItem
                density="sheet"
                tone="default"
                icon={<X strokeWidth={1.75} />}
                className="border-t border-[#D5E0E7] dark:border-[#454852]"
                onClick={() => setMobileMenuItem(null)}
              >
                {t('common.close')}
              </MenuActionItem>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
