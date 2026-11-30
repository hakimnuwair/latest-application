import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  fetchOutstandingReport,
  fetchReportBreakdown,
  fetchReportSummary,
  fetchStockReport,
  type BreakdownGroup,
  type ReportRange,
} from '../../api/reports';
import { keys } from '../../api/queryKeys';

// Every key sits under keys.reports, so a sale, purchase, payment, expense or owner change refreshes them all.

export const useReportSummary = (range: ReportRange) =>
  useQuery({
    queryKey: [...keys.reports, 'summary', range],
    queryFn: ({ signal }) => fetchReportSummary(range, signal),
    placeholderData: keepPreviousData,
  });

export const useReportBreakdown = (range: ReportRange, groupBy: BreakdownGroup) =>
  useQuery({
    queryKey: [...keys.reports, 'breakdown', range, groupBy],
    queryFn: ({ signal }) => fetchReportBreakdown(range, groupBy, signal),
    placeholderData: keepPreviousData,
  });

export const useStockReport = () =>
  useQuery({
    queryKey: [...keys.reports, 'stock'],
    queryFn: ({ signal }) => fetchStockReport(signal),
  });

export const useOutstandingReport = () =>
  useQuery({
    queryKey: [...keys.reports, 'outstanding'],
    queryFn: ({ signal }) => fetchOutstandingReport(signal),
  });
